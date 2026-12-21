'use client';

// ============================================================
// ChatAvatar — صورة رمزية دائرية مع حرف احتياطي ونقطة "متصل الآن"
// ============================================================

import { Users, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ChatAvatarProps {
  name: string;
  src?: string;
  size?: number;
  online?: boolean;
  variant?: 'user' | 'group' | 'trainer';
  className?: string;
}

export function ChatAvatar({ name, src, size = 40, online, variant = 'user', className }: ChatAvatarProps) {
  const dot = Math.max(8, Math.round(size / 4));
  return (
    <span className={cn('relative inline-flex shrink-0', className)} style={{ width: size, height: size }}>
      <span
        className={cn(
          'flex h-full w-full items-center justify-center overflow-hidden font-bold text-white',
          variant === 'group' ? 'rounded-[28%]' : 'rounded-full',
          variant === 'trainer'
            ? 'bg-gradient-to-br from-accent-500 to-navy-700'
            : variant === 'group'
              ? 'bg-gradient-to-br from-navy-500 to-navy-700'
              : 'bg-gradient-to-br from-accent-400 to-accent-700'
        )}
        style={{ fontSize: Math.round(size * 0.4) }}
      >
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={name} className="h-full w-full object-cover" loading="lazy" />
        ) : variant === 'group' ? (
          <Users size={Math.round(size * 0.45)} />
        ) : variant === 'trainer' ? (
          <ShieldCheck size={Math.round(size * 0.48)} />
        ) : (
          (name || '?').trim().charAt(0)
        )}
      </span>
      {online && (
        <span
          className="absolute bottom-0 end-0 rounded-full bg-green-500 ring-2 ring-[var(--color-bg-secondary)]"
          style={{ width: dot, height: dot }}
          aria-label="متصل الآن"
        />
      )}
    </span>
  );
}
