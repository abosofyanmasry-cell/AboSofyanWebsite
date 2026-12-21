'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { X, BookOpen, Quote, Copy, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { type Ayah } from '@/lib/ayat-pool';
import { type Hadith } from '@/lib/hadith-pool';
import type { SiteContentData } from '@/lib/site-content-defaults';

const DEFAULT_SHOW_DURATION_MS = 15000;
const DEFAULT_INTERVAL_MS = 15 * 60 * 1000;

// عنصر موحّد يمثل إما آية أو حديث — ده اللي بيتعمله عشوائي بينهم
type WidgetItem =
  | { kind: 'ayah'; data: Ayah }
  | { kind: 'hadith'; data: Hadith };

interface QuranAyahWidgetProps {
  quranWidget?: SiteContentData['quranWidget'];
  hadithWidget?: SiteContentData['hadithWidget'];
}

export function QuranAyahWidget({ quranWidget, hadithWidget }: QuranAyahWidgetProps) {
  const [item, setItem] = useState<WidgetItem | null>(null);
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState(false);
  const [tick, setTick] = useState(0); // يعيد تشغيل شريط العدّ التنازلي مع كل ظهور
  const reduce = useReducedMotion();

  const settingsRef = useRef({
    selectedAyahId: '',
    selectedHadithId: '',
    showDurationMs: DEFAULT_SHOW_DURATION_MS,
    intervalMs: DEFAULT_INTERVAL_MS,
    pool: [] as WidgetItem[],
  });

  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shownAtRef = useRef(0);
  const remainingRef = useRef(DEFAULT_SHOW_DURATION_MS);

  const armHideTimer = useCallback((ms: number) => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    remainingRef.current = ms;
    shownAtRef.current = Date.now();
    hideTimerRef.current = setTimeout(() => setVisible(false), ms);
  }, []);

  const showItem = useCallback(() => {
    const { selectedAyahId, selectedHadithId, pool } = settingsRef.current;
    if (pool.length === 0) return; // المدير لسه ما ضافش أي آية ولا حديث

    // لو المدير ثبّت آية أو حديث معين، يتم عرضه دايمًا
    let chosen: WidgetItem | undefined;
    if (selectedAyahId) {
      chosen = pool.find((p) => p.kind === 'ayah' && p.data.id === selectedAyahId);
    } else if (selectedHadithId) {
      chosen = pool.find((p) => p.kind === 'hadith' && p.data.id === selectedHadithId);
    }

    // مفيش تثبيت — اختيار عشوائي من كل العناصر (آيات وأحاديث مع بعض)
    if (!chosen) {
      chosen = pool[Math.floor(Math.random() * pool.length)];
    }

    setItem(chosen);
    setCopied(false);
    setTick((t) => t + 1);
    setVisible(true);
    armHideTimer(settingsRef.current.showDurationMs);
  }, [armHideTimer]);

  // الإعدادات تأتي الآن من الـ layout (محتوى الموقع المخزّن في الكاش) بدل طلب Server Action
  // إضافي من المتصفح مع كل تحميل للصفحة. نقرأها مرة واحدة عند التركيب كما كان السلوك السابق.
  const propsRef = useRef({ quranWidget, hadithWidget });
  propsRef.current = { quranWidget, hadithWidget };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const { quranWidget: q, hadithWidget: h } = propsRef.current;

    const ayatItems: WidgetItem[] = (q?.customAyat || []).map((a) => ({
      kind: 'ayah',
      data: a,
    }));
    const hadithItems: WidgetItem[] = (h?.customHadith || []).map((x) => ({
      kind: 'hadith',
      data: x,
    }));

    settingsRef.current = {
      selectedAyahId: q?.selectedAyahId || '',
      selectedHadithId: h?.selectedHadithId || '',
      showDurationMs: q?.showDurationMs || DEFAULT_SHOW_DURATION_MS,
      intervalMs: q?.intervalMs || DEFAULT_INTERVAL_MS,
      pool: [...ayatItems, ...hadithItems],
    };

    if (settingsRef.current.pool.length === 0) return; // مفيش آيات ولا أحاديث مضافة، الويدجت ميظهرش

    const initialTimer = setTimeout(showItem, 900);
    const intervalTimer = setInterval(showItem, settingsRef.current.intervalMs);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(intervalTimer);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, [showItem]);

  // إيقاف مؤقت عند الوقوف بالماوس + استئناف بالوقت المتبقي
  const pause = () => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    remainingRef.current = Math.max(remainingRef.current - (Date.now() - shownAtRef.current), 2500);
  };
  const resume = () => armHideTimer(remainingRef.current);

  const close = () => {
    setVisible(false);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
  };

  if (!item) return null;

  const isAyah = item.kind === 'ayah';
  const text = item.data.text;
  const words = text.split(/\s+/).filter(Boolean);
  const reference = isAyah
    ? `سورة ${(item.data as Ayah).surah} — الآية ${(item.data as Ayah).ayah}`
    : `${(item.data as Hadith).narrator ? `${(item.data as Hadith).narrator} — ` : ''}${(item.data as Hadith).source ?? ''}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`﴿ ${text} ﴾\n${reference}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard غير متاح */
    }
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          dir="rtl"
          data-html2canvas-ignore="true"
          role="status"
          aria-live="polite"
          onMouseEnter={pause}
          onMouseLeave={resume}
          className={cn(
            'fixed z-[600] print:hidden',
            // موبايل: أسفل الشاشة بعرض كامل تقريبًا — ديسكتوب: يمين الشاشة بالمنتصف
            'inset-x-4 bottom-24 md:inset-x-auto md:right-6 md:bottom-auto md:top-1/2 md:-translate-y-1/2',
            'md:w-[270px]'
          )}
          initial={reduce ? { opacity: 0 } : { opacity: 0, x: 40 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, x: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, x: 40 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
        >
          <div
            className="ayah-card"
            style={{ ['--ayah-duration' as string]: `${settingsRef.current.showDurationMs}ms` }}
          >

            {/* الرأس */}
            <div className="relative z-10 mb-2 flex items-center justify-between gap-2">
              <span className="ayah-badge">
                {isAyah ? <BookOpen className="h-3 w-3" /> : <Quote className="h-3 w-3" />}
                {isAyah ? 'آية كريمة' : 'حديث شريف'}
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={copy}
                  aria-label="نسخ"
                  className="flex h-6 w-6 items-center justify-center rounded-full text-text-muted transition-all hover:bg-[var(--gold-soft)] hover:text-text-primary active:scale-90"
                >
                  {copied ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
                </button>
                <button
                  onClick={close}
                  aria-label="إغلاق"
                  className="flex h-6 w-6 items-center justify-center rounded-full text-text-muted transition-all hover:bg-[var(--gold-soft)] hover:text-text-primary active:scale-90"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* النص */}
            <p
              lang="ar"
              key={tick}
              className={cn(
                'ayah-text ayah-text-reveal relative z-10 text-center font-semibold',
                isAyah && 'font-quran'
              )}
            >
              <span className="ayah-bracket" style={{ animationDelay: '0.15s' }}>﴿</span>
              {words.map((w, i) => (
                <span key={i} style={{ animationDelay: `${0.25 + i * 0.07}s` }}>
                  {w}{' '}
                </span>
              ))}
              <span className="ayah-bracket" style={{ animationDelay: `${0.3 + words.length * 0.07}s` }}>﴾</span>
            </p>

            {/* فاصل زخرفي + المرجع */}
            <div className="ayah-divider relative z-10">
              <span className="text-xs leading-none">۞</span>
            </div>
            <div className="relative z-10 text-center">
              <span className="ayah-ref">{reference}</span>
            </div>

            {/* شريط العدّ التنازلي */}
            <div className="ayah-progress" key={`p-${tick}`}>
              <span />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
