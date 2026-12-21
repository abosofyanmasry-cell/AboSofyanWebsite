'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { getManagers, addManager, removeManager, getChatTrainerOptions, setChatTrainer, type ManagerDTO, type ChatTrainerOptionDTO } from '@/actions/managers';
import { isCurrentUserOwner } from '@/actions/site-content';
import { Button } from '@/components/ui';
import { ManagersTrust } from '@/components/features/ManagersTrust';
import { UserCog, Plus, Trash2, ShieldAlert, MessageCircle, Check } from 'lucide-react';
import { formatDate } from '@/lib/utils';

export default function AdminManagersPage() {
  const { data: session } = useSession();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [managers, setManagers] = useState<ManagerDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState('');
  const [removeConfirm, setRemoveConfirm] = useState<string | null>(null);
  const [removeLoading, setRemoveLoading] = useState(false);
  const [trainerOptions, setTrainerOptions] = useState<ChatTrainerOptionDTO[]>([]);
  const [trainerLoading, setTrainerLoading] = useState<string | null>(null);

  const refresh = useCallback(() => {
    Promise.all([getManagers(), getChatTrainerOptions()]).then(([managersData, trainerData]) => {
      setManagers(managersData);
      setTrainerOptions(trainerData);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!session) return;
    isCurrentUserOwner().then((ok) => {
      setAllowed(ok);
      if (ok) refresh();
      else setLoading(false);
    });
  }, [session, refresh]);

  const handleAdd = async () => {
    if (!email.trim()) return;
    setAddLoading(true);
    setAddError('');
    const result = await addManager(email);
    if (result.success) {
      setEmail('');
      refresh();
    } else {
      setAddError(result.error || 'فشل إضافة المدير');
    }
    setAddLoading(false);
  };

  const handleSetTrainer = async (trainerEmail: string) => {
    setTrainerLoading(trainerEmail);
    await setChatTrainer(trainerEmail);
    setTrainerLoading(null);
    refresh();
  };

  const handleRemove = async (id: string) => {
    setRemoveLoading(true);
    await removeManager(id);
    setRemoveConfirm(null);
    setRemoveLoading(false);
    refresh();
  };

  // نفس رسالة "غير مصرح" المستخدمة في بقية لوحة التحكم — بلا أي إشارة
  // لوجود هذه الصفحة أصلًا، لأي مستخدم ليس هو المدير الرئيسي.
  if (allowed === false) {
    return (
      <div className="max-w-sm mx-auto text-center py-12">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-error/10 mb-4">
          <ShieldAlert className="w-8 h-8 text-error" />
        </div>
        <h1 className="text-2xl font-bold text-text-primary mb-2">غير مصرح</h1>
        <p className="text-text-secondary text-sm">هذه الصفحة غير متاحة لهذا الحساب</p>
      </div>
    );
  }

  if (allowed === null || loading) return null;

  return (
    <div className="max-w-2xl">
      <ManagersTrust />
      <div className="flex items-center gap-2 mb-2">
        <UserCog className="w-6 h-6 text-accent" />
        <h1 className="text-2xl font-bold text-text-primary">المدراء</h1>
      </div>
      <p className="text-text-secondary text-sm mb-6">
        أضف مدراء إضافيين لهم نفس صلاحياتك الكاملة في لوحة التحكم. هذه الصفحة والمدراء
        المُضافون هنا مرئيون لك فقط.
      </p>

      <div className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-lg rounded-[var(--radius-lg)] p-6 mb-6">
        <div className="flex items-center gap-2 mb-2">
          <MessageCircle className="w-5 h-5 text-accent" />
          <h2 className="text-text-primary font-semibold">مدرب الدردشة</h2>
        </div>
        <p className="text-text-secondary text-sm mb-4">
          هو الوحيد الذي يظهر للطلاب ويقدر يرد عليهم في رسائل الطلاب وجروبات الدورات. اختر
          نفسك أو أحد المدراء.
        </p>
        <div className="space-y-2">
          {trainerOptions.map((t) => (
            <button
              key={t.email}
              onClick={() => !t.isActive && handleSetTrainer(t.email)}
              disabled={trainerLoading === t.email}
              className={`w-full flex items-center justify-between p-3 rounded-[var(--radius-md)] border text-right transition-colors ${
                t.isActive
                  ? 'border-accent bg-accent/10'
                  : 'border-glass-white-10 hover:bg-glass-white-6'
              }`}
            >
              <div>
                <p className="text-text-primary font-medium">{t.name}</p>
                <p className="text-text-secondary text-xs">{t.email}</p>
              </div>
              {t.isActive && <Check size={18} className="text-accent shrink-0" />}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-lg rounded-[var(--radius-lg)] p-6 mb-6">
        <label className="block text-text-primary font-medium mb-2">البريد الإلكتروني للمدير الجديد</label>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="email"
            value={email}
            onChange={(e) => { setEmail(e.target.value); setAddError(''); }}
            placeholder="manager@example.com"
            className="flex-1 p-3 rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-10"
            onKeyDown={(e) => { if (e.key === 'Enter') handleAdd(); }}
          />
          <Button onClick={handleAdd} disabled={addLoading || !email.trim()}>
            <Plus size={16} />
            {addLoading ? 'جاري الإضافة...' : 'إضافة'}
          </Button>
        </div>
        {addError && <p className="text-error text-sm mt-3">{addError}</p>}
        <p className="text-text-muted text-xs mt-3">
          إن لم يكن لهذا البريد حساب بعد، سيحصل على صلاحيات المدير تلقائيًا فور تسجيل
          الدخول بنفس البريد.
        </p>
      </div>

      {managers.length === 0 ? (
        <p className="text-text-secondary text-sm text-center py-8">لا يوجد مدراء إضافيون حتى الآن</p>
      ) : (
        <div className="space-y-3">
          {managers.map((m) => (
            <div
              key={m._id}
              className="flex items-center justify-between bg-[var(--color-bg-secondary)] border border-glass-white-10 rounded-[var(--radius-md)] p-4"
            >
              <div>
                <p className="text-text-primary font-medium">{m.name}</p>
                <p className="text-text-secondary text-sm">{m.email}</p>
                <p className="text-text-muted text-xs mt-1">أُضيف بتاريخ {formatDate(m.addedAt)}</p>
              </div>
              {removeConfirm === m._id ? (
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setRemoveConfirm(null)}>
                    إلغاء
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => handleRemove(m._id)}
                    disabled={removeLoading}
                  >
                    {removeLoading ? 'جاري الإزالة...' : 'تأكيد الإزالة'}
                  </Button>
                </div>
              ) : (
                <button
                  onClick={() => setRemoveConfirm(m._id)}
                  className="text-error hover:bg-error/10 p-2 rounded-[var(--radius-md)] transition-colors"
                  title="إزالة صلاحيات المدير"
                >
                  <Trash2 size={17} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
