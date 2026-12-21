'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  getAtRiskStudents, getDropoffLessons, manageDevices, getAccountsDevices,
  type AtRiskStudent, type DropoffLesson,
} from '@/actions/insights';

export default function InsightsPage() {
  const [students, setStudents] = useState<AtRiskStudent[] | null>(null);
  const [lessons, setLessons] = useState<DropoffLesson[] | null>(null);

  const [accounts, setAccounts] = useState<Awaited<ReturnType<typeof getAccountsDevices>>>(null);
  const [search, setSearch] = useState('');

  const clear = async (target: string) => {
    await manageDevices(target, true);
    setAccounts(await getAccountsDevices());
  };

  useEffect(() => {
    getAccountsDevices().then(setAccounts);
    getAtRiskStudents().then(setStudents);
    getDropoffLessons().then(setLessons);
  }, []);


  const card = 'rounded-[var(--radius-lg)] bg-bg-secondary border border-glass-white-10 p-4 md:p-5';
  const loading = <p className="text-text-secondary animate-pulse">جاري التحميل...</p>;
  const empty = <p className="text-text-secondary">لا توجد بيانات بعد</p>;
  const shown = accounts?.filter((a) => `${a.name} ${a.email}`.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-3">
        {[
          ['معرّضون للانقطاع', students?.length],
          ['دروس يتوقفون عندها', lessons?.length],
          ['حسابات بأجهزة', accounts?.length],
        ].map(([label, n]) => (
          <div key={String(label)} className={`${card} text-center`}>
            <p className="text-2xl md:text-3xl font-bold text-accent">{n ?? '…'}</p>
            <p className="text-xs md:text-sm text-text-secondary mt-1">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <section className={card}>
          <h2 className="text-lg font-bold text-text-primary">طلاب معرّضون للانقطاع</h2>
          <p className="text-xs text-text-secondary mb-3">14 يومًا دون دخول</p>
          <div className="max-h-96 overflow-y-auto space-y-2">
            {!students ? loading : students.length === 0 ? empty : students.map((s) => (
              <Link key={s.id} href={`/admin/students/${s.id}`} className="flex items-center justify-between gap-3 p-3 rounded-[var(--radius-md)] border border-glass-white-10 hover:border-accent">
                <span className="min-w-0">
                  <span className="block font-bold text-text-primary truncate">{s.name}</span>
                  <span className="block text-xs text-text-secondary truncate">{s.email}{s.phone && ` · ${s.phone}`}</span>
                </span>
                <span className="shrink-0 text-xs font-bold text-error">منذ {s.days} يوم</span>
              </Link>
            ))}
          </div>
        </section>

        <section className={card}>
          <h2 className="text-lg font-bold text-text-primary mb-3">دروس يتوقف عندها الطلاب</h2>
          <div className="max-h-96 overflow-y-auto space-y-3">
            {!lessons ? loading : lessons.length === 0 ? empty : lessons.map((l, i) => (
              <div key={i}>
                <p className="font-bold text-text-primary text-sm">{l.lesson}</p>
                <p className="text-xs text-text-secondary">{l.course} · توقف هنا {l.stopped} · شاهده {l.reached}</p>
                <div className="h-2 mt-1 rounded-full bg-glass-white-10 overflow-hidden">
                  <div className="h-full bg-accent" style={{ width: `${Math.min(100, (Number(l.stopped) / Math.max(1, Number(l.reached))) * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-lg font-bold text-text-primary">الأجهزة المسجلة بالحسابات</h2>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="بحث بالاسم أو البريد"
            className="w-full sm:w-72 p-2 rounded-[var(--radius-md)] bg-bg-secondary border border-glass-white-10" />
        </div>
        {!shown ? loading : shown.length === 0 ? empty : (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
            {shown.map((a) => (
              <div key={a.email} className="p-3 rounded-[var(--radius-md)] border border-glass-white-10">
                <div className="flex justify-between gap-2">
                  <p className="font-bold text-text-primary truncate">{a.name}</p>
                  <span className="shrink-0 text-xs font-bold text-accent">{a.devices.length} من 2</span>
                </div>
                <p className="text-xs text-text-secondary truncate mb-2">{a.email}</p>
                {a.devices.map((d, i) => (
                  <p key={i} className="text-xs text-text-secondary">{d.name} · {new Date(d.lastSeen).toLocaleDateString('ar-EG')}</p>
                ))}
                <button className="mt-2 text-xs font-bold text-error border border-glass-white-10 rounded-full px-3 py-1" onClick={() => confirm(`مسح أجهزة ${a.email}؟`) && clear(a.email)}>
                  مسح الأجهزة
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
