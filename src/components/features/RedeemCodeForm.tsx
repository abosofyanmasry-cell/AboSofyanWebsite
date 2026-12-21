'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useAuthUIStore } from '@/store/auth-ui';
import { redeemInvitationCode } from '@/actions/invitation';
import { Button } from '@/components/ui';
import { KeyRound, CheckCircle2, XCircle } from 'lucide-react';

export function RedeemCodeForm() {
  const { data: session } = useSession();
  const { openLoginModal } = useAuthUIStore();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!session) {
      openLoginModal();
      return;
    }

    const trimmed = code.trim();
    if (!trimmed) {
      setMessage({ type: 'error', text: 'يرجى إدخال كود الدعوة' });
      return;
    }

    setLoading(true);
    setMessage(null);

    const result = await redeemInvitationCode(trimmed);
    if (result.success) {
      setMessage({ type: 'success', text: 'تم تفعيل الكود بنجاح! يمكنك الآن الوصول إلى الدورة.' });
      setCode('');
    } else {
      setMessage({ type: 'error', text: result.error || 'فشل تفعيل الكود' });
    }
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="min-w-0">
      <div className="flex items-center gap-2 mb-4">
        <KeyRound className="w-5 h-5 text-accent shrink-0" />
        <h3 className="text-base font-semibold text-text-primary">هل لديك كود دخول؟</h3>
      </div>
      <p className="text-text-secondary text-sm mb-4">
        أدخل كود الدعوة لتفعيل وصولك إلى الدورة مجاناً
      </p>
      <div className="flex gap-2 min-w-0">
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="أدخل الكود"
          className="flex-1 min-w-0 w-full p-3 text-base sm:text-sm rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-10 text-center tracking-widest uppercase"
          dir="ltr"
          maxLength={10}
        />
        <Button type="submit" disabled={loading} className="shrink-0">
          {loading ? 'جاري التفعيل...' : 'تفعيل'}
        </Button>
      </div>
      {message && (
        <div
          className={`flex items-center gap-2 mt-4 text-sm ${
            message.type === 'success' ? 'text-success' : 'text-error'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4" />
          ) : (
            <XCircle className="w-4 h-4" />
          )}
          <span className="min-w-0 break-words">{message.text}</span>
        </div>
      )}
    </form>
  );
}
