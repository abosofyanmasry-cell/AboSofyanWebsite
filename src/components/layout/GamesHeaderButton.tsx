'use client';

// ============================================================
// GamesHeaderButton — أيقونة «ألعاب» في الهيدر.
// تظهر فقط لمن فُعّلت له اللعبة: المدير الرئيسي دائمًا، وأي مدير آخر عند تفعيلها له،
// وأي طالب أضافه مدير (فرديًا أو مع دورة). الزوار وباقي الطلاب: لا تظهر لهم. نعيد الفحص عند كل تنقل ليظهر/يختفي التغيير بسرعة.
// ============================================================

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Gamepad2 } from 'lucide-react';
import { getGamesEntry } from '@/actions/games';
import { cn } from '@/lib/utils';

/** رابط صفحة الألعاب للمستخدم الحالي، أو null لو مفيش لعبة متاحة له */
export function useGamesHref(): string | null {
  const pathname = usePathname();
  const [href, setHref] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    getGamesEntry()
      .then((e) => alive && setHref(e?.href ?? null))
      .catch(() => alive && setHref(null));
    return () => {
      alive = false;
    };
  }, [pathname]);
  return href;
}

export function GamesHeaderButton() {
  const pathname = usePathname() || '';
  const href = useGamesHref();
  if (!href) return null;
  const active = pathname.startsWith(href);
  return (
    <Link
      href={href}
      aria-label="الألعاب"
      title="الألعاب"
      className={cn(
        'relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-glass-white-8 hover:text-accent',
        active ? 'bg-glass-white-8 text-accent' : 'text-text-secondary'
      )}
    >
      <Gamepad2 size={19} />
    </Link>
  );
}
