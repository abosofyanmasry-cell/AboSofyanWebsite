'use client';

// ============================================================
// LessonNotes — «ملاحظاتي»: ملاحظات خاصة بالطالب مرتبطة بالدقيقة الحالية في الفيديو
// ============================================================

import { useMemo, useState } from 'react';
import { Check, Clock, NotebookPen, Pencil, RefreshCw, Trash2, X } from 'lucide-react';
import {
  addLessonNote,
  deleteLessonNote,
  updateLessonNote,
  type LessonNoteDTO,
} from '@/actions/lesson-notes';
import { formatClock } from '@/lib/learning-utils';

type Scope = 'lesson' | 'course';

export function LessonNotes({
  courseId,
  lessonId,
  lessons,
  notes,
  onNotesChange,
  enrolled,
  getTime,
  onSeekHere,
  onGoToLesson,
}: {
  courseId: string;
  lessonId: string;
  lessons: { _id: string; title: string }[];
  notes: LessonNoteDTO[];
  onNotesChange: (updater: (prev: LessonNoteDTO[]) => LessonNoteDTO[]) => void;
  enrolled: boolean;
  /** الوقت الحالي في الفيديو؛ supported=false لو المشغّل لا يدعم القراءة */
  getTime: () => { seconds: number; supported: boolean };
  onSeekHere: (seconds: number) => void;
  onGoToLesson: (lessonId: string, seconds: number | null) => void;
}) {
  const [scope, setScope] = useState<Scope>('lesson');
  const [text, setText] = useState('');
  const [stamp, setStamp] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');

  const lessonTitle = useMemo(() => new Map(lessons.map((l) => [l._id, l.title])), [lessons]);
  const lessonOrder = useMemo(() => new Map(lessons.map((l, i) => [l._id, i])), [lessons]);

  const visible = useMemo(() => {
    const list = scope === 'lesson' ? notes.filter((n) => n.lessonId === lessonId) : notes;
    return [...list].sort((a, b) => {
      const la = lessonOrder.get(a.lessonId) ?? 0;
      const lb = lessonOrder.get(b.lessonId) ?? 0;
      if (la !== lb) return la - lb;
      return (a.seconds ?? Number.MAX_SAFE_INTEGER) - (b.seconds ?? Number.MAX_SAFE_INTEGER);
    });
  }, [notes, scope, lessonId, lessonOrder]);

  const countHere = notes.filter((n) => n.lessonId === lessonId).length;

  const captureTime = () => {
    const t = getTime();
    setStamp(t.supported ? Math.floor(t.seconds) : null);
  };

  const handleSave = async () => {
    const value = text.trim();
    if (!value || saving) return;
    setSaving(true);
    setError('');
    const t = getTime();
    const seconds = stamp ?? (t.supported ? Math.floor(t.seconds) : null);
    const res = await addLessonNote(courseId, lessonId, seconds, value);
    setSaving(false);
    if (res.success && res.note) {
      onNotesChange((prev) => [...prev, res.note!]);
      setText('');
      setStamp(null);
    } else {
      setError(res.error || 'حدث خطأ');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('حذف هذه الملاحظة؟')) return;
    let removed: LessonNoteDTO[] = [];
    onNotesChange((prev) => {
      removed = prev.filter((n) => n._id === id);
      return prev.filter((n) => n._id !== id);
    });
    const res = await deleteLessonNote(id);
    if (!res.success && removed.length) onNotesChange((prev) => [...prev, ...removed]);
  };

  const handleSaveEdit = async (id: string) => {
    const value = editText.trim();
    if (!value) return;
    const res = await updateLessonNote(id, value);
    if (res.success && res.note) {
      onNotesChange((prev) => prev.map((n) => (n._id === id ? res.note! : n)));
      setEditingId(null);
    } else {
      setError(res.error || 'حدث خطأ');
    }
  };

  const jump = (n: LessonNoteDTO) => {
    if (n.seconds === null) {
      if (n.lessonId !== lessonId) onGoToLesson(n.lessonId, null);
      return;
    }
    if (n.lessonId === lessonId) onSeekHere(n.seconds);
    else onGoToLesson(n.lessonId, n.seconds);
  };

  if (!enrolled) {
    return (
      <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-glass-white-6 text-text-muted">
          <NotebookPen className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="text-sm font-semibold text-text-secondary">سجّل في الدورة لتتمكن من تدوين ملاحظاتك أثناء المشاهدة</p>
      </div>
    );
  }

  let lastGroup = '';

  return (
    <div className="space-y-4 p-4 sm:p-6">
      {/* كتابة ملاحظة */}
      <div className="rounded-[var(--radius-md)] border border-glass-white-10 bg-[var(--color-bg-default)] p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-text-secondary">
            <NotebookPen className="h-4 w-4 text-accent-text" aria-hidden="true" />
            ملاحظة جديدة
          </span>
          <button
            type="button"
            onClick={captureTime}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold tabular-nums text-accent-text hover:bg-[var(--accent-soft-2)]"
            title="تحديث الوقت إلى اللحظة الحالية في الفيديو"
          >
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {stamp !== null ? `عند ${formatClock(stamp)}` : 'عند الدقيقة الحالية'}
            <RefreshCw className="h-3 w-3 opacity-70" aria-hidden="true" />
          </button>
        </div>
        <textarea
          value={text}
          rows={3}
          maxLength={1500}
          onChange={(e) => setText(e.target.value)}
          onFocus={() => {
            if (!text) captureTime();
          }}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
              e.preventDefault();
              handleSave();
            }
          }}
          placeholder="دوّن فكرة أو نقطة مهمة… تُحفظ عند الدقيقة التي كتبتها فيها"
          className="w-full resize-y rounded-[var(--radius-sm)] border border-glass-white-10 bg-glass-white-4 p-3 text-sm text-text-primary outline-none placeholder:text-text-muted focus:border-accent"
        />
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-[11px] text-text-muted">Ctrl + Enter للحفظ السريع · ملاحظاتك خاصة بك فقط</span>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !text.trim()}
            className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] bg-accent-solid px-4 text-sm font-bold text-white transition-colors hover:bg-accent-solid-hover disabled:opacity-40"
          >
            <Check className="h-4 w-4" />
            {saving ? 'جارٍ الحفظ…' : 'حفظ'}
          </button>
        </div>
        {error && <p className="mt-2 text-xs text-error">{error}</p>}
      </div>

      {/* النطاق */}
      <div role="tablist" aria-label="نطاق الملاحظات" className="inline-flex rounded-full bg-glass-white-6 p-1">
        {(
          [
            { id: 'lesson', label: `هذا الدرس (${countHere})` },
            { id: 'course', label: `كل الدورة (${notes.length})` },
          ] as { id: Scope; label: string }[]
        ).map((s) => (
          <button
            key={s.id}
            role="tab"
            type="button"
            aria-selected={scope === s.id}
            onClick={() => setScope(s.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
              scope === s.id ? 'bg-accent-solid text-white shadow-sm' : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* القائمة */}
      {visible.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-[var(--radius-md)] border border-dashed border-glass-white-15 px-4 py-10 text-center">
          <NotebookPen className="h-6 w-6 text-text-muted" aria-hidden="true" />
          <p className="text-sm font-semibold text-text-secondary">
            {scope === 'lesson' ? 'لا توجد ملاحظات في هذا الدرس بعد' : 'لم تدوّن أي ملاحظات في هذه الدورة بعد'}
          </p>
          <p className="text-xs text-text-muted">اكتب أول ملاحظة وسنربطها بالدقيقة التي توقفت عندها.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {visible.map((n) => {
            const groupHeader = scope === 'course' && n.lessonId !== lastGroup;
            if (scope === 'course') lastGroup = n.lessonId;
            const editing = editingId === n._id;
            return (
              <li key={n._id}>
                {groupHeader && (
                  <p className="mb-1 mt-3 truncate text-xs font-extrabold text-text-muted">
                    {lessonTitle.get(n.lessonId) || 'درس'}
                    {n.lessonId === lessonId && <span className="ms-2 text-accent-text">(الدرس الحالي)</span>}
                  </p>
                )}
                <div className="flex gap-3 rounded-[var(--radius-md)] border border-glass-white-10 bg-[var(--color-bg-default)] p-3">
                  <button
                    type="button"
                    onClick={() => jump(n)}
                    disabled={n.seconds === null && n.lessonId === lessonId}
                    className="h-fit shrink-0 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-extrabold tabular-nums text-accent-text transition-colors enabled:hover:bg-accent-solid enabled:hover:text-white disabled:opacity-60"
                    title={n.seconds === null ? 'ملاحظة بدون وقت' : 'اذهب إلى هذه اللحظة'}
                  >
                    {n.seconds === null ? '—' : formatClock(n.seconds)}
                  </button>
                  <div className="min-w-0 flex-1">
                    {editing ? (
                      <div className="space-y-2">
                        <textarea
                          value={editText}
                          rows={3}
                          maxLength={1500}
                          autoFocus
                          onChange={(e) => setEditText(e.target.value)}
                          className="w-full resize-y rounded-[var(--radius-sm)] border border-glass-white-15 bg-glass-white-4 p-2 text-sm text-text-primary outline-none focus:border-accent"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(n._id)}
                            className="inline-flex h-8 items-center gap-1 rounded-[var(--radius-sm)] bg-accent-solid px-3 text-xs font-bold text-white"
                          >
                            <Check className="h-3.5 w-3.5" /> حفظ
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="inline-flex h-8 items-center gap-1 rounded-[var(--radius-sm)] border border-glass-white-15 px-3 text-xs font-semibold text-text-secondary"
                          >
                            <X className="h-3.5 w-3.5" /> إلغاء
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="whitespace-pre-wrap break-words text-sm leading-7 text-text-primary">{n.text}</p>
                    )}
                    <p className="mt-1 text-[11px] text-text-muted">
                      {new Date(n.createdAt).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' })}
                    </p>
                  </div>
                  {!editing && (
                    <div className="flex shrink-0 items-start gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(n._id);
                          setEditText(n.text);
                        }}
                        aria-label="تعديل الملاحظة"
                        className="rounded-md p-1.5 text-text-muted hover:bg-glass-white-8 hover:text-text-primary"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(n._id)}
                        aria-label="حذف الملاحظة"
                        className="rounded-md p-1.5 text-text-muted hover:bg-error/10 hover:text-error"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
