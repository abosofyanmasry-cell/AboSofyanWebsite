'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import {
  getSupervisors,
  addSupervisor,
  removeSupervisor,
  type SupervisorDTO,
} from '@/actions/managers';
import { isCurrentUserAdmin } from '@/actions/site-content';
import { Button } from '@/components/ui';
import { ShieldAlert, Plus, Trash2 } from 'lucide-react';
import { formatDate } from '@/lib/utils';

export default function AdminSupervisorsPage() {
  const { data: session } = useSession();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [supervisors, setSupervisors] = useState<SupervisorDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState('');
  const [removeConfirm, setRemoveConfirm] = useState<string | null>(null);
  const [removeLoading, setRemoveLoading] = useState(false);

  const refresh = useCallback(() => {
    getSupervisors().then((data) => {
      setSupervisors(data);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!session) return;
    isCurrentUserAdmin().then((ok) => {
      setAllowed(ok);
      if (ok) refresh();
      else setLoading(false);
    });
  }, [session, refresh]);

  const handleAdd = async () => {
    if (!email.trim()) return;
    setAddLoading(true);
    setAddError('');
    const result = await addSupervisor(email);
    if (result.success) {
      setEmail('');
      refresh();
    } else {
      setAddError(result.error || 'فشل إضافة المشرف');
    }
    setAddLoading(false);
  };

  const handleRemove = async (id: string) => {
    setRemoveLoading(true);
    await removeSupervisor(id);
    setRemoveConfirm(null);
    setRemoveLoading(false);
    refresh();
  };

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
      <div className="flex items-center gap-2 mb-2">
        <ShieldAlert className="w-6 h-6 text-accent" />
        <h1 className="text-2xl font-bold text-text-primary">مشرفو التعليقات</h1>
      </div>
      <p className="text-text-secondary text-sm mb-6">
        أضف مشرفين يقدروا يدخلوا كل الدورات، ويتلقوا إشعارًا بأي تعليق جديد على أي درس، ويقدروا
        يحذفوا التعليقات أو يعجبوا بها. المشرف ليس له صلاحيات لوحة التحكم الكاملة. أي مدير يقدر
        يضيف أو يزيل مشرفًا، والقائمة مشتركة بين كل المدراء.
      </p>

      <div className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-lg rounded-[var(--radius-lg)] p-6 mb-6">
        <label className="block text-text-primary font-medium mb-2">البريد الإلكتروني للمشرف الجديد</label>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="email"
            value={email}
            onChange={(e) => { setEmail(e.target.value); setAddError(''); }}
            placeholder="supervisor@example.com"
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
          إن لم يكن لهذا البريد حساب بعد، سيحصل على صلاحيات المشرف تلقائيًا فور تسجيل الدخول
          بنفس البريد.
        </p>
      </div>

      {supervisors.length === 0 ? (
        <p className="text-text-secondary text-sm text-center py-8">لا يوجد مشرفون حتى الآن</p>
      ) : (
        <div className="space-y-3">
          {supervisors.map((s) => (
            <div
              key={s._id}
              className="flex items-center justify-between bg-[var(--color-bg-secondary)] border border-glass-white-10 rounded-[var(--radius-md)] p-4"
            >
              <div>
                <p className="text-text-primary font-medium">{s.name}</p>
                <p className="text-text-secondary text-sm">{s.email}</p>
                <p className="text-text-muted text-xs mt-1">أُضيف بتاريخ {formatDate(s.addedAt)}</p>
              </div>
              {removeConfirm === s._id ? (
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setRemoveConfirm(null)}>
                    إلغاء
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => handleRemove(s._id)}
                    disabled={removeLoading}
                  >
                    {removeLoading ? 'جاري الإزالة...' : 'تأكيد الإزالة'}
                  </Button>
                </div>
              ) : (
                <button
                  onClick={() => setRemoveConfirm(s._id)}
                  className="text-error hover:bg-error/10 p-2 rounded-[var(--radius-md)] transition-colors"
                  title="إزالة صلاحيات المشرف"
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
