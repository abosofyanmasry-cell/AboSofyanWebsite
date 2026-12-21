'use client';

import React, { useState, useRef } from 'react';
import { cn } from '@/lib/utils';
import { Button, Input } from '@/components/ui';
import { Loader2 } from 'lucide-react';
import Image from 'next/image';

export interface DashboardProfileFormProps {
  user: { name: string; email: string; phone?: string; avatar?: string };
  onSave: (data: {
    name: string;
    email: string;
    password?: string;
    currentPassword?: string;
    phone?: string;
  }) => void;
  onAvatarChange?: (avatarUrl: string) => void;
  state: 'idle' | 'saving' | 'success' | 'error';
  errors?: Record<string, string>;
}

function DashboardProfileForm({ user, onSave, onAvatarChange, state, errors }: DashboardProfileFormProps) {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [password, setPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [phone, setPhone] = useState(user.phone || '');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleAvatarUpload = async (file: File) => {
    setUploadingAvatar(true);
    setAvatarError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (data.success) {
        onAvatarChange?.(data.url);
      } else {
        setAvatarError(data.error || 'فشل رفع الصورة');
      }
    } catch {
      setAvatarError('فشل رفع الصورة');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data: {
      name: string;
      email: string;
      password?: string;
      currentPassword?: string;
      phone?: string;
    } = { name, email };
    if (currentPassword) {
      data.currentPassword = currentPassword;
    }
    if (password.trim()) {
      data.password = password;
    }
    if (phone.trim()) {
      data.phone = phone;
    }
    onSave(data);
  };

  const isSaving = state === 'saving';
  const allDisabled = state === 'saving';

  const buttonLabel = () => {
    switch (state) {
      case 'saving':
        return 'جارٍ الحفظ...';
      case 'success':
        return '✓ تم الحفظ';
      case 'error':
        return 'فشل الحفظ، حاول مرة أخرى';
      default:
        return 'حفظ التغييرات';
    }
  };

  const avatarLetter = user.name?.charAt(0) || '?';

  return (
    <div
      className={cn(
        'bg-[var(--color-bg-secondary)] border border-glass-white-10',
        'rounded-[var(--radius-lg)] p-5 md:p-6'
      )}
    >
      <div className="flex items-center gap-4 mb-6">
        <div
          className={cn(
            'w-20 h-20 rounded-full overflow-hidden relative shrink-0',
            'bg-gradient-to-br from-accent-500 to-navy-700',
            'flex items-center justify-center',
            'text-white text-2xl font-bold'
          )}
        >
          {user.avatar ? (
            <Image src={user.avatar} alt={user.name} fill className="object-cover" />
          ) : (
            avatarLetter
          )}
        </div>
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleAvatarUpload(file);
            }}
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={handleAvatarClick}
            disabled={uploadingAvatar}
            icon={uploadingAvatar ? <Loader2 size={14} className="animate-spin" /> : undefined}
          >
            {uploadingAvatar ? 'جاري الرفع...' : 'تغيير الصورة'}
          </Button>
          {avatarError && <p className="text-error text-xs mt-1.5">{avatarError}</p>}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-2">
        <Input
          name="name"
          label="الاسم"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors?.name}
          disabled={allDisabled}
        />
        <Input
          name="email"
          label="البريد الإلكتروني"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors?.email}
          disabled={allDisabled}
        />
        <Input
          name="password"
          label="كلمة المرور الجديدة"
          type="password"
          placeholder="اتركه فارغاً إذا لم ترد التغيير"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors?.password}
          disabled={allDisabled}
        />
        <Input
          name="currentPassword"
          label="كلمة المرور الحالية"
          type="password"
          placeholder="مطلوبة لتغيير البريد أو كلمة المرور"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          error={errors?.currentPassword}
          disabled={allDisabled}
        />
        <Input
          name="phone"
          label="رقم الهاتف"
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          error={errors?.phone}
          disabled={allDisabled}
        />

        <div className="md:col-span-2">
        <Button
          type="submit"
          variant="primary"
          size="lg"
          className={cn(
            'w-full md:w-auto md:min-w-[220px]',
            state === 'success' && 'bg-success/20 text-success border-success/30'
          )}
          disabled={state === 'success' || isSaving}
          loading={isSaving}
        >
          {buttonLabel()}
        </Button>
        </div>
      </form>
    </div>
  );
}

export { DashboardProfileForm };
