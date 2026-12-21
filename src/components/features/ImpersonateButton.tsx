'use client';

import { useState } from 'react';
import { LogIn, Loader2 } from 'lucide-react';
import { startImpersonation } from '@/actions/impersonation';
import { useToast } from '@/components/ui';

/** زر "دخول كطالب" — يفتح لوحة الطالب بنفس صلاحياته لحل مشكلته */
export function ImpersonateButton({
  userId,
  compact = false,
}: {
  userId: string;
  compact?: boolean;
}) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    try {
      const res = await startImpersonation(userId);
      if (!res.success) {
        toast(res.error || 'تعذّر الدخول بحساب الطالب', 'error');
        setLoading(false);
        return;
      }
      // تحميل كامل للصفحة حتى تُقرأ الجلسة الجديدة
      window.location.href = '/dashboard';
    } catch {
      toast('حدث خطأ أثناء الدخول بحساب الطالب', 'error');
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      title="الدخول بحساب هذا الطالب"
      className={`inline-flex items-center justify-center gap-1.5 font-semibold text-accent-text bg-[var(--accent-soft)] border border-[var(--accent-line)] hover:bg-[var(--accent-soft-2)] disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors ${
        compact ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm'
      }`}
    >
      {loading ? <Loader2 size={14} className="animate-spin" /> : <LogIn size={14} />}
      دخول كطالب
    </button>
  );
}
