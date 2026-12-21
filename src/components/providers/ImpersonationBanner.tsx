'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { Eye, Loader2 } from 'lucide-react';
import { stopImpersonation } from '@/actions/impersonation';

/** شريط ثابت يظهر فقط أثناء دخول مدير/مدرب بحساب طالب، مع زر الرجوع لحسابه */
export function ImpersonationBanner() {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(false);

  const impersonator = session?.user?.impersonatedBy;
  if (!impersonator) return null;

  const handleExit = async () => {
    setLoading(true);
    try {
      await stopImpersonation();
    } finally {
      window.location.href = '/admin/students';
    }
  };

  return (
    <div
      dir="rtl"
      className="fixed top-[calc(76px+var(--promo-h,0px))] md:top-[calc(84px+var(--promo-h,0px))] left-1/2 -translate-x-1/2 z-[700] flex items-center gap-3 rounded-full border border-[var(--accent-line)] bg-navy-900 px-4 py-2 text-sm text-white shadow-lg"
    >
      <Eye size={16} className="shrink-0 text-accent" />
      <span>
        أنت تتصفح كالطالب: <b>{session?.user?.name}</b>
      </span>
      <button
        type="button"
        onClick={handleExit}
        disabled={loading}
        className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-bold text-white hover:opacity-90 disabled:opacity-60"
      >
        {loading && <Loader2 size={12} className="animate-spin" />}
        الرجوع لحسابي
      </button>
    </div>
  );
}
