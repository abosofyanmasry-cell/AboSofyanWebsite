'use client';

// ============================================================
// إدارة الطلاب المسموح لهم باللعب — لكل المدراء بنفس الصلاحيات:
//   • بحث عن طالب وإضافته، أو إزالته.
//   • اختيار دورة وإضافة كل طلابها دفعة واحدة.
// كل مدير يرى كل الطلاب المسموح لهم ويقدر يزيل أي طالب.
// ============================================================

import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, Check, Loader2, Search, Trash2, UserCheck, UserPlus, Users, X } from 'lucide-react';
import {
  addCourseStudents,
  addGameStudent,
  clearGameStudents,
  getGameStudents,
  listGameCourses,
  removeGameStudent,
  searchStudentsForGame,
  type GameCourseLite,
  type GameStudentRow,
  type GameUserLite,
} from '@/actions/games';
import { cn } from '@/lib/utils';

function Avatar({ user }: { user: GameUserLite }) {
  return user.avatar ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={user.avatar} alt={user.name} className="h-8 w-8 shrink-0 rounded-full object-cover" />
  ) : (
    <span
      className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-accent-400 to-accent-600 text-xs font-black text-white"
      aria-hidden="true"
    >
      {user.name?.[0] || '?'}
    </span>
  );
}

export function GameStudentsManager({ gameId }: { gameId: string }) {
  const [students, setStudents] = useState<GameStudentRow[]>([]);
  const [courses, setCourses] = useState<GameCourseLite[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GameUserLite[]>([]);
  const [searching, setSearching] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [courseId, setCourseId] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const reload = useCallback(async () => {
    setStudents(await getGameStudents(gameId));
  }, [gameId]);

  useEffect(() => {
    (async () => {
      const [st, cs] = await Promise.all([getGameStudents(gameId), listGameCourses(gameId)]);
      setStudents(st);
      setCourses(cs);
      setLoading(false);
    })();
  }, [gameId]);

  // بحث مؤجّل (300ms)
  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (query.trim().length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    timer.current = setTimeout(async () => {
      setResults(await searchStudentsForGame(query, gameId));
      setSearching(false);
    }, 300);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [query, gameId]);

  const allIds = new Set(students.map((s) => s.id));

  const add = async (u: GameUserLite) => {
    setBusy(u.id);
    setMsg(null);
    const res = await addGameStudent(gameId, u.id);
    if (res.success) await reload();
    else setMsg({ ok: false, text: res.error || 'تعذّرت الإضافة' });
    setBusy(null);
  };

  const remove = async (u: GameStudentRow) => {
    setBusy(u.id);
    setMsg(null);
    const res = await removeGameStudent(gameId, u.id);
    if (res.success) await reload();
    else setMsg({ ok: false, text: res.error || 'تعذّرت الإزالة' });
    setBusy(null);
  };

  const addCourse = async () => {
    if (!courseId) return;
    setBusy('course');
    setMsg(null);
    const res = await addCourseStudents(gameId, courseId);
    if (res.success) {
      await reload();
      setMsg({
        ok: true,
        text:
          (res.added ?? 0) > 0
            ? `تمت إضافة ${res.added} طالب${(res.total ?? 0) > (res.added ?? 0) ? ` (من أصل ${res.total} — الباقي مضاف مسبقًا)` : ''}.`
            : 'كل طلاب الدورة مضافين بالفعل.',
      });
    } else {
      setMsg({ ok: false, text: res.error || 'تعذّرت إضافة طلاب الدورة' });
    }
    setBusy(null);
  };

  const clearAll = async () => {
    if (!window.confirm('إزالة كل الطلاب المسموح لهم؟')) return;
    setBusy('clear');
    setMsg(null);
    const res = await clearGameStudents(gameId);
    if (res.success) {
      await reload();
      setMsg({ ok: true, text: 'تمت الإزالة.' });
    } else setMsg({ ok: false, text: res.error || 'تعذّرت الإزالة' });
    setBusy(null);
  };

  return (
    <div className="mt-5 rounded-[var(--radius-md)] border border-glass-white-10 bg-[var(--color-bg-default)] p-4">
      <h3 className="inline-flex items-center gap-2 text-sm font-extrabold text-text-primary">
        <Users size={16} className="text-accent-600" />
        الطلاب المسموح لهم باللعب
        <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-xs text-accent-600 dark:text-accent-300">
          {students.length}
        </span>
      </h3>
      <p className="mt-1 text-xs leading-5 text-text-muted">
        الطالب اللي تضيفه بتظهر له أيقونة «ألعاب» في الهيدر وقائمته. تقدر تضيف طلاب بالاسم، أو تختار دورة وتضيف كل طلابها مرة واحدة.
      </p>

      {/* إضافة دورة كاملة */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-text-primary">
          <BookOpen size={15} className="text-accent-600" />
          إضافة كل طلاب دورة:
        </span>
        <select
          value={courseId}
          onChange={(e) => setCourseId(e.target.value)}
          className="min-w-[12rem] flex-1 rounded-[var(--radius-md)] border border-glass-white-10 bg-[var(--color-bg-secondary)] px-3 py-2 text-sm text-text-primary outline-none focus:border-accent"
        >
          <option value="">اختر الدورة…</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title} ({c.students} طالب)
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={addCourse}
          disabled={!courseId || busy === 'course'}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-accent-500 px-4 text-xs font-bold text-white transition-colors hover:bg-accent-600 disabled:opacity-50"
        >
          {busy === 'course' ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}
          إضافة الكل
        </button>
      </div>

      {msg && (
        <p className={cn('mt-3 rounded-lg px-3 py-2 text-sm font-semibold', msg.ok ? 'bg-[var(--color-success-bg)] text-emerald-600' : 'bg-[var(--color-error-bg)] text-error')}>
          {msg.text}
        </p>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        {/* بحث وإضافة فردية */}
        <div>
          <h4 className="mb-2 inline-flex items-center gap-2 text-sm font-extrabold text-text-primary">
            <UserPlus size={16} className="text-accent-600" />
            إضافة طالب
          </h4>
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث بالاسم أو الإيميل أو رقم الهاتف"
              className="w-full rounded-[var(--radius-md)] border border-glass-white-10 bg-[var(--color-bg-secondary)] py-2.5 pl-3 pr-10 text-sm text-text-primary outline-none focus:border-accent"
            />
            {searching && <Loader2 size={16} className="absolute left-3 top-1/2 -translate-y-1/2 animate-spin text-text-muted" />}
          </div>
          <ul className="mt-2 max-h-72 space-y-1.5 overflow-y-auto thin-scrollbar">
            {query.trim().length >= 2 && !searching && results.length === 0 && (
              <li className="px-1 py-2 text-sm text-text-muted">مفيش نتائج لـ «{query}».</li>
            )}
            {results.map((u) => {
              const already = allIds.has(u.id);
              return (
                <li key={u.id} className="flex items-center gap-3 rounded-lg bg-[var(--color-bg-secondary)] px-3 py-2">
                  <Avatar user={u} />
                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-sm font-bold text-text-primary">{u.name}</b>
                    <small dir="ltr" className="block truncate text-start text-xs text-text-muted">
                      {u.email}
                    </small>
                  </span>
                  <button
                    type="button"
                    disabled={already || busy === u.id}
                    onClick={() => add(u)}
                    className={cn(
                      'inline-flex h-8 items-center gap-1 rounded-lg px-3 text-xs font-bold transition-colors',
                      already ? 'bg-[var(--color-success-bg)] text-emerald-600' : 'bg-accent-500 text-white hover:bg-accent-600 disabled:opacity-60'
                    )}
                  >
                    {already ? (
                      <>
                        <Check size={13} /> مضاف
                      </>
                    ) : busy === u.id ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      'إضافة'
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* القائمة */}
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <h4 className="inline-flex items-center gap-2 text-sm font-extrabold text-text-primary">
              <UserCheck size={16} className="text-accent-600" />
              المسموح لهم ({students.length})
            </h4>
            {students.length > 0 && (
              <button
                type="button"
                onClick={clearAll}
                disabled={busy === 'clear'}
                className="inline-flex items-center gap-1 text-xs font-semibold text-text-muted transition-colors hover:text-error disabled:opacity-60"
              >
                <Trash2 size={13} />
                إزالة الكل
              </button>
            )}
          </div>
          {loading ? (
            <div className="h-20 animate-pulse rounded-lg bg-glass-white-8" />
          ) : students.length === 0 ? (
            <p className="rounded-lg bg-[var(--color-bg-secondary)] px-3 py-4 text-sm text-text-muted">
              لسه ما فيش أي طالب مضاف — ابحث عن طالب أو اختر دورة وأضف كل طلابها.
            </p>
          ) : (
            <ul className="max-h-72 space-y-1.5 overflow-y-auto thin-scrollbar">
              {students.map((u) => {
                return (
                  <li key={u.id} className="flex items-center gap-3 rounded-lg bg-[var(--color-bg-secondary)] px-3 py-2">
                    <Avatar user={u} />
                    <span className="min-w-0 flex-1">
                      <b className="block truncate text-sm font-bold text-text-primary">{u.name}</b>
                      <small dir="ltr" className="block truncate text-start text-xs text-text-muted">
                        {u.email}
                      </small>
                    </span>
                    <button
                      type="button"
                      onClick={() => remove(u)}
                      disabled={busy === u.id}
                      aria-label={`إزالة ${u.name}`}
                      className="grid h-8 w-8 place-items-center rounded-lg text-text-muted transition-colors hover:bg-[var(--color-error-bg)] hover:text-error disabled:opacity-60"
                    >
                      {busy === u.id ? <Loader2 size={14} className="animate-spin" /> : <X size={16} />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {students.length > 0 && allIds.size > 0 && (
            <p className="mt-2 text-[11px] text-text-muted">
              تقدر تزيل أي طالب.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
