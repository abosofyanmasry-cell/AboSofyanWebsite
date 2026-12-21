'use client';

// ============================================================
// لعبة «فخ أخطاء البدايات» — رحلة براند ملابس من الفكرة للنمو، بقرارات بالسحب (يمين / يسار).
//
//  • 5 فصول (الفكرة · الإنتاج · التسويق · البيع · النمو)، في كل فصل 7 مواقف من مخزن 10 → حوالي 35–40 موقف في الجولة.
//  • بعد كل قرار بتشوف «بعد كام شهر» وتأثيره على الفلوس 💰 والسمعة ⭐ والعملاء 👥.
//  • عواقب حقيقية: بعض القرارات القديمة بترجعلك كموقف جديد بعد كام موقف (FOLLOWUPS).
//  • 3 قرارات صح ورا بعض = «سلسلة 🔥» ومكافأة للمؤشر الأضعف.
//  • 3 تلميحات من أبو سفيان في الجولة. حدث مفاجئ بين الفصول حسب أدائك. أوسمة في النهاية.
//  • ملء الشاشة: زرار أو مفتاح F (وفيه بديل CSS للأجهزة اللي مش بتدعم Fullscreen API، والخروج بـ Esc).
//  • إيقاع هادي: مفيش وقت ولا عدّاد. الجهتين بيتبدّلوا عشوائيًا في كل موقف.
//  • المحتوى في mistakesTrapScenarios.ts و mistakesTrapMore.ts.
// ============================================================

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useTransform, animate } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Crown, Lightbulb, Maximize2, Minimize2, RotateCcw, Trophy, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getGameLeaderboard, saveGameProgress, submitGameScore, type GameLeaderboard } from '@/actions/games';
import { AbuSofyanCartoon } from './AbuSofyanCartoon';
import { QuranPlayer } from './QuranPlayer';
import { GAME_OUTFITS } from '@/lib/games';
import { METERS, type Choice, type Effects, type MeterId, type Scenario } from './mistakesTrapScenarios';
import { BONUS_EVENTS, CHAPTERS, FOLLOWUPS, POOL, TROUBLE_EVENTS, type GameEvent } from './mistakesTrapMore';

const GAME_ID = 'mistakes-trap';
/** زيّ أبو سفيان في هذه اللعبة (مختلف عن باقي الألعاب — راجع GAME_OUTFITS) */
const OUTFIT = GAME_OUTFITS[GAME_ID];
const PER_CHAPTER = 7;
const START_METER = 50;
const MAX_METER = 100;
const SWIPE_DISTANCE = 110;
const START_HINTS = 3;
const STREAK_EVERY = 3;
const STREAK_BONUS = 5;
const CHAPTER_COUNT = CHAPTERS.length;

type Phase = 'menu' | 'chapterIntro' | 'deciding' | 'result' | 'chapterEnd' | 'end';
type Side = 'left' | 'right';
type Meters = Record<MeterId, number>;

interface Round {
  scenario: Scenario;
  /** الاختيار اللي على الشمال (والتاني على اليمين) */
  left: Choice;
  right: Choice;
  /** موقف ناتج عن قرار قديم */
  followUp?: boolean;
}

interface Taken {
  scenario: Scenario;
  choice: Choice;
  chapter: number;
  followUp: boolean;
}

interface ChapterResult {
  good: number;
  total: number;
  stars: number;
}

const shuffle = <T,>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** صيغة العدد بالعربي: شهر / شهرين / 3 شهور */
function monthsLabel(n: number): string {
  if (n === 1) return 'شهر';
  if (n === 2) return 'شهرين';
  return n <= 10 ? `${n} شهور` : `${n} شهرًا`;
}

const clamp = (n: number) => Math.max(0, Math.min(MAX_METER, n));

function makeRound(scenario: Scenario, followUp = false): Round {
  const flip = Math.random() < 0.5;
  return { scenario, left: flip ? scenario.b : scenario.a, right: flip ? scenario.a : scenario.b, followUp };
}

/** 5 فصول × 7 مواقف عشوائية من مخزن كل فصل */
function buildChapters(): Round[][] {
  return CHAPTERS.map((ch) =>
    shuffle(POOL.filter((s) => s.chapter === ch.id))
      .slice(0, PER_CHAPTER)
      .map((s) => makeRound(s))
  );
}

function applyFx(m: Meters, fx: Effects): Meters {
  return { cash: clamp(m.cash + fx.cash), rep: clamp(m.rep + fx.rep), cust: clamp(m.cust + fx.cust) };
}

function weakest(m: Meters): MeterId {
  return (Object.keys(m) as MeterId[]).reduce((a, b) => (m[b] < m[a] ? b : a));
}

function scoreOf(taken: Taken[], maxStreak: number, m: Meters, completed: boolean): number {
  const good = taken.filter((t) => t.choice.good).length;
  return good * 100 + maxStreak * 25 + (completed ? (m.cash + m.rep + m.cust) * 3 + 500 : 0);
}

function starsOf(good: number, total: number): number {
  const r = total ? good / total : 0;
  return r >= 0.85 ? 3 : r >= 0.6 ? 2 : 1;
}

function rankOf(good: number, total: number, survived: boolean): { title: string; note: string; emoji: string } {
  const r = total ? good / total : 0;
  if (!survived) return { title: 'وقعت في الفخ', note: 'البراند وقف قبل ما يكمل — راجع الدروس وجرّب تاني.', emoji: '🪤' };
  if (r >= 0.9) return { title: 'أستاذ تفادي الأخطاء', note: 'قرارات واعية تقريبًا في كل موقف.', emoji: '👑' };
  if (r >= 0.75) return { title: 'صاحب براند محترف', note: 'وقعت في كام غلطة بس وعرفت تتعافى.', emoji: '🏆' };
  if (r >= 0.6) return { title: 'مبتدئ واعد', note: 'ماشي كويس، شوية دروس وتبقى أقوى.', emoji: '🌱' };
  return { title: 'لسه بتتعلم', note: 'النجاة حلوة، بس محتاج تراجع أخطاء البدايات.', emoji: '📘' };
}

const METER_COLOR: Record<MeterId, string> = {
  cash: 'bg-emerald-500',
  rep: 'bg-amber-400',
  cust: 'bg-sky-500',
};

// ─── شريط المؤشرات ───────────────────────────────────────────
function MeterBar({ meters, deltas }: { meters: Meters; deltas?: Effects | null }) {
  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-3">
      {METERS.map((m) => {
        const v = meters[m.id];
        const d = deltas?.[m.id] ?? 0;
        const low = v <= 20;
        return (
          <div key={m.id} className="rounded-xl border border-glass-white-10 bg-[var(--color-bg-secondary)] px-3 py-2">
            <div className="flex items-center justify-between text-xs font-bold text-text-primary">
              <span>
                <span aria-hidden="true">{m.icon}</span> {m.label}
              </span>
              <span className="flex items-center gap-1 tabular-nums">
                {d !== 0 && (
                  <motion.span
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn('text-[11px] font-black', d > 0 ? 'text-emerald-600' : 'text-red-500')}
                  >
                    {d > 0 ? `+${d}` : d}
                  </motion.span>
                )}
                <span className={cn(low && 'text-red-500')}>{v}</span>
              </span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-glass-white-10" role="progressbar" aria-valuemin={0} aria-valuemax={MAX_METER} aria-valuenow={v} aria-label={m.label}>
              <motion.div
                className={cn('h-full rounded-full', low ? 'bg-red-500' : METER_COLOR[m.id])}
                initial={false}
                animate={{ width: `${v}%` }}
                transition={{ duration: 0.7, ease: 'easeOut' }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── كارت الموقف (قابل للسحب) ─────────────────────────────────
function SwipeCard({ round, onDecide }: { round: Round; onDecide: (side: Side) => void }) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-220, 0, 220], [-9, 0, 9]);
  const leftOpacity = useTransform(x, [-SWIPE_DISTANCE, -20, 0], [1, 0.35, 0]);
  const rightOpacity = useTransform(x, [0, 20, SWIPE_DISTANCE], [0, 0.35, 1]);
  const gone = useRef(false);

  const decide = useCallback(
    (side: Side) => {
      if (gone.current) return;
      gone.current = true;
      animate(x, side === 'left' ? -420 : 420, { duration: 0.28, ease: 'easeIn' }).then(() => onDecide(side));
    },
    [x, onDecide]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') decide('left');
      else if (e.key === 'ArrowRight') decide('right');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [decide]);

  const { scenario, left, right } = round;

  return (
    <div dir="ltr" className="mx-auto w-full max-w-md select-none">
      <div className="relative">
        <motion.div
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.9}
          style={{ x, rotate, touchAction: 'pan-y' }}
          onDragEnd={(_, info) => {
            if (info.offset.x <= -SWIPE_DISTANCE) decide('left');
            else if (info.offset.x >= SWIPE_DISTANCE) decide('right');
          }}
          whileTap={{ cursor: 'grabbing' }}
          className="relative cursor-grab overflow-hidden rounded-3xl border border-glass-white-10 bg-[var(--color-bg-default)] shadow-[var(--shadow-md)]"
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.4 }}
        >
          {/* لافتات الاتجاه أثناء السحب */}
          <motion.div
            style={{ opacity: leftOpacity }}
            className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-start p-3"
            aria-hidden="true"
          >
            <span className="max-w-[60%] rounded-xl bg-accent-500 px-3 py-1.5 text-sm font-black text-white shadow-lg" dir="rtl">
              {left.label}
            </span>
          </motion.div>
          <motion.div
            style={{ opacity: rightOpacity }}
            className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-end p-3"
            aria-hidden="true"
          >
            <span className="max-w-[60%] rounded-xl bg-accent-500 px-3 py-1.5 text-sm font-black text-white shadow-lg" dir="rtl">
              {right.label}
            </span>
          </motion.div>

          <div dir="rtl" className="px-6 pb-8 pt-12 text-center sm:px-8">
            {round.followUp && (
              <span className="mx-auto mb-3 inline-flex items-center gap-1 rounded-full bg-red-500/10 px-3 py-1 text-xs font-extrabold text-red-500">
                🔗 نتيجة قرار قديم رجعت لك
              </span>
            )}
            <div className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-[var(--accent-soft)] text-5xl" aria-hidden="true">
              {scenario.emoji}
            </div>
            <p className="mt-4 text-xs font-bold uppercase tracking-wide text-text-muted">{scenario.who}</p>
            <p className="mt-2 text-lg font-extrabold leading-9 text-text-primary sm:text-xl">{scenario.text}</p>
          </div>
        </motion.div>
      </div>

      {/* أزرار القرار (بديل للسحب) */}
      <div className="mt-5 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => decide('left')}
          className="group flex min-h-[3.5rem] items-center gap-2 rounded-2xl border border-glass-white-10 bg-[var(--color-bg-secondary)] px-3 py-2 text-start transition-all hover:-translate-y-0.5 hover:border-[var(--accent-line)] active:scale-95"
        >
          <ArrowLeft size={18} className="shrink-0 text-accent-600 transition-transform group-hover:-translate-x-1" aria-hidden="true" />
          <span dir="rtl" className="text-sm font-extrabold leading-5 text-text-primary">
            {left.label}
          </span>
        </button>
        <button
          type="button"
          onClick={() => decide('right')}
          className="group flex min-h-[3.5rem] flex-row-reverse items-center gap-2 rounded-2xl border border-glass-white-10 bg-[var(--color-bg-secondary)] px-3 py-2 text-end transition-all hover:-translate-y-0.5 hover:border-[var(--accent-line)] active:scale-95"
        >
          <ArrowRight size={18} className="shrink-0 text-accent-600 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          <span dir="rtl" className="text-sm font-extrabold leading-5 text-text-primary">
            {right.label}
          </span>
        </button>
      </div>
      <p dir="rtl" className="mt-3 text-center text-xs text-text-muted">
        اسحب الكارت يمين أو شمال — أو استخدم الأسهم ← →
      </p>
    </div>
  );
}

// ─── اللعبة ──────────────────────────────────────────────────
interface BadgeDef {
  emoji: string;
  title: string;
}

export function MistakesTrapGame() {
  const [phase, setPhase] = useState<Phase>('menu');
  const [brand, setBrand] = useState('');
  const [chapters, setChapters] = useState<Round[][]>([]);
  const [ci, setCi] = useState(0);
  const [ri, setRi] = useState(0);
  const [meters, setMeters] = useState<Meters>({ cash: START_METER, rep: START_METER, cust: START_METER });
  const [taken, setTaken] = useState<Taken[]>([]);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [month, setMonth] = useState(0);
  const [hintsLeft, setHintsLeft] = useState(START_HINTS);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hintOpen, setHintOpen] = useState(false);
  const [minMeter, setMinMeter] = useState(START_METER);
  const [scheduled, setScheduled] = useState<string[]>([]);
  const [lastDeltas, setLastDeltas] = useState<Effects | null>(null);
  const [streakNote, setStreakNote] = useState<{ meter: MeterId; streak: number } | null>(null);
  const [chapterResults, setChapterResults] = useState<ChapterResult[]>([]);
  const [chapterEvent, setChapterEvent] = useState<GameEvent | null>(null);
  const [broke, setBroke] = useState<MeterId | null>(null);
  const [saveInfo, setSaveInfo] = useState<{ isNewBest: boolean; score: number } | null>(null);
  const [board, setBoard] = useState<GameLeaderboard>({ rows: [], myBest: 0, myMaxLevel: 0, myStars: [], full: false });
  const nextBtn = useRef<HTMLButtonElement>(null);
  const introBtn = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  // ── ملء الشاشة (Fullscreen API + بديل CSS) ──
  const [nativeFs, setNativeFs] = useState(false);
  const [fallbackFs, setFallbackFs] = useState(false);
  const fs = nativeFs || fallbackFs;

  useEffect(() => {
    const onChange = () => {
      const d = document as Document & { webkitFullscreenElement?: Element | null };
      setNativeFs(!!(d.fullscreenElement || d.webkitFullscreenElement));
    };
    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      document.removeEventListener('webkitfullscreenchange', onChange);
    };
  }, []);

  // البديل: نمنع تمرير الصفحة ونقفل بـ Esc
  useEffect(() => {
    if (!fallbackFs) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFallbackFs(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [fallbackFs]);

  const toggleFullscreen = useCallback(async () => {
    const el = rootRef.current as (HTMLDivElement & { webkitRequestFullscreen?: () => void }) | null;
    if (!el) return;
    const d = document as Document & { webkitExitFullscreen?: () => void; webkitFullscreenElement?: Element | null };
    if (d.fullscreenElement || d.webkitFullscreenElement) {
      try {
        if (d.exitFullscreen) await d.exitFullscreen();
        else d.webkitExitFullscreen?.();
      } catch {
        /* تجاهل */
      }
      return;
    }
    if (fallbackFs) {
      setFallbackFs(false);
      return;
    }
    try {
      if (el.requestFullscreen) {
        await el.requestFullscreen();
        return;
      }
      if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
        return;
      }
    } catch {
      /* ننزل للبديل */
    }
    setFallbackFs(true);
  }, [fallbackFs]);

  // مفتاح F (إلا أثناء الكتابة في خانة اسم البراند)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key.toLowerCase() === 'f') toggleFullscreen();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleFullscreen]);

  const refreshBoard = useCallback(async () => {
    const res = await getGameLeaderboard(GAME_ID);
    setBoard((prev) => ({ ...res, myBest: Math.max(prev.myBest, res.myBest), myMaxLevel: Math.max(prev.myMaxLevel, res.myMaxLevel) }));
  }, []);

  useEffect(() => {
    refreshBoard();
  }, [refreshBoard]);

  const round = chapters[ci]?.[ri];
  const chapterDef = CHAPTERS[ci];
  const last = taken[taken.length - 1];
  const goodCount = useMemo(() => taken.filter((t) => t.choice.good).length, [taken]);
  const mistakes = useMemo(() => taken.filter((t) => !t.choice.good), [taken]);
  const brandName = brand.trim() || 'براندك';

  const start = () => {
    setChapters(buildChapters());
    setCi(0);
    setRi(0);
    setMeters({ cash: START_METER, rep: START_METER, cust: START_METER });
    setTaken([]);
    setStreak(0);
    setMaxStreak(0);
    setMonth(0);
    setHintsLeft(START_HINTS);
    setHintsUsed(0);
    setHintOpen(false);
    setMinMeter(START_METER);
    setScheduled([]);
    setLastDeltas(null);
    setStreakNote(null);
    setChapterResults([]);
    setChapterEvent(null);
    setBroke(null);
    setSaveInfo(null);
    setPhase('chapterIntro');
  };

  const decide = useCallback(
    (side: Side) => {
      if (!round) return;
      const choice = side === 'left' ? round.left : round.right;

      let m = applyFx(meters, choice.fx);
      const newStreak = choice.good ? streak + 1 : 0;
      let note: { meter: MeterId; streak: number } | null = null;
      if (choice.good && newStreak % STREAK_EVERY === 0) {
        const w = weakest(m);
        m = { ...m, [w]: clamp(m[w] + STREAK_BONUS) };
        note = { meter: w, streak: newStreak };
      }

      setLastDeltas({ cash: m.cash - meters.cash, rep: m.rep - meters.rep, cust: m.cust - meters.cust });
      setMeters(m);
      setMinMeter((v) => Math.min(v, m.cash, m.rep, m.cust));
      setStreak(newStreak);
      setMaxStreak((v) => Math.max(v, newStreak));
      setStreakNote(note);
      setMonth((v) => v + Math.max(1, Math.round(choice.months / 2)));
      setHintOpen(false);
      setTaken((t) => [...t, { scenario: round.scenario, choice, chapter: ci + 1, followUp: !!round.followUp }]);

      // نتيجة قرار قديم: بترجع كموقف جديد بعد موقفين
      const fu = FOLLOWUPS.find((f) => f.trigger === round.scenario.id && f.whenGood === choice.good && !scheduled.includes(f.scenario.id));
      if (fu) {
        setScheduled((s) => [...s, fu.scenario.id]);
        setChapters((cs) =>
          cs.map((ch, i) => {
            if (i !== ci) return ch;
            const pos = Math.min(ri + 3, ch.length);
            return [...ch.slice(0, pos), makeRound(fu.scenario, true), ...ch.slice(pos)];
          })
        );
      }
      setPhase('result');
    },
    [round, meters, streak, ci, ri, scheduled]
  );

  const finish = useCallback(
    (m: Meters, all: Taken[], failedOn: MeterId | null, cleared: number, maxS: number) => {
      const completed = !failedOn;
      const score = scoreOf(all, maxS, m, completed);
      setBroke(failedOn);
      setPhase('end');
      submitGameScore(GAME_ID, score, cleared, true).then((r) => {
        if (r.success) {
          setBoard((b) => ({ ...b, myBest: r.best ?? b.myBest, myMaxLevel: Math.max(b.myMaxLevel, cleared) }));
          setSaveInfo({ isNewBest: !!r.isNewBest, score });
          refreshBoard();
        } else {
          setSaveInfo({ isNewBest: false, score });
        }
      });
    },
    [refreshBoard]
  );

  const next = useCallback(() => {
    const failed = (Object.keys(meters) as MeterId[]).find((k) => meters[k] <= 0) ?? null;
    if (failed) return finish(meters, taken, failed, chapterResults.length, maxStreak);

    const chapterLen = chapters[ci].length;
    if (ri + 1 < chapterLen) {
      setRi((i) => i + 1);
      setLastDeltas(null);
      setStreakNote(null);
      setPhase('deciding');
      return;
    }

    // نهاية فصل
    const inCh = taken.filter((t) => t.chapter === ci + 1);
    const good = inCh.filter((t) => t.choice.good).length;
    const res: ChapterResult = { good, total: inCh.length, stars: starsOf(good, inCh.length) };
    const results = [...chapterResults, res];
    setChapterResults(results);
    saveGameProgress(GAME_ID, ci + 1, res.stars);
    submitGameScore(GAME_ID, scoreOf(taken, maxStreak, meters, false), results.length, false).then((r) => {
      if (r.success) setBoard((b) => ({ ...b, myBest: r.best ?? b.myBest, myMaxLevel: Math.max(b.myMaxLevel, results.length) }));
    });

    if (ci + 1 >= CHAPTER_COUNT) return finish(meters, taken, null, CHAPTER_COUNT, maxStreak);

    // حدث مفاجئ حسب أدائك في الفصل
    const ratio = inCh.length ? good / inCh.length : 0;
    const w = weakest(meters);
    let ev: GameEvent | null = null;
    if (ratio >= 0.75) ev = BONUS_EVENTS[w];
    else if (ratio <= 0.45) ev = TROUBLE_EVENTS[w];
    if (ev) {
      const e = ev;
      setMeters((m) => ({ ...m, [e.meter]: e.amount >= 0 ? clamp(m[e.meter] + e.amount) : Math.max(1, m[e.meter] + e.amount) }));
    }
    setChapterEvent(ev);
    setPhase('chapterEnd');
  }, [meters, taken, ci, ri, chapters, chapterResults, maxStreak, finish]);

  const nextChapter = () => {
    setCi((i) => i + 1);
    setRi(0);
    setLastDeltas(null);
    setStreakNote(null);
    setChapterEvent(null);
    setPhase('chapterIntro');
  };

  const useHint = () => {
    if (hintsLeft <= 0 || hintOpen) return;
    setHintsLeft((n) => n - 1);
    setHintsUsed((n) => n + 1);
    setHintOpen(true);
  };

  useEffect(() => {
    if (phase === 'result') nextBtn.current?.focus({ preventScroll: true });
    if (phase === 'chapterIntro' || phase === 'chapterEnd') introBtn.current?.focus({ preventScroll: true });
  }, [phase]);

  const completed = phase === 'end' && !broke;
  const rank = rankOf(goodCount, taken.length, !broke);
  const brokeMeter = broke ? METERS.find((m) => m.id === broke) : null;
  const followUpsTaken = taken.filter((t) => t.followUp);

  const badges: BadgeDef[] = [];
  if (completed && mistakes.length === 0) badges.push({ emoji: '🏅', title: 'بدون أخطاء' });
  if (maxStreak >= 8) badges.push({ emoji: '🔥', title: `سلسلة ×${maxStreak}` });
  if (completed && meters.cash >= 80) badges.push({ emoji: '💰', title: 'خزنة ذهب' });
  if (completed && meters.rep >= 80) badges.push({ emoji: '⭐', title: 'نجم الصفحة' });
  if (completed && meters.cust >= 80) badges.push({ emoji: '👥', title: 'جمهور عريض' });
  if (completed && minMeter <= 10) badges.push({ emoji: '🧗', title: 'ناجي من الحافة' });
  if (completed && hintsUsed === 0) badges.push({ emoji: '🧠', title: 'معتمد على نفسه' });
  if (followUpsTaken.filter((t) => t.choice.good).length >= 2) badges.push({ emoji: '🛠️', title: 'مصلّح أخطاء' });

  return (
    <div
      ref={rootRef}
      dir="rtl"
      className={cn('space-y-5', fs && 'lgl-game-fs')}
      style={fallbackFs ? { position: 'fixed', inset: 0, zIndex: 9999, height: '100dvh', width: '100vw' } : undefined}
    >
      {/* شريط الأدوات: ملء الشاشة */}
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label={fs ? 'خروج من ملء الشاشة' : 'ملء الشاشة'}
          title="ملء الشاشة (F)"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-glass-white-10 bg-[var(--color-bg-secondary)] px-3 text-xs font-bold text-text-secondary transition-colors hover:text-accent-600"
        >
          {fs ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          {fs ? 'خروج' : 'ملء الشاشة'}
        </button>
      </div>
      {/* مشغّل القرآن: مستقل عن اللعبة (مفيش تشغيل تلقائي) */}
      <QuranPlayer />
      <div className={cn('lgl-game-inner mx-auto w-full space-y-5', fs ? 'max-w-4xl' : 'max-w-3xl')}>
      {/* ═════════ القائمة ═════════ */}
      {phase === 'menu' && (
        <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="panel text-center">
          <div className="mx-auto w-28">
            <AbuSofyanCartoon outfit={OUTFIT} mood="talk" className="h-auto w-full" />
          </div>
          <h2 className="lgl-title mt-3 text-2xl font-black">فخ أخطاء البدايات</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-7 text-text-secondary">
            ابنِ براند ملابس من الفكرة لحد النمو. كل موقف قدامه قرارين — اسحب يمين أو شمال. وبعد كل قرار
            هتشوف إيه اللي حصل <b className="text-text-primary">بعد شهور</b>… وبعض قراراتك القديمة هترجعلك!
          </p>

          <label className="mx-auto mt-5 block max-w-xs text-start">
            <span className="mb-1 block text-xs font-bold text-text-muted">اسم براندك (اختياري)</span>
            <input
              type="text"
              value={brand}
              maxLength={20}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="مثال: نسمة"
              className="w-full rounded-[var(--radius-md)] border border-glass-white-10 bg-[var(--color-bg-default)] px-3 py-2.5 text-sm text-text-primary outline-none focus:border-accent"
            />
          </label>

          <ol className="mx-auto mt-5 grid max-w-2xl gap-2 text-start text-sm sm:grid-cols-5">
            {CHAPTERS.map((c, i) => {
              const reached = board.myMaxLevel >= c.id;
              return (
                <li key={c.id} className={cn('rounded-xl border p-3', reached ? 'border-[var(--accent-line)] bg-[var(--accent-soft)]' : 'border-glass-white-10 bg-[var(--color-bg-default)]')}>
                  <span className="text-xl" aria-hidden="true">{c.emoji}</span>
                  <b className="mt-1 block text-xs font-extrabold leading-5 text-text-primary">
                    {i + 1}. {c.title}
                  </b>
                  {reached && <small className="text-[10px] font-bold text-accent-600">✓ خلّصته</small>}
                </li>
              );
            })}
          </ol>

          <ul className="mx-auto mt-4 grid max-w-xl gap-2 text-start text-xs leading-6 text-text-secondary sm:grid-cols-2">
            <li>👆 اسحب الكارت أو اضغط الأزرار / الأسهم ← →</li>
            <li>🔥 3 قرارات صح ورا بعض = سلسلة ومكافأة</li>
            <li>💡 {START_HINTS} تلميحات من أبو سفيان في الجولة</li>
            <li>🔗 قرار غلط النهارده ممكن يرجعلك كأزمة</li>
          </ul>

          <p className="mt-4 text-xs text-text-muted">
            {CHAPTER_COUNT} فصول · حوالي {CHAPTER_COUNT * PER_CHAPTER}–{CHAPTER_COUNT * PER_CHAPTER + 5} موقف · مفيش وقت محدد، خد راحتك
            {board.myBest > 0 ? ` · أفضل نتيجة ليك: ${board.myBest}` : ''}
          </p>
          <button
            type="button"
            onClick={start}
            className="btn-shine mt-4 inline-flex h-12 items-center gap-2 rounded-[var(--radius-md)] bg-gradient-to-br from-accent-500 to-accent-600 px-8 text-sm font-extrabold text-white shadow-[var(--shadow-accent)] transition-transform active:scale-95"
          >
            ابدأ الرحلة
          </button>
        </motion.section>
      )}

      {/* ═════════ مقدمة الفصل ═════════ */}
      {phase === 'chapterIntro' && chapterDef && (
        <motion.section key={`intro-${ci}`} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="panel text-center">
          <p className="text-xs font-bold text-text-muted">
            الفصل {ci + 1} من {CHAPTER_COUNT}
          </p>
          <div className="mx-auto mt-3 grid h-24 w-24 place-items-center rounded-3xl bg-[var(--accent-soft)] text-6xl" aria-hidden="true">
            {chapterDef.emoji}
          </div>
          <h2 className="lgl-title mt-4 text-2xl font-black">{chapterDef.title}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-text-secondary">{chapterDef.intro}</p>
          <p className="mt-3 text-xs text-text-muted">
            براند «{brandName}» · الشهر {month} من الرحلة
          </p>
          <div className="mx-auto mt-5 max-w-xl">
            <MeterBar meters={meters} />
          </div>
          <button
            ref={introBtn}
            type="button"
            onClick={() => setPhase('deciding')}
            className="btn-shine mt-5 inline-flex h-11 items-center gap-2 rounded-[var(--radius-md)] bg-gradient-to-br from-accent-500 to-accent-600 px-8 text-sm font-extrabold text-white shadow-[var(--shadow-accent)] transition-transform active:scale-95"
          >
            يلا نبدأ الفصل
          </button>
        </motion.section>
      )}

      {/* ═════════ اللعب ═════════ */}
      {(phase === 'deciding' || phase === 'result') && round && chapterDef && (
        <>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-text-secondary sm:text-sm">
              <span>
                {chapterDef.emoji} الفصل {ci + 1}: {chapterDef.title}
              </span>
              <span className="flex items-center gap-3">
                {streak >= 2 && <span className="text-orange-500">🔥 ×{streak}</span>}
                <span>📅 الشهر {month}</span>
              </span>
            </div>
            <div className="flex gap-1.5" aria-hidden="true">
              {CHAPTERS.map((c, i) => {
                const len = chapters[i]?.length || PER_CHAPTER;
                const pct = i < ci ? 100 : i === ci ? ((ri + (phase === 'result' ? 1 : 0)) / len) * 100 : 0;
                return (
                  <span key={c.id} className="h-2 flex-1 overflow-hidden rounded-full bg-glass-white-10">
                    <motion.span className="block h-full rounded-full bg-accent-500" initial={false} animate={{ width: `${pct}%` }} />
                  </span>
                );
              })}
            </div>
            <p className="text-[11px] text-text-muted">
              الموقف {ri + 1} من {chapters[ci].length} · براند «{brandName}»
            </p>
          </div>

          <MeterBar meters={meters} deltas={phase === 'result' ? lastDeltas : null} />

          <AnimatePresence mode="wait">
            {phase === 'deciding' ? (
              <motion.div key={`card-${round.scenario.id}`} exit={{ opacity: 0 }} className="space-y-3">
                <SwipeCard round={round} onDecide={decide} />

                <div className="mx-auto w-full max-w-md">
                  {hintOpen ? (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-center gap-3 rounded-2xl border border-[var(--accent-line)] bg-[var(--accent-soft)] p-3"
                    >
                      <div className="w-12 shrink-0">
                        <AbuSofyanCartoon outfit={OUTFIT} mood="talk" className="h-auto w-full" />
                      </div>
                      <p className="text-sm font-bold leading-7 text-text-primary">«{round.scenario.hint}»</p>
                    </motion.div>
                  ) : (
                    <button
                      type="button"
                      onClick={useHint}
                      disabled={hintsLeft <= 0}
                      className="mx-auto flex items-center gap-2 rounded-full border border-glass-white-10 bg-[var(--color-bg-secondary)] px-4 py-2 text-xs font-bold text-text-secondary transition-colors hover:text-accent-600 disabled:opacity-40"
                    >
                      <Lightbulb size={14} className="text-amber-500" />
                      استشر أبو سفيان ({hintsLeft})
                    </button>
                  )}
                </div>
              </motion.div>
            ) : (
              last && (
                <motion.article
                  key={`res-${round.scenario.id}`}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mx-auto w-full max-w-md overflow-hidden rounded-3xl border border-glass-white-10 bg-[var(--color-bg-default)] shadow-[var(--shadow-md)]"
                >
                  <div
                    className={cn(
                      'flex items-center justify-between gap-3 px-5 py-3 text-sm font-extrabold',
                      last.choice.good ? 'bg-[var(--color-success-bg)] text-emerald-600' : 'bg-[var(--color-error-bg)] text-red-500'
                    )}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {last.choice.good ? <Check size={16} /> : <X size={16} />}
                      {last.choice.good ? 'قرار موفّق' : 'وقعت في الفخ'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs">⏳ بعد {monthsLabel(last.choice.months)}</span>
                  </div>

                  <div className="space-y-4 p-5">
                    <p className="text-xs font-bold text-text-muted">قرارك: «{last.choice.label}»</p>
                    <div className="flex items-start gap-3">
                      <div className="w-16 shrink-0">
                        <AbuSofyanCartoon outfit={OUTFIT} mood={last.choice.good ? 'happy' : 'sad'} className="h-auto w-full" />
                      </div>
                      <p className="text-base font-bold leading-8 text-text-primary">{last.choice.outcome}</p>
                    </div>
                    {streakNote && (
                      <p className="rounded-xl bg-orange-500/10 p-3 text-sm font-bold leading-7 text-orange-600">
                        🔥 سلسلة ×{streakNote.streak}! مكافأة +{STREAK_BONUS} لمؤشر «{METERS.find((m) => m.id === streakNote.meter)?.label}».
                      </p>
                    )}
                    <div className="rounded-xl bg-[var(--accent-soft)] p-3 text-sm leading-7 text-text-secondary">
                      <b className="text-text-primary">💡 الدرس: </b>
                      {last.scenario.lesson}
                    </div>
                    <button
                      ref={nextBtn}
                      type="button"
                      onClick={next}
                      className="btn-shine inline-flex h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-gradient-to-br from-accent-500 to-accent-600 text-sm font-extrabold text-white shadow-[var(--shadow-accent)] transition-transform active:scale-95"
                    >
                      {(Object.values(meters) as number[]).some((v) => v <= 0)
                        ? 'شوف نتيجتك'
                        : ri + 1 >= chapters[ci].length
                          ? ci + 1 >= CHAPTER_COUNT
                            ? 'شوف نتيجتك'
                            : 'نهاية الفصل'
                          : 'الموقف اللي بعده'}
                    </button>
                  </div>
                </motion.article>
              )
            )}
          </AnimatePresence>
        </>
      )}

      {/* ═════════ نهاية فصل ═════════ */}
      {phase === 'chapterEnd' && chapterDef && chapterResults[ci] && (
        <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="panel space-y-4 text-center">
          <p className="text-xs font-bold text-text-muted">
            خلّصت الفصل {ci + 1} من {CHAPTER_COUNT}
          </p>
          <div className="text-4xl" aria-hidden="true">{'⭐'.repeat(chapterResults[ci].stars)}</div>
          <h2 className="text-xl font-black text-text-primary">{chapterDef.title}</h2>
          <p className="text-sm text-text-secondary">
            قرارات صح: {chapterResults[ci].good} من {chapterResults[ci].total} · الشهر {month} من رحلة «{brandName}»
          </p>

          {chapterEvent && (
            <div
              className={cn(
                'mx-auto max-w-md rounded-2xl border p-4 text-start',
                chapterEvent.amount >= 0 ? 'border-emerald-500/30 bg-[var(--color-success-bg)]' : 'border-red-500/30 bg-[var(--color-error-bg)]'
              )}
            >
              <b className="block text-sm font-extrabold text-text-primary">
                {chapterEvent.emoji} حدث مفاجئ: {chapterEvent.title}
              </b>
              <p className="mt-1 text-sm leading-7 text-text-secondary">{chapterEvent.text}</p>
              <p className={cn('mt-1 text-xs font-black', chapterEvent.amount >= 0 ? 'text-emerald-600' : 'text-red-500')}>
                {METERS.find((m) => m.id === chapterEvent.meter)?.label}: {chapterEvent.amount > 0 ? `+${chapterEvent.amount}` : chapterEvent.amount}
              </p>
            </div>
          )}

          <div className="mx-auto max-w-xl">
            <MeterBar meters={meters} />
          </div>

          <button
            ref={introBtn}
            type="button"
            onClick={nextChapter}
            className="btn-shine inline-flex h-11 items-center gap-2 rounded-[var(--radius-md)] bg-gradient-to-br from-accent-500 to-accent-600 px-8 text-sm font-extrabold text-white shadow-[var(--shadow-accent)] transition-transform active:scale-95"
          >
            الفصل اللي بعده: {CHAPTERS[ci + 1]?.title}
          </button>
        </motion.section>
      )}

      {/* ═════════ النهاية ═════════ */}
      {phase === 'end' && (
        <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="panel space-y-5">
          <div className="text-center">
            <div className="text-5xl" aria-hidden="true">{rank.emoji}</div>
            <h2 className="lgl-title mt-2 text-2xl font-black">{rank.title}</h2>
            <p className="mt-1 text-sm text-text-secondary">
              براند «{brandName}» · {month} شهر من الرحلة.{' '}
              {brokeMeter ? `مؤشر «${brokeMeter.label}» وصل صفر في الفصل ${ci + 1}. ` : 'وصلت لآخر الرحلة! '}
              {rank.note}
            </p>
            <p className="mt-3 text-sm font-bold text-text-primary">
              قرارات صح: {goodCount} من {taken.length} · أطول سلسلة ×{maxStreak}
              {saveInfo && (
                <span className="mx-2 inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs text-accent-600 dark:text-accent-300">
                  <Trophy size={13} /> {saveInfo.score} نقطة{saveInfo.isNewBest ? ' — رقم قياسي جديد!' : ''}
                </span>
              )}
            </p>
          </div>

          <MeterBar meters={meters} />

          {badges.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-extrabold text-text-primary">أوسمتك</h3>
              <ul className="flex flex-wrap gap-2">
                {badges.map((b) => (
                  <li key={b.title} className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-extrabold text-text-primary">
                    <span aria-hidden="true">{b.emoji}</span> {b.title}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {chapterResults.length > 0 && (
            <ul className="grid gap-2 sm:grid-cols-5">
              {chapterResults.map((r, i) => (
                <li key={i} className="rounded-xl border border-glass-white-10 bg-[var(--color-bg-default)] p-2 text-center text-xs">
                  <span aria-hidden="true">{CHAPTERS[i].emoji}</span>
                  <b className="block text-text-primary">الفصل {i + 1}</b>
                  <span className="text-text-muted">
                    {r.good}/{r.total} {'⭐'.repeat(r.stars)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {mistakes.length > 0 ? (
            <div>
              <h3 className="mb-2 text-sm font-extrabold text-text-primary">الأخطاء اللي وقعت فيها ({mistakes.length})</h3>
              <ul className="max-h-[28rem] space-y-2 overflow-y-auto thin-scrollbar">
                {mistakes.map((t) => {
                  const better = t.scenario.a.good ? t.scenario.a : t.scenario.b;
                  return (
                    <li key={t.scenario.id} className="rounded-xl border border-glass-white-10 bg-[var(--color-bg-default)] p-3 text-sm leading-7">
                      <b className="block text-text-primary">
                        {t.scenario.emoji} اخترت «{t.choice.label}»
                        {t.followUp && <span className="mx-2 rounded-full bg-red-500/10 px-2 py-0.5 text-[10px] text-red-500">نتيجة قرار قديم</span>}
                      </b>
                      <span className="text-text-secondary">الأفضل كان: «{better.label}». {t.scenario.lesson}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <p className="rounded-xl bg-[var(--color-success-bg)] p-3 text-center text-sm font-bold text-emerald-600">
              ولا غلطة في الجولة دي — قرارات محترفة 👏
            </p>
          )}

          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={start}
              className="btn-shine inline-flex h-11 items-center gap-2 rounded-[var(--radius-md)] bg-gradient-to-br from-accent-500 to-accent-600 px-6 text-sm font-extrabold text-white shadow-[var(--shadow-accent)] transition-transform active:scale-95"
            >
              <RotateCcw size={16} />
              جولة جديدة بمواقف مختلفة
            </button>
            <button
              type="button"
              onClick={() => setPhase('menu')}
              className="inline-flex h-11 items-center rounded-[var(--radius-md)] border border-glass-white-10 px-5 text-sm font-bold text-text-secondary transition-colors hover:text-accent-600"
            >
              القائمة
            </button>
          </div>
        </motion.section>
      )}

      {/* ═════════ لوحة الصدارة ═════════ */}
      <section className="rounded-[var(--radius-lg)] border border-glass-white-10 bg-[var(--color-bg-secondary)] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="inline-flex items-center gap-2 text-sm font-extrabold text-text-primary">
            <Crown size={16} className="text-amber-500" />
            {board.full ? 'أفضل اللاعبين' : 'سجلّك'}
          </h3>
          <span className="text-xs font-semibold text-text-muted">
            {board.myBest > 0 ? `أفضل نتيجة ليك: ${board.myBest}` : ''}
            {board.myMaxLevel > 0 ? ` · أعلى فصل: ${board.myMaxLevel}/${CHAPTER_COUNT}` : ''}
          </span>
        </div>
        {board.rows.length === 0 ? (
          <p className="text-sm text-text-muted">لسه مفيش نتايج — خلّص فصل وسجّل أول رقم.</p>
        ) : (
          <ol className="space-y-1.5">
            {board.rows.map((r) => (
              <li key={r.userId} className="flex items-center gap-3 rounded-lg bg-[var(--color-bg-default)] px-3 py-2 text-sm">
                <span
                  className={cn(
                    'grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-black',
                    r.rank === 1 ? 'bg-amber-300 text-amber-950' : r.rank === 2 ? 'bg-slate-300 text-slate-800' : r.rank === 3 ? 'bg-orange-300 text-orange-950' : 'bg-glass-white-8 text-text-secondary'
                  )}
                >
                  {r.rank}
                </span>
                <span className="min-w-0 flex-1 truncate font-semibold text-text-primary">{r.name || 'لاعب'}</span>
                <span className="text-xs font-semibold text-text-muted">فصل {Math.max(1, r.level)}/{CHAPTER_COUNT}</span>
                <span className="font-extrabold tabular-nums text-accent-600 dark:text-accent-300">{r.best}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
      </div>
    </div>
  );
}
