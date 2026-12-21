// ============================================================
// PromoBar — شريط الإعلان/الخصم أعلى الهيدر + عدّاد تنازلي حقيقي
// تصميم: يمين (أيقونة هدية + عنوان العرض + وصف) | يسار (زر الدعوة + العدّاد)
// - اللون من إعدادات الإدارة، والنص يتلوّن تلقائيًا حسب سطوعه
// - بدون أنيميشن مستمر (أخف على الأجهزة) والعدّاد يتوقف والتبويب مخفي
// - الارتفاع من --promo-bar-h (انظر theme-mujtahid.css) والهيدر يُزاح بـ --promo-h
// ============================================================

'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpLeft, Gift, PartyPopper, Sparkles, Star } from 'lucide-react';
import { usePromo } from './PromoProvider';
import type { Course } from '@/types';

const fetchAllCourses = async (): Promise<Course[]> => {
  const res = await fetch('/api/courses?type=all');
  if (!res.ok) throw new Error('فشل تحميل الدورات');
  return res.json();
};

function splitRemaining(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

const pad = (n: number) => String(n).padStart(2, '0');
const ACCENT_YELLOW = '#FACC15';

function useRemaining(endMs: number, enabled: boolean) {
  const [remaining, setRemaining] = useState(() => (enabled ? Math.max(0, endMs - Date.now()) : 0));

  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout>;

    const tick = () => {
      const left = Math.max(0, endMs - Date.now());
      // لا نعيد الرسم كل ثانية والتبويب مخفي — نحدّث فور الرجوع
      if (document.visibilityState === 'visible' || left <= 0) setRemaining(left);
      if (left <= 0) return;
      timer = setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
    };

    const onVisible = () => {
      if (document.visibilityState === 'visible') setRemaining(Math.max(0, endMs - Date.now()));
    };

    tick();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [endMs, enabled]);

  return remaining;
}

function TimeUnit({
  value,
  label,
  fg,
  bg,
  border,
  highlight,
}: {
  value: string;
  label: string;
  fg: string;
  bg: string;
  border: string;
  highlight?: boolean;
}) {
  return (
    <div
      className="flex h-[44px] w-[36px] shrink-0 flex-col items-center justify-center gap-[3px] rounded-lg text-center sm:h-[44px] sm:w-[48px] lg:h-[40px] lg:w-[60px]"
      style={{ backgroundColor: bg, color: fg, border: `1.5px solid ${highlight ? ACCENT_YELLOW : border}` }}
    >
      <span className="text-[16px] font-extrabold leading-none tabular-nums sm:text-[20px] lg:text-[21px]">{value}</span>
      <span className="whitespace-nowrap text-[8px] font-semibold leading-none opacity-75 sm:text-[10px]">{label}</span>
    </div>
  );
}

export function PromoBar() {
  const { active, name, color, textColor, endMs, discountPercent, appliesTo } = usePromo();
  const remaining = useRemaining(endMs, active);
  const router = useRouter();

  // نجلب الدورات مسبقًا (نفس مفتاح الكتالوج فيُستخدم الكاش) ليكون الانتقال فوريًا عند الضغط
  const { data: courses, refetch } = useQuery<Course[]>({
    queryKey: ['courses', 'all-for-counts'],
    queryFn: fetchAllCourses,
    enabled: active,
    staleTime: 60_000,
  });

  // الضغط على الشريط:
  //  • دورة واحدة عليها خصم  → صفحة هذه الدورة مباشرة
  //  • أكثر من دورة          → صفحة قائمة الدورات المخفّضة (/courses?promo=1)
  const handleClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    let list = courses;
    if (!list) {
      try {
        list = (await refetch()).data;
      } catch {
        list = undefined;
      }
    }
    const discounted = (list ?? []).filter((c) => appliesTo(c._id));
    if (discounted.length === 1) router.push(`/courses/${discounted[0].slug}`);
    else router.push('/courses?promo=1');
  };

  if (!active || remaining <= 0) return null;

  const { days, hours, minutes, seconds } = splitRemaining(remaining);
  const dark = textColor === '#FFFFFF';
  const unitBg = dark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.08)';
  const unitBorder = dark ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.22)';
  const subtitle =
    discountPercent > 0
      ? `اشترك دلوقتي… ووفّر ${discountPercent.toLocaleString('ar-EG')}% على الدورات المختارة`
      : 'خصم فوري على الدورات المختارة لفترة محدودة';

  const units: { v: string; l: string }[] = [];
  if (days > 0) units.push({ v: pad(days), l: 'يوم' });
  units.push({ v: pad(hours), l: 'ساعة' }, { v: pad(minutes), l: 'دقيقة' }, { v: pad(seconds), l: 'ثانية' });

  return (
    <div
      role="region"
      aria-label={`عرض ${name}`}
      className="fixed inset-x-0 top-0 z-[310] h-[var(--promo-bar-h)] overflow-hidden"
      style={{
        backgroundImage: `radial-gradient(600px 220px at 12% 0%, rgba(255,255,255,0.14), transparent 70%), linear-gradient(135deg, ${color}, color-mix(in srgb, ${color} 80%, #000))`,
        backgroundColor: color,
        color: textColor,
        borderBottom: `2px solid ${ACCENT_YELLOW}`,
      }}
    >
      {/* زخارف ثابتة (بدون حركة): قصاصات ونجوم — الشاشات المتوسطة فأكبر */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden">
        <span className="absolute left-[42%] top-4 h-2 w-3 rotate-[24deg] rounded-[2px] opacity-40" style={{ backgroundColor: textColor }} />
        <span className="absolute left-[30%] bottom-5 h-2 w-3 -rotate-[32deg] rounded-[2px]" style={{ backgroundColor: ACCENT_YELLOW, opacity: 0.55 }} />
        <span className="absolute right-[44%] top-6 h-1.5 w-1.5 rounded-full opacity-50" style={{ backgroundColor: textColor }} />
        <span className="absolute right-[28%] bottom-4 h-2 w-3 rotate-[40deg] rounded-[2px] opacity-30" style={{ backgroundColor: textColor }} />
        <Sparkles className="absolute right-[38%] top-3 h-4 w-4 opacity-35" />
        <Star className="absolute bottom-3 right-[52%] h-3.5 w-3.5 opacity-30" />
        <Star className="absolute left-[36%] top-4 h-3 w-3 opacity-30" />
      </div>

      <Link
        href="/courses?promo=1"
        onClick={handleClick}
        aria-label={`${name} — اذهب إلى الدورات المخفّضة`}
        className="container relative z-[1] flex h-full cursor-pointer items-center justify-between gap-3 py-2.5 md:gap-6 md:py-3"
      >
        {/* يمين: أيقونة هدية + نص العرض */}
        <div className="flex min-w-0 flex-1 items-center gap-2.5 md:gap-5">
          <span
            className="relative hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl min-[420px]:flex md:h-14 md:w-14 md:rounded-2xl"
            style={{ backgroundColor: unitBg, border: `1.5px solid ${unitBorder}` }}
            aria-hidden="true"
          >
            <Gift className="h-5 w-5 md:h-7 md:w-7" style={{ color: dark ? ACCENT_YELLOW : textColor }} />
            <Sparkles className="absolute -right-2 -top-2 hidden h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <div
              className="hidden items-center gap-1.5 text-[13px] font-bold"
              style={{ color: dark ? ACCENT_YELLOW : textColor }}
            >
              <PartyPopper className="h-4 w-4" aria-hidden="true" />
              <span>عرض لفترة محدودة… ودّي فرصتك</span>
            </div>
            <div className="truncate text-[16px] font-black sm:text-2xl md:text-[26px] md:leading-[1.15]">{name}</div>
            <div
              className="mt-1 hidden h-[3px] w-full max-w-[17rem] rounded-full"
              style={{ backgroundImage: `linear-gradient(90deg, ${ACCENT_YELLOW}, transparent)` }}
              aria-hidden="true"
            />
            <div className="truncate text-[11px] font-medium opacity-90 sm:text-[13px] md:mt-0.5 md:text-[14px] md:font-semibold">
              {subtitle}
            </div>
          </div>
        </div>

        {/* فاصل متقطع (الشاشات الكبيرة) */}
        <span
          className="hidden h-[56px] w-px lg:block"
          style={{ borderInlineStart: `1.5px dashed ${unitBorder}` }}
          aria-hidden="true"
        />

        {/* يسار: زر + عدّاد */}
        <div className="flex shrink-0 items-center gap-3 md:gap-5 lg:gap-5">
          <span
            className="hidden h-10 items-center justify-between gap-3 rounded-xl ps-4 pe-1.5 text-sm font-extrabold md:inline-flex"
            style={{ backgroundColor: textColor, color }}
          >
            اختر دورتك ووفّر
            <span
              className="flex h-7 w-7 items-center justify-center rounded-lg"
              style={{ backgroundColor: color, color: textColor }}
            >
              <ArrowUpLeft className="h-4 w-4" aria-hidden="true" />
            </span>
          </span>
          <span
            className="hidden h-12 w-px md:block"
            style={{ borderInlineStart: `1.5px dashed ${unitBorder}` }}
            aria-hidden="true"
          />
          <div className="flex flex-col items-center gap-1">
            <span className="hidden text-[11px] font-semibold opacity-85 md:block">العروض تنتهي خلال</span>
            <div className="flex items-center gap-[3px] sm:gap-1.5 lg:gap-1" role="timer" aria-live="off" dir="rtl">
              {units.map((u, i) => (
                <TimeUnit key={u.l} value={u.v} label={u.l} fg={textColor} bg={unitBg} border={unitBorder} highlight={i === 0 && days > 0} />
              ))}
            </div>
          </div>
        </div>
      </Link>
    </div>
  );
}
