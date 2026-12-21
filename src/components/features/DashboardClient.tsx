// ============================================================
// DashboardClient — صفحة الملف الشخصي داخل لوحة التحكم
// الشريط الجانبي صار في app/dashboard/layout.tsx (DashboardSidebar) وثابت مع كل الأقسام.
// ============================================================

'use client';

import React, { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useToast } from '@/components/ui';
import { updateProfile, updateMyAvatar } from '@/actions/auth';
import { DashboardProfileForm } from '@/components/features/DashboardProfileForm';
import { PlatformFeedbackCard } from '@/components/features/PlatformFeedbackCard';
import { ContinueWatching } from '@/components/features/ContinueWatchingCard';

type Profile = { name: string; email: string; phone?: string; avatar?: string };

export interface DashboardClientProps {
  initialProfile: Profile | null;
  fallbackName: string;
  fallbackEmail: string;
  initialFeedback: { rating: number; comment: string } | null;
}

// ─── المكوّن الرئيسي ──────────────────────────────────────────

export function DashboardClient({
  initialProfile,
  fallbackName,
  fallbackEmail,
  initialFeedback,
}: DashboardClientProps) {
  const router = useRouter();
  const { update: updateSession } = useSession();
  const { toast } = useToast();
  const [state, setState] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [profile, setProfile] = useState<Profile | null>(initialProfile);

  const user = {
    name: profile?.name || fallbackName || 'مستخدم',
    email: profile?.email || fallbackEmail || '',
    phone: profile?.phone || '',
    avatar: profile?.avatar,
  };

  const handleAvatarChange = useCallback(
    async (avatarUrl: string) => {
      setProfile((prev) => (prev ? { ...prev, avatar: avatarUrl } : prev));
      const result = await updateMyAvatar(avatarUrl);
      if (!result.success) {
        toast(result.error || 'حدث خطأ أثناء حفظ الصورة', 'error');
      } else {
        await updateSession({ avatar: avatarUrl });
        router.refresh();
        toast('تم تحديث الصورة الشخصية', 'success');
      }
    },
    [toast, updateSession, router]
  );

  const handleSave = useCallback(
    async (data: {
      name: string;
      email: string;
      password?: string;
      currentPassword?: string;
      phone?: string;
    }) => {
      setState('saving');
      setErrors({});

      // ── Client-side validation ──
      const validationErrors: Record<string, string> = {};
      if (data.name.length < 2) validationErrors.name = 'الاسم مطلوب';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email))
        validationErrors.email = 'البريد الإلكتروني غير صحيح';
      if (data.password && data.password.length < 8)
        validationErrors.password = 'كلمة المرور يجب أن تكون 8 أحرف على الأقل';

      if (Object.keys(validationErrors).length > 0) {
        setErrors(validationErrors);
        setState('error');
        return;
      }

      // ── Persist to database ──
      try {
        const result = await updateProfile({
          name: data.name,
          email: data.email,
          phone: data.phone,
          password: data.password,
          currentPassword: data.currentPassword,
        });

        if (!result.success) {
          if (result.errors) setErrors(result.errors);
          setState('error');
          toast(result.error || 'حدث خطأ أثناء الحفظ', 'error');
          return;
        }

        // Reflect the saved values locally and in the auth session
        setProfile((prev) =>
          prev
            ? { ...prev, name: data.name, email: result.email ?? data.email, phone: data.phone }
            : prev
        );
        await updateSession({ name: data.name });
        router.refresh();

        setState('success');
        toast('تم حفظ التغييرات بنجاح', 'success');

        // Reset success state after 2 seconds
        setTimeout(() => {
          setState('idle');
        }, 2000);
      } catch {
        setState('error');
        toast('حدث خطأ أثناء الحفظ', 'error');
      }
    },
    [toast, updateSession]
  );

  return (
    <div className="min-w-0 space-y-6">
      <header>
        <h1 className="text-2xl font-black text-text-primary md:text-3xl">الملف الشخصي</h1>
        <p className="mt-1 text-text-secondary">مرحباً بك، {user.name}</p>
      </header>

      <ContinueWatching />

      <section id="profile" className="scroll-mt-28">
        <DashboardProfileForm
          user={user}
          onSave={handleSave}
          onAvatarChange={handleAvatarChange}
          state={state}
          errors={errors}
        />
      </section>

      <PlatformFeedbackCard initial={initialFeedback} />
    </div>
  );
}
