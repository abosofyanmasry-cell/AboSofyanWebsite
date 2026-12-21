'use client';

import { useEffect, useState } from 'react';
import { getManagersTrust, setManagerRememberBlocked } from '@/actions/admin';

export function ManagersTrust() {
  const [list, setList] = useState<Awaited<ReturnType<typeof getManagersTrust>>>(null);
  const load = () => getManagersTrust().then(setList);
  useEffect(() => {
    load();
  }, []);
  if (!list?.length) return null;

  return (
    <section className="panel !p-4 mb-6">
      <h2 className="text-lg font-bold text-text-primary mb-2">حفظ مفتاح اللوحة على أجهزة المدراء</h2>
      {list.map((m) => (
        <div key={m.email} className="flex flex-wrap justify-between gap-2 py-2 border-b border-glass-white-10">
          <span className="text-text-secondary">
            {m.name} · {m.email} · {m.blocked ? 'الحفظ ممنوع' : `محفوظ على ${m.saved}`}
          </span>
          <button className={m.blocked ? 'text-success' : 'text-error'}
            onClick={() => setManagerRememberBlocked(m.email, !m.blocked).then(load)}>
            {m.blocked ? 'السماح بالحفظ' : 'إزالة الحفظ ومنعه'}
          </button>
        </div>
      ))}
    </section>
  );
}
