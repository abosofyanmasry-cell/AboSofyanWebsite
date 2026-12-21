'use client';

// ============================================================
// مشغّل القرآن الكريم — بصوت الشيخ محمد صديق المنشاوي (ترتيل).
//  • مكوّن مستقل تمامًا عن اللعبة، ومتركّب خارج نافذتها (فوقها) عشان
//    ما يتأثرش بإيقاف اللعبة أو كتم أصواتها (M) ولا بملء الشاشة.
//  • مفيش تشغيل تلقائي: الصوت بيبدأ بس لما المستخدم يضغط تشغيل.
//  • مصدر الصوت: mp3quran.net (مجلد minsh) — الملفات بترقيم 001..114.
//  • بيحفظ آخر سورة ومستوى الصوت في المتصفح (localStorage).
// ============================================================

import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, Pause, Play, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react';

const SURAHS = [
  'الفاتحة', 'البقرة', 'آل عمران', 'النساء', 'المائدة', 'الأنعام', 'الأعراف', 'الأنفال', 'التوبة', 'يونس',
  'هود', 'يوسف', 'الرعد', 'إبراهيم', 'الحجر', 'النحل', 'الإسراء', 'الكهف', 'مريم', 'طه',
  'الأنبياء', 'الحج', 'المؤمنون', 'النور', 'الفرقان', 'الشعراء', 'النمل', 'القصص', 'العنكبوت', 'الروم',
  'لقمان', 'السجدة', 'الأحزاب', 'سبأ', 'فاطر', 'يس', 'الصافات', 'ص', 'الزمر', 'غافر',
  'فصلت', 'الشورى', 'الزخرف', 'الدخان', 'الجاثية', 'الأحقاف', 'محمد', 'الفتح', 'الحجرات', 'ق',
  'الذاريات', 'الطور', 'النجم', 'القمر', 'الرحمن', 'الواقعة', 'الحديد', 'المجادلة', 'الحشر', 'الممتحنة',
  'الصف', 'الجمعة', 'المنافقون', 'التغابن', 'الطلاق', 'التحريم', 'الملك', 'القلم', 'الحاقة', 'المعارج',
  'نوح', 'الجن', 'المزمل', 'المدثر', 'القيامة', 'الإنسان', 'المرسلات', 'النبأ', 'النازعات', 'عبس',
  'التكوير', 'الانفطار', 'المطففين', 'الانشقاق', 'البروج', 'الطارق', 'الأعلى', 'الغاشية', 'الفجر', 'البلد',
  'الشمس', 'الليل', 'الضحى', 'الشرح', 'التين', 'العلق', 'القدر', 'البينة', 'الزلزلة', 'العاديات',
  'القارعة', 'التكاثر', 'العصر', 'الهمزة', 'الفيل', 'قريش', 'الماعون', 'الكوثر', 'الكافرون', 'النصر',
  'المسد', 'الإخلاص', 'الفلق', 'الناس',
];

const SRC = (n: number) => `https://server10.mp3quran.net/minsh/${String(n).padStart(3, '0')}.mp3`;
const SOURCE_PAGE = (n: number) => `https://surahquran.com/English/Al-Minshawi/${n}.html`;
const KEY = 'abosofyan-quran-player';

const fmt = (sec: number) => {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
};

export function QuranPlayer() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const wantPlay = useRef(false);
  const [surah, setSurah] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [volume, setVolume] = useState(0.7);
  const [autoNext, setAutoNext] = useState(true);
  const [cur, setCur] = useState(0);
  const [dur, setDur] = useState(0);
  const [error, setError] = useState(false);
  const [ready, setReady] = useState(false);

  // استرجاع آخر اختيار
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        const v = JSON.parse(raw) as { surah?: number; volume?: number; autoNext?: boolean };
        if (v.surah && v.surah >= 1 && v.surah <= 114) setSurah(v.surah);
        if (typeof v.volume === 'number') setVolume(Math.min(1, Math.max(0, v.volume)));
        if (typeof v.autoNext === 'boolean') setAutoNext(v.autoNext);
      }
    } catch {
      /* تجاهل */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify({ surah, volume, autoNext }));
    } catch {
      /* تجاهل */
    }
  }, [surah, volume, autoNext, ready]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  // لما السورة تتغير: حمّل الجديدة وكمّل تشغيل لو كان شغّال
  useEffect(() => {
    const a = audioRef.current;
    if (!a || !ready) return;
    setError(false);
    setCur(0);
    setDur(0);
    a.src = SRC(surah);
    a.load();
    if (wantPlay.current) {
      setLoading(true);
      a.play().catch(() => {
        setPlaying(false);
        setLoading(false);
      });
    }
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: `سورة ${SURAHS[surah - 1]}`,
          artist: 'الشيخ محمد صديق المنشاوي',
          album: 'القرآن الكريم — ترتيل',
        });
      } catch {
        /* تجاهل */
      }
    }
  }, [surah, ready]);

  const toggle = useCallback(() => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) {
      wantPlay.current = true;
      setError(false);
      setLoading(true);
      a.play().catch(() => {
        wantPlay.current = false;
        setPlaying(false);
        setLoading(false);
        setError(true);
      });
    } else {
      wantPlay.current = false;
      a.pause();
    }
  }, []);

  const step = (d: 1 | -1) => setSurah((s) => ((s - 1 + d + 114) % 114) + 1);

  return (
    <section
      dir="rtl"
      aria-label="مشغّل القرآن الكريم"
      className="mx-auto w-full max-w-[1180px] rounded-[var(--radius-lg)] border border-glass-white-10 bg-[var(--color-bg-secondary)] px-3 py-2.5"
    >
      <audio
        ref={audioRef}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => {
          setPlaying(false);
          setLoading(false);
        }}
        onPlaying={() => setLoading(false)}
        onWaiting={() => wantPlay.current && setLoading(true)}
        onTimeUpdate={(e) => setCur(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
        onError={() => {
          setError(true);
          setPlaying(false);
          setLoading(false);
        }}
        onEnded={() => {
          if (autoNext) step(1);
          else {
            wantPlay.current = false;
            setPlaying(false);
          }
        }}
      />

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-500/15 text-emerald-600">
            <BookOpen size={18} />
          </span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-extrabold text-text-primary">القرآن الكريم — الشيخ محمد صديق المنشاوي</p>
            <p className="truncate text-xs font-semibold text-text-muted">
              {error ? 'تعذّر تشغيل السورة — اتأكد من الاتصال أو جرّب سورة تانية' : playing ? `سورة ${SURAHS[surah - 1]}${loading ? ' · جارٍ التحميل…' : ''}` : 'اختار سورة واضغط تشغيل (مش بيشتغل تلقائيًا)'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => step(-1)} aria-label="السورة السابقة" className="grid h-8 w-8 place-items-center rounded-lg bg-glass-white-8 text-text-primary transition hover:bg-glass-white-10">
            <SkipForward size={15} />
          </button>
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'}
            className="grid h-10 w-10 place-items-center rounded-full bg-emerald-600 text-white shadow transition hover:bg-emerald-500"
          >
            {playing ? <Pause size={17} /> : <Play size={17} className="translate-x-[-1px]" />}
          </button>
          <button type="button" onClick={() => step(1)} aria-label="السورة التالية" className="grid h-8 w-8 place-items-center rounded-lg bg-glass-white-8 text-text-primary transition hover:bg-glass-white-10">
            <SkipBack size={15} />
          </button>
        </div>

        <select
          value={surah}
          onChange={(e) => setSurah(Number(e.target.value))}
          aria-label="اختيار السورة"
          className="h-9 min-w-[9.5rem] rounded-lg border border-glass-white-10 bg-[var(--color-bg-default)] px-2 text-sm font-semibold text-text-primary"
        >
          {SURAHS.map((name, i) => (
            <option key={name} value={i + 1}>
              {i + 1}. {name}
            </option>
          ))}
        </select>

        <div className="flex min-w-[10rem] flex-1 items-center gap-2" dir="ltr">
          <span className="w-9 text-center text-xs font-semibold tabular-nums text-text-muted">{fmt(cur)}</span>
          <input
            type="range"
            min={0}
            max={dur || 0}
            step={1}
            value={Math.min(cur, dur || 0)}
            disabled={!dur}
            onChange={(e) => {
              const a = audioRef.current;
              if (a) a.currentTime = Number(e.target.value);
            }}
            aria-label="موضع التلاوة"
            className="h-1.5 flex-1 accent-emerald-600"
          />
          <span className="w-9 text-center text-xs font-semibold tabular-nums text-text-muted">{fmt(dur)}</span>
        </div>

        <div className="flex items-center gap-2" dir="ltr">
          <button type="button" onClick={() => setVolume((v) => (v > 0 ? 0 : 0.7))} aria-label={volume > 0 ? 'كتم' : 'إلغاء الكتم'} className="text-text-muted hover:text-text-primary">
            {volume > 0 ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
          <input type="range" min={0} max={1} step={0.05} value={volume} onChange={(e) => setVolume(Number(e.target.value))} aria-label="مستوى الصوت" className="h-1.5 w-20 accent-emerald-600" />
        </div>

        <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-text-muted">
          <input type="checkbox" checked={autoNext} onChange={(e) => setAutoNext(e.target.checked)} className="accent-emerald-600" />
          السورة التالية تلقائيًا
        </label>
        {error && (
          <a href={SOURCE_PAGE(surah)} target="_blank" rel="noopener noreferrer" className="text-xs font-bold text-emerald-600 underline">
            فتح السورة في المصدر
          </a>
        )}
      </div>
    </section>
  );
}
