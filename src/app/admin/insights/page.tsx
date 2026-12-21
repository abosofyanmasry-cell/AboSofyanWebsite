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


  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-xl font-bold text-text-primary mb-3">
          طلاب معرّضون للانقطاع (14 يومًا دون دخول){students && ` — ${students.length}`}
        </h2>
        {!students ? <p>جاري التحميل...</p> : students.map((s) => (
          <p key={s.id} className="py-2 border-b border-glass-white-10 text-text-secondary">
            <Link href={`/admin/students/${s.id}`} className="text-text-primary font-bold">{s.name}</Link>
            {' · '}{s.email}{s.phone && ` · ${s.phone}`}{` · منذ ${s.days} يوم`}
          </p>
        ))}
      </section>

      <section>
        <h2 className="text-xl font-bold text-text-primary mb-3">دروس يتوقف عندها الطلاب</h2>
        {!lessons ? <p>جاري التحميل...</p> : lessons.length === 0 ? <p>لا توجد بيانات بعد</p> : lessons.map((l, i) => (
          <p key={i} className="py-2 border-b border-glass-white-10 text-text-secondary">
            <span className="text-text-primary font-bold">{l.lesson}</span> ({l.course}) · توقف هنا {l.stopped} · شاهده {l.reached}
          </p>
        ))}
      </section>

      <section>
        <h2 className="text-xl font-bold text-text-primary mb-3">الأجهزة المسجلة بالحسابات</h2>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="بحث بالاسم أو البريد"
          className="w-full max-w-sm p-2 mb-3 rounded-[var(--radius-md)] bg-bg-secondary border border-glass-white-10" />
        {!accounts ? <p>جاري التحميل...</p> : accounts
          .filter((a) => `${a.name} ${a.email}`.toLowerCase().includes(search.trim().toLowerCase()))
          .map((a) => (
            <div key={a.email} className="py-3 border-b border-glass-white-10 text-text-secondary">
              <p><span className="text-text-primary font-bold">{a.name}</span> · {a.email} · {a.devices.length} من 2</p>
              {a.devices.map((d, i) => (
                <p key={i} className="text-sm">{d.name} — آخر ظهور {new Date(d.lastSeen).toLocaleDateString('ar-EG')}</p>
              ))}
              <button className="text-error text-sm mt-1" onClick={() => confirm(`مسح أجهزة ${a.email}؟`) && clear(a.email)}>
                مسح الأجهزة
              </button>
            </div>
          ))}
      </section>
    </div>
  );
}
