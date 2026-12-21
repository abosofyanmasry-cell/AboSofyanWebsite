'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useAuthUIStore } from '@/store/auth-ui';
import { redeemInvitationCode } from '@/actions/invitation';
import { Button } from '@/components/ui';
import { CheckCircle2, XCircle, KeyRound } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function RedeemCodePage() {
  const { data: session } = useSession();
  const { openLoginModal } = useAuthUIStore();
  const router = useRouter();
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
      setMessage({ type: 'success', text: 'تم تفعيل الكود بنجاح! سيتم تحويلك إلى لوحة التحكم...' });
      setCode('');
      setTimeout(() => router.push('/dashboard'), 1500);
    } else {
      setMessage({ type: 'error', text: result.error || 'فشل تفعيل الكود' });
    }
    setLoading(false);
  };

  return (
    <main className="section py-12">
      <div className="container max-w-md mx-auto">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-accent/10 mb-4">
            <KeyRound className="w-8 h-8 text-accent" />
          </div>
          <h1 className="text-3xl font-bold text-text-primary mb-2">تفعيل كود الدعوة</h1>
          <p className="text-text-secondary">
            أدخل كود الدعوة الذي حصلت عليه لتفعيل وصولك إلى الدورة
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-lg rounded-[var(--radius-lg)] p-6"
        >
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="أدخل كود الدعوة"
            className="w-full p-4 rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-10 text-center text-2xl tracking-[0.3em] uppercase mb-4"
            dir="ltr"
            maxLength={10}
            autoFocus
          />

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'جاري التفعيل...' : 'تفعيل الكود'}
          </Button>

          {message && (
            <div
              className={`flex items-center gap-2 mt-4 text-sm ${
                message.type === 'success' ? 'text-success' : 'text-error'
              }`}
            >
              {message.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <XCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{message.text}</span>
            </div>
          )}
        </form>
      </div>
    </main>
  );
}
