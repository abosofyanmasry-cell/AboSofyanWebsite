'use client';

// ============================================================
// لعبة «مدير المبيعات» — أبو سفيان (2D كرتوني) في محل ملابس.
//
//  • 20 مرحلة (levels.ts): 1–10 رحلة المحل، و11–20 «السنة والسوق»:
//      مواسم (رمضان/العيد/الصيف/المدارس/الشتا/رأس السنة) + متغيرات سوق (غلاء الدولار، موجات زحمة،
//      أصناف عليها طلب عالي 🔥) + مراحل مصنع (استلام شحنة وتخصيص/تصنيع البضاعة) + زيّ مختلف لأبو سفيان في كل مرحلة.
//  • الزباين بيدخلوا بطلبات، وأنت تختار القطعة الصح قبل ما صبرهم يخلص.
//  • بعض الزباين عندهم اعتراض («غالي!») — اختار الرد الصح قبل البيع (تعليم مهارات بيع حقيقية).
//  • وضع ملء الشاشة: زر في الشريط العلوي أو مفتاح F (وفيه بديل CSS للأجهزة اللي مش بتدعم Fullscreen API).
//  • الحالة كلها في useRef (محرك بسيط) + إعادة رسم كل 100ms أثناء اللعب.
//  • مراحل المصنع (mode = 'factory'): نفس الأرواح والوقت والنقاط، لكن بدل الزباين بتيجي «مهام»:
//      - استلام: قارن الشحنة بأمر الشراء واختار (استلم / سجّل النقص / ارفض).
//      - تخصيص: طابق مواصفات العميل خطوة بخطوة (الصنف، اللون، الطباعة، المقاس).
//  • الاختصارات: 1-7 للقطع/ردود الاعتراض/قرارات المصنع — P إيقاف مؤقت — F ملء الشاشة — M كتم الصوت.
// ============================================================

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Crown,
  Flame,
  Heart,
  Lock,
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  RotateCcw,
  Star,
  Target,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  getGameLeaderboard,
  saveGameProgress,
  submitGameScore,
  type GameLeaderboard,
} from '@/actions/games';
import { AbuSofyanCartoon, OUTFIT_LABEL, type AbuMood, type AbuOutfit } from './AbuSofyanCartoon';
import { ShopBackdrop } from './ShopBackdrop';
import { QuranPlayer } from './QuranPlayer';
import { LEVEL_COUNT, THEMES, type LevelDef, type MarketSurge } from './levels';
import { LEVELS } from './productsPlus';
import { useSideMode } from '@/lib/side-mode';
import {
  ALL_OBJECTIONS,
  CustomerFace,
  DELIVERY_OPTIONS,
  DELIVERY_WHY,
  END_TIPS,
  DESTINATIONS,
  FACTORY_CLIENTS,
  FACTORY_COLORS,
  FACTORY_PRINTS,
  FACTORY_SIZES,
  HAIRS,
  ITEM_BY_ID,
  ItemIcon,
  OBJECTIONS,
  SCARVES,
  SHIRTS,
  SKINS,
  STEP_LABEL,
  STEP_WHY,
  rankTitle,
  type CustomerState,
  type CustomizeStep,
  type DeliveryKind,
  type ItemId,
  type Look,
  type ObjectionDef,
} from './gameParts';

// ─── إعدادات اللعبة ─────────────────────────────────────────
const GAME_ID = 'sales-manager';
const START_LIVES = 3;
const BOOST_MS = 8_000;

type Phase = 'menu' | 'briefing' | 'playing' | 'paused' | 'levelDone' | 'failed' | 'campaignDone';
type ObjState = ObjectionDef & { shuffled: { t: string; ok: boolean }[] };

interface Customer {
  id: number;
  slot: number;
  look: Look;
  wants: ItemId[];
  got: ItemId[];
  /** طابور الاعتراضات: أول عنصر هو الاعتراض الحالي */
  objections: ObjState[];
  patience: number;
  maxPatience: number;
  state: CustomerState;
  leaveAt: number;
  hitUntil: number;
  vip: boolean;
  rush: boolean;
  /** مشتري سري 🕵️ */
  secret: boolean;
  /** لسه من غير أخطاء مع الزبون ده؟ */
  clean: boolean;
}

type PowerId = 'freeze' | 'hint' | 'double';
const POWERS: { id: PowerId; key: string; icon: string; label: string }[] = [
  { id: 'freeze', key: 'Z', icon: '❄️', label: 'تجميد' },
  { id: 'hint', key: 'X', icon: '💡', label: 'تلميح' },
  { id: 'double', key: 'C', icon: '✨', label: '×2' },
];

/** خيار في خطوة تخصيص (صنف / لون / طباعة / مقاس) */
interface FOpt {
  id: string;
  label: string;
  ok: boolean;
  swatch?: string;
  icon?: string;
  item?: ItemId;
}

/** مهمة مصنع: استلام شحنة أو تخصيص/تصنيع طلبية */
interface FTask {
  id: number;
  kind: 'receive' | 'customize' | 'dispatch' | 'stocktake' | 'quality' | 'pricing';
  state: 'working' | 'done';
  patience: number;
  maxPatience: number;
  leaveAt: number;
  hitUntil: number;
  // استلام
  item: ItemId;
  ordered: number;
  qty: number;
  shown: ItemId;
  defects: number;
  scenario: DeliveryKind;
  // تخصيص
  client: string;
  spec: { item: ItemId; color: string; print: string; size: string };
  steps: CustomizeStep[];
  stepIdx: number;
  chosen: Partial<Record<CustomizeStep, string>>;
  opts: FOpt[];
  // شحن / جرد
  why: string;
  urgent: boolean;
}

interface Popup {
  id: number;
  slot: number;
  text: string;
  tone: 'good' | 'bad' | 'gold';
  until: number;
}

/** مؤثرات صغيرة (عملات بتطير لما تبيع) */
interface Fx {
  id: number;
  slot: number;
  dx: number;
  until: number;
}

/** لافتة كبيرة في نص الشاشة (كومبو، هجوم، آخر 10 ثواني…) */
interface BigText {
  id: number;
  text: string;
  sub?: string;
  tone: 'fire' | 'gold' | 'red' | 'blue';
  until: number;
}

/** عملة ذهبية بتظهر فجأة — اضغط عليها قبل ما تختفي */
interface Coin {
  id: number;
  x: number;
  y: number;
  until: number;
}

interface Tip {
  text: string;
  ok: boolean;
  until: number;
}

interface G {
  t: number;
  timeLeft: number;
  score: number;
  combo: number;
  bestCombo: number;
  sales: number;
  lost: number;
  lives: number;
  customers: Customer[];
  selected: number | null;
  nextId: number;
  spawnIn: number;
  popups: Popup[];
  mood: AbuMood;
  moodUntil: number;
  walkUntil: number;
  handUntil: number;
  tip: Tip | null;
  abuSlot: number;
  boostUntil: number;
  nextBoostAt: number;
  /** وقت إنهاء المرحلة بعد بلوغ الهدف (لإظهار حركة الفرح) */
  winAt: number;
  /** مراحل المصنع: المهمة الحالية + الفاصل قبل اللي بعدها + عدّاد (للتبديل في المرحلة المختلطة) */
  task: FTask | null;
  nextTaskIn: number;
  taskSeq: number;
  /** هل اتعلنت موجة السوق في المرحلة؟ */
  surgeAnnounced: boolean;
  /** القدرات الخاصة (بتتكسب كل 5 كومبو) */
  powers: Record<PowerId, number>;
  freezeUntil: number;
  hintUntil: number;
  doubleNext: boolean;
  mistakes: number;
  fx: Fx[];
  big: BigText | null;
  shakeUntil: number;
  coin: Coin | null;
  nextCoinAt: number;
  rushUntil: number;
  nextRushAt: number;
  lastTickSec: number;
}

interface LevelResult {
  passed: boolean;
  reason: 'lives' | 'time' | 'target';
  levelScore: number;
  timeBonus: number;
  stars: number;
  sales: number;
  lost: number;
  bestCombo: number;
  lives: number;
  medals: string[];
}

function newGame(L: LevelDef): G {
  return {
    t: 0,
    timeLeft: L.durationMs,
    score: 0,
    combo: 0,
    bestCombo: 0,
    sales: 0,
    lost: 0,
    lives: START_LIVES,
    customers: [],
    selected: null,
    nextId: 1,
    spawnIn: 600,
    popups: [],
    mood: 'idle',
    moodUntil: 0,
    walkUntil: 0,
    handUntil: 0,
    tip: null,
    abuSlot: Math.min(1, L.slots - 1),
    boostUntil: 0,
    nextBoostAt: 11_000 + Math.random() * 5_000,
    winAt: 0,
    task: null,
    nextTaskIn: 700,
    taskSeq: 0,
    surgeAnnounced: false,
    powers: { freeze: 1, hint: 1, double: 0 },
    freezeUntil: 0,
    hintUntil: 0,
    doubleNext: false,
    mistakes: 0,
    fx: [],
    big: null,
    shakeUntil: 0,
    coin: null,
    nextCoinAt: 8_000 + Math.random() * 6_000,
    rushUntil: 0,
    nextRushAt: 18_000 + Math.random() * 10_000,
    lastTickSec: -1,
  };
}

const rand = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** موجة السوق الشغّالة دلوقتي (لو فيه) حسب تقدّم المرحلة 0..1 */
function surgeAt(L: LevelDef, progress: number): MarketSurge | null {
  return L.surge && progress >= L.surge.from && progress <= L.surge.to ? L.surge : null;
}

function blankTask(id: number, kind: FTask['kind'], patience: number): FTask {
  return {
    id,
    kind,
    state: 'working',
    patience,
    maxPatience: patience,
    leaveAt: 0,
    hitUntil: 0,
    item: 'tshirt',
    ordered: 0,
    qty: 0,
    shown: 'tshirt',
    defects: 0,
    scenario: 'ok',
    client: '',
    spec: { item: 'tshirt', color: 'black', print: 'none', size: 'M' },
    steps: [],
    stepIdx: 0,
    chosen: {},
    opts: [],
    why: '',
    urgent: false,
  };
}

/** خيارات خطوة التخصيص: واحد صح + بدايل */
function buildOpts(step: CustomizeStep, spec: FTask['spec'], pool: ItemId[]): FOpt[] {
  if (step === 'item') {
    const others = shuffle(pool.filter((i) => i !== spec.item)).slice(0, 2);
    return shuffle([spec.item, ...others]).map((i) => ({ id: i, label: ITEM_BY_ID[i].name, item: i, ok: i === spec.item }));
  }
  if (step === 'color') {
    const right = FACTORY_COLORS.filter((c) => c.id === spec.color);
    const others = shuffle(FACTORY_COLORS.filter((c) => c.id !== spec.color)).slice(0, 3);
    return shuffle([...right, ...others]).map((c) => ({ id: c.id, label: c.name, swatch: c.hex, ok: c.id === spec.color }));
  }
  if (step === 'print') {
    return shuffle(FACTORY_PRINTS).map((p) => ({ id: p.id, label: p.name, icon: p.icon, ok: p.id === spec.print }));
  }
  return FACTORY_SIZES.map((z) => ({ id: z, label: z, ok: z === spec.size }));
}

// ─── صوت بسيط (WebAudio) ────────────────────────────────────
function useBeep() {
  const ctxRef = useRef<AudioContext | null>(null);
  const mutedRef = useRef(false);
  const [muted, setMuted] = useState(false);

  const beep = useCallback((freq: number, dur = 0.09, type: OscillatorType = 'sine', vol = 0.05, delay = 0) => {
    if (mutedRef.current || typeof window === 'undefined') return;
    try {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      if (!ctxRef.current) ctxRef.current = new Ctor();
      const ctx = ctxRef.current;
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur);
    } catch {
      /* الصوت اختياري */
    }
  }, []);

  /** نغمة فوز/خسارة قصيرة */
  const jingle = useCallback(
    (notes: number[]) => {
      notes.forEach((f, i) => beep(f, 0.18, 'triangle', 0.05, i * 0.13));
    },
    [beep]
  );

  const toggle = useCallback(() => {
    mutedRef.current = !mutedRef.current;
    setMuted(mutedRef.current);
  }, []);

  return { beep, jingle, muted, toggle };
}

// ─── نجوم ───────────────────────────────────────────────────
function Stars({ n, size = 16, className }: { n: number; size?: number; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-[2px]', className)} aria-label={`${n} من 3 نجوم`}>
      {[1, 2, 3].map((i) => (
        <Star key={i} size={size} className={i <= n ? 'fill-amber-300 text-amber-300' : 'text-white/25'} />
      ))}
    </span>
  );
}

// ─── قصاصات احتفال ──────────────────────────────────────────
function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 44 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 0.8,
        dur: 1.8 + Math.random() * 1.6,
        color: rand(['#fbbf24', '#34d399', '#60a5fa', '#f472b6', '#fb923c', '#a78bfa']),
        rot: 240 + Math.random() * 480,
        w: 6 + Math.random() * 6,
      })),
    []
  );
  return (
    <div className="pointer-events-none absolute inset-0 z-[55] overflow-hidden" aria-hidden="true">
      {pieces.map((p) => (
        <motion.span
          key={p.id}
          initial={{ top: '-6%', opacity: 1, rotate: 0 }}
          animate={{ top: '108%', opacity: [1, 1, 0.8], rotate: p.rot }}
          transition={{ duration: p.dur, delay: p.delay, ease: 'easeIn' }}
          style={{ position: 'absolute', left: `${p.left}%`, width: p.w, height: p.w * 1.6, background: p.color, borderRadius: 2 }}
        />
      ))}
    </div>
  );
}

// ─── المكوّن الرئيسي ────────────────────────────────────────
export function SalesManagerGame({ isAdmin = false }: { isAdmin?: boolean }) {
  const [phase, setPhaseState] = useState<Phase>('menu');
  const phaseRef = useRef<Phase>('menu');
  const setPhase = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  }, []);

  const [, rerender] = useReducer((x: number) => x + 1, 0);
  const [levelIdx, setLevelIdxState] = useState(0);
  const levelRef = useRef<LevelDef>(LEVELS[0]);
  const g = useRef<G>(newGame(LEVELS[0]));
  const runScoreRef = useRef(0);
  const clearedInRunRef = useRef(0);
  const { beep, jingle, muted, toggle: toggleMute } = useBeep();
  const touchX = useRef<number | null>(null);

  const [result, setResult] = useState<LevelResult | null>(null);
  const [board, setBoard] = useState<GameLeaderboard>({ rows: [], myBest: 0, myMaxLevel: 0, myStars: [], full: false });
  const [saveInfo, setSaveInfo] = useState<{ isNewBest: boolean; total: number } | null>(null);
  const [endTip, setEndTip] = useState(END_TIPS[0]);

  // ── ملء الشاشة ──
  const rootRef = useRef<HTMLDivElement>(null);
  const [nativeFs, setNativeFs] = useState(false);
  const [fallbackFs, setFallbackFs] = useState(false);
  const fs = nativeFs || fallbackFs;
  const [k, setK] = useState(1);

  // ── القائمة الجانبية: كاملة / مصغّرة (مشتركة مع كل الشاشات) / مخفية (في اللعبة بس) ──
  const { mode: sideMode, setMode: setSideMode } = useSideMode();
  const [hideSide, setHideSide] = useState(false);
  const sideRef = useRef({ hide: false, mode: 'full' as 'full' | 'mini' });
  sideRef.current = { hide: hideSide, mode: sideMode };
  const side: 'full' | 'mini' | 'hidden' = hideSide ? 'hidden' : sideMode;
  useEffect(() => {
    try {
      if (localStorage.getItem('sm-hide') === '1') setHideSide(true);
    } catch {
      /* تجاهل */
    }
  }, []);
  useEffect(() => {
    const root = document.documentElement;
    if (hideSide) root.setAttribute('data-game-side', 'hidden');
    else root.removeAttribute('data-game-side');
    try {
      localStorage.setItem('sm-hide', hideSide ? '1' : '0');
    } catch {
      /* تجاهل */
    }
  }, [hideSide]);
  useEffect(() => () => document.documentElement.removeAttribute('data-game-side'), []);
  const cycleSide = useCallback(() => {
    const { hide, mode } = sideRef.current;
    if (hide) {
      setHideSide(false);
      setSideMode('full');
    } else if (mode === 'full') setSideMode('mini');
    else setHideSide(true);
  }, [setSideMode]);
  const sideTitle = side === 'full' ? 'تصغير القائمة الجانبية (B)' : side === 'mini' ? 'إخفاء القائمة الجانبية (B)' : 'إظهار القائمة الجانبية (B)';

  const setLevel = (idx: number) => {
    levelRef.current = LEVELS[idx];
    setLevelIdxState(idx);
  };

  const refreshBoard = useCallback(async () => {
    const res = await getGameLeaderboard(GAME_ID);
    setBoard((prev) => ({
      ...res,
      myBest: Math.max(prev.myBest, res.myBest),
      myMaxLevel: Math.max(prev.myMaxLevel, res.myMaxLevel),
    }));
  }, []);

  useEffect(() => {
    refreshBoard();
  }, [refreshBoard]);

  // ── مقياس الواجهة حسب حجم الحاوية (يخلّي كل حاجة تكبر في ملء الشاشة) ──
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width < 10 || height < 10) return;
      setK(clamp(Math.min(width / 880, height / 640), 0.68, 2.4));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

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

  // بديل CSS لملء الشاشة: نمنع تمرير الصفحة ونقفل بـ Esc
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

  // ── أدوات المحرك ──
  const popup = (slot: number, text: string, tone: Popup['tone']) => {
    const s = g.current;
    s.popups.push({ id: s.nextId++, slot, text, tone, until: s.t + 900 });
    if (tone === 'bad' && typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(60);
  };
  const setMood = (mood: AbuMood, ms: number) => {
    const s = g.current;
    s.mood = mood;
    s.moodUntil = s.t + ms;
  };
  const say = (text: string, ok: boolean, ms = 3500) => {
    const s = g.current;
    s.tip = { text, ok, until: s.t + ms };
  };
  const shout = (text: string, tone: BigText['tone'], sub?: string, ms = 1100) => {
    const s = g.current;
    s.big = { id: s.nextId++, text, sub, tone, until: s.t + ms };
  };
  const shake = (ms = 380) => {
    const s = g.current;
    s.shakeUntil = s.t + ms;
  };
  const burst = (slot: number, n = 4) => {
    const s = g.current;
    for (let i = 0; i < n; i++) s.fx.push({ id: s.nextId++, slot, dx: (Math.random() - 0.5) * 110, until: s.t + 900 });
  };
  const grabCoin = () => {
    const s = g.current;
    if (!s.coin || phaseRef.current !== 'playing') return;
    const bonus = 50 * (boostOn() ? 2 : 1);
    s.score += bonus;
    s.coin = null;
    popup(levelRef.current.mode === 'factory' ? 0 : s.abuSlot, `🪙 +${bonus}`, 'gold');
    jingle([988, 1319]);
    rerender();
  };
  const active = () => g.current.customers.filter((c) => c.state === 'waiting');
  const boostOn = () => g.current.t < g.current.boostUntil;
  const takeDouble = () => {
    const s = g.current;
    if (!s.doubleNext) return 1;
    s.doubleNext = false;
    return 2;
  };
  const grantPower = () => {
    const s = g.current;
    const k = rand<PowerId>(['freeze', 'hint', 'double']);
    if (s.powers[k] >= 3) return;
    s.powers[k] += 1;
    const info = POWERS.find((p) => p.id === k);
    say(`قدرة جديدة: ${info?.icon} ${info?.label} (${info?.key})`, true, 2600);
    beep(990, 0.12, 'triangle', 0.05);
  };
  const activatePower = (k: PowerId) => {
    const s = g.current;
    if (phaseRef.current !== 'playing' || s.winAt || s.powers[k] <= 0) return;
    s.powers[k] -= 1;
    const slot = levelRef.current.mode === 'factory' ? 0 : s.abuSlot;
    if (k === 'freeze') {
      s.freezeUntil = s.t + 6000;
      popup(slot, '❄️ الصبر متجمّد 6ث', 'gold');
    } else if (k === 'hint') {
      s.hintUntil = s.t + 5000;
      popup(slot, '💡 الإجابة متظلّلة', 'gold');
    } else {
      s.doubleNext = true;
      popup(slot, '✨ الضربة الجاية ×2', 'gold');
    }
    beep(720, 0.12, 'triangle', 0.05);
    rerender();
  };
  /** تبديل الزبون المختار (الأسهم / A-D / السحب) */
  const cycleSelect = (dir: 1 | -1) => {
    const s = g.current;
    const list = active().sort((a, b) => a.slot - b.slot);
    if (!list.length) return;
    const i = list.findIndex((c) => c.id === s.selected);
    const next = list[(i + dir + list.length) % list.length];
    select(next.id);
    rerender();
  };
  /** مسافة/Enter: قدّم القطعة الجاية المطلوبة للزبون المختار */
  const smartServe = () => {
    const s = g.current;
    const c = s.customers.find((x) => x.id === s.selected && x.state === 'waiting');
    if (!c || c.objections.length) return;
    const need = c.wants.find((w) => !c.got.includes(w));
    if (need) serve(need);
  };

  const select = (id: number | null) => {
    const s = g.current;
    if (id === null) {
      s.selected = null;
      return;
    }
    const c = s.customers.find((x) => x.id === id && x.state === 'waiting');
    if (!c) return;
    if (c.slot !== s.abuSlot) s.walkUntil = s.t + 450;
    s.selected = c.id;
    s.abuSlot = c.slot;
  };

  const selectNeediest = () => {
    const list = active();
    if (list.length === 0) {
      g.current.selected = null;
      return;
    }
    list.sort((a, b) => a.patience / a.maxPatience - b.patience / b.maxPatience);
    select(list[0].id);
  };

  const spawn = (progress: number) => {
    const s = g.current;
    const L = levelRef.current;
    const taken = new Set(s.customers.map((c) => c.slot));
    const free = Array.from({ length: L.slots }, (_, i) => i).filter((i) => !taken.has(i));
    if (free.length === 0) return;

    const hasVip = s.customers.some((c) => c.vip && c.state === 'waiting');
    const vip = !hasVip && Math.random() < L.vipChance;
    const rush = !vip && Math.random() < L.rushChance;
    const secret = !vip && !rush && Math.random() < (L.secretChance ?? 0);

    let count = 1;
    if (vip) count = Math.random() < 0.4 ? 3 : 2;
    else if (!rush && Math.random() < L.bundleChance) count = 2;
    count = Math.min(count, L.items.length);
    // الأصناف اللي عليها طلب عالي (🔥) بتتطلب أكتر
    const hotPool = L.hot ?? [];
    const weighted = hotPool.length ? shuffle([...L.items, ...hotPool, ...hotPool]) : shuffle(L.items);
    const wants: ItemId[] = Array.from(new Set(weighted)).slice(0, count);
    const surge = surgeAt(L, progress);

    // اعتراض (أو اتنين ورا بعض في المراحل المتقدمة) — الزبون المستعجل ما عندوش وقت للاعتراض
    const objections: ObjState[] = [];
    if (!rush && Math.random() < L.objectionChance + (vip ? 0.12 : 0) + (surge?.objectionBoost ?? 0)) {
      const inUse = new Set(s.customers.flatMap((c) => c.objections.map((o) => o.tag)));
      const tags = L.objTags;
      const base: ObjectionDef[] = tags ? ALL_OBJECTIONS.filter((o) => tags.includes(o.tag)) : OBJECTIONS;
      let pool = shuffle(base.filter((o) => !inUse.has(o.tag)));
      if (!pool.length && tags) pool = shuffle(base); // مراحل المواسم: لو الاعتراضات خلصت نكرّر
      if (pool.length) {
        objections.push({ ...pool[0], shuffled: shuffle(pool[0].options) });
        if (pool.length > 1 && Math.random() < L.doubleObjection) {
          objections.push({ ...pool[1], shuffled: shuffle(pool[1].options) });
        }
      }
    }

    let maxPatience = lerp(L.patience[0], L.patience[1], progress) + (count - 1) * 4_000 + objections.length * 6_000;
    if (vip) maxPatience *= 1.2;
    if (rush) maxPatience *= 0.7;
    if (secret) maxPatience *= 1.1;
    if (surge?.patienceMult) maxPatience *= surge.patienceMult;

    const style: Look['style'] = rand(['short', 'curly', 'hijab']);
    const c: Customer = {
      id: s.nextId++,
      slot: rand(free),
      look: {
        skin: rand(SKINS),
        hair: rand(HAIRS),
        shirt: rand(SHIRTS),
        style,
        scarf: rand(SCARVES),
        glasses: Math.random() < 0.2,
        beard: style !== 'hijab' && Math.random() < 0.3,
        vip,
      },
      wants,
      got: [],
      objections,
      patience: maxPatience,
      maxPatience,
      state: 'waiting',
      leaveAt: 0,
      hitUntil: 0,
      vip,
      rush,
      secret,
      clean: true,
    };
    s.customers.push(c);
    beep(vip ? 880 : 660, 0.07, 'triangle', 0.035);
    if (s.selected === null) select(c.id);
  };

  const loseLife = (slot: number) => {
    const s = g.current;
    s.lives -= 1;
    s.lost += 1;
    if (s.combo >= 5) shout('الكومبو اتكسر 💔', 'red', undefined, 900);
    s.combo = 0;
    shake(450);
    popup(slot, '−❤', 'bad');
    setMood('sad', 900);
    beep(180, 0.25, 'sawtooth', 0.05);
  };

  const finishCustomer = (c: Customer, state: 'happy' | 'angry') => {
    const s = g.current;
    c.state = state;
    c.leaveAt = s.t + 800;
    if (s.selected === c.id) {
      s.selected = null;
      selectNeediest();
    }
  };

  const serve = (item: ItemId) => {
    const s = g.current;
    if (phaseRef.current !== 'playing' || s.winAt) return;
    const c = s.customers.find((x) => x.id === s.selected && x.state === 'waiting');
    if (!c) return;
    if (c.objections.length) {
      say('الزبون ده عنده اعتراض — رُد عليه الأول!', false, 2200);
      return;
    }
    const boost = boostOn() ? 2 : 1;
    const rushM = s.t < s.rushUntil ? 1.5 : 1;

    if (c.wants.includes(item) && !c.got.includes(item)) {
      c.got.push(item);
      s.combo += 1;
      s.bestCombo = Math.max(s.bestCombo, s.combo);
      if (s.combo % 5 === 0) grantPower();
      if (s.combo === 5 || s.combo === 10 || s.combo === 15 || (s.combo >= 20 && s.combo % 10 === 0)) {
        shout(`كومبو ×${s.combo} 🔥`, 'fire', s.combo >= 10 ? 'أبو سفيان في أحسن حالاته!' : 'كمّل ورا بعض!', 1200);
        shake(380);
        jingle(s.combo >= 10 ? [523, 659, 784, 1047, 1319] : [523, 659, 784, 1047]);
      }
      const mult = 1 + Math.min(s.combo, 10) * 0.1;
      const speed = Math.round((c.patience / c.maxPatience) * 10);
      const hotMult = levelRef.current.hot?.includes(item) ? 1.5 : 1;
      let gained = (Math.round(ITEM_BY_ID[item].points * mult * hotMult) + speed) * boost;
      s.handUntil = s.t + 500;
      beep(520 + s.combo * 30, 0.1, 'triangle', 0.05);

      if (c.got.length === c.wants.length) {
        if (c.wants.length > 1) {
          gained += 20 * boost;
          popup(c.slot, `باقة! +${20 * boost}`, 'gold');
        }
        if (c.vip) {
          gained += 40 * boost;
          popup(c.slot, `VIP 👑 +${40 * boost}`, 'gold');
        }
        if (c.rush) {
          gained += 25 * boost;
          popup(c.slot, `سريع ⚡ +${25 * boost}`, 'gold');
        }
        if (c.secret) {
          if (c.clean) {
            gained += 100 * boost;
            popup(c.slot, `مشتري سري 🕵️ +${100 * boost}`, 'gold');
          } else {
            popup(c.slot, 'المشتري السري لاحظ أخطاءك 🕵️', 'bad');
          }
        }
        s.sales += 1;
        setMood('happy', 1100);
        beep(880, 0.16, 'triangle', 0.05);
        burst(c.slot, c.vip ? 7 : 4);
        finishCustomer(c, 'happy');
      }
      gained = Math.round(gained * rushM) * takeDouble();
      s.score += gained;
      popup(c.slot, `+${gained}`, 'good');
      if (s.combo >= 3 && s.combo % 3 === 0) popup(c.slot, `كومبو ×${s.combo}`, 'gold');
    } else {
      c.patience = Math.max(0, c.patience - c.maxPatience * 0.2);
      c.hitUntil = s.t + 350;
      if (s.combo >= 5) shout('الكومبو اتكسر 💔', 'red', undefined, 900);
      s.combo = 0;
      shake(260);
      s.mistakes += 1;
      c.clean = false;
      popup(c.slot, 'مش ده!', 'bad');
      setMood('sad', 700);
      beep(200, 0.18, 'square', 0.04);
    }
    rerender();
  };

  const answer = (optIndex: number) => {
    const s = g.current;
    if (phaseRef.current !== 'playing') return;
    const c = s.customers.find((x) => x.id === s.selected && x.state === 'waiting');
    if (!c || c.objections.length === 0) return;
    const obj = c.objections[0];
    const opt = obj.shuffled[optIndex];
    if (!opt) return;
    const boost = boostOn() ? 2 : 1;
    if (opt.ok) {
      const dm = takeDouble();
      s.score += 30 * boost * dm;
      popup(c.slot, `رد ممتاز +${30 * boost * dm}`, 'gold');
      say(`صح! ${obj.why}`, true, 3200);
      c.objections.shift();
      setMood('happy', 900);
      beep(740, 0.14, 'triangle', 0.05);
    } else {
      c.patience = Math.max(0, c.patience - c.maxPatience * 0.3);
      c.hitUntil = s.t + 350;
      s.combo = 0;
      s.mistakes += 1;
      c.clean = false;
      popup(c.slot, 'رد غلط!', 'bad');
      say(`لأ… ${obj.why}`, false, 3600);
      setMood('sad', 800);
      beep(190, 0.2, 'square', 0.04);
    }
    rerender();
  };

  // ── مراحل المصنع ──
  const makeTask = (progress: number) => {
    const s = g.current;
    const L = levelRef.current;
    const F = L.factory;
    if (!F) return;
    const cycles: Record<string, FTask['kind'][]> = {
      mixed: ['receive', 'customize'],
      all: ['receive', 'customize', 'dispatch', 'stocktake'],
      master: ['receive', 'customize', 'dispatch', 'stocktake', 'quality', 'pricing'],
    };
    const cyc = cycles[F.kind];
    const kind: FTask['kind'] = cyc ? cyc[s.taskSeq % cyc.length] : (F.kind as FTask['kind']);
    s.taskSeq += 1;
    const base = lerp(F.patience[0], F.patience[1], progress);

    if (kind === 'receive') {
      const t = blankTask(s.nextId++, 'receive', base);
      const item = rand(L.items);
      const ordered = 3 + Math.floor(Math.random() * 4);
      let scenario: DeliveryKind = 'ok';
      if (Math.random() < F.badChance) scenario = rand<DeliveryKind>(['short', 'wrong', 'damaged']);
      t.item = item;
      t.ordered = ordered;
      t.qty = ordered;
      t.shown = item;
      t.scenario = scenario;
      if (scenario === 'short') t.qty = ordered - (1 + Math.floor(Math.random() * Math.min(2, ordered - 1)));
      if (scenario === 'wrong') t.shown = rand(L.items.filter((i) => i !== item));
      if (scenario === 'damaged') t.defects = Math.min(ordered, Math.ceil(ordered / 2) + (Math.random() < 0.5 ? 1 : 0));
      s.task = t;
    } else if (kind === 'dispatch') {
      const t = blankTask(s.nextId++, 'dispatch', base);
      t.item = rand(L.items);
      t.client = rand(DESTINATIONS);
      t.urgent = Math.random() < 0.4;
      t.qty = 2 + Math.floor(Math.random() * 11);
      t.steps = ['ship'];
      const right = t.urgent ? 'air' : t.qty >= 8 ? 'truck' : 'courier';
      t.why = t.urgent
        ? 'الشحنة عاجلة — الشحن الجوي هو الوحيد اللي يلحق الميعاد.'
        : t.qty >= 8
          ? 'كمية كبيرة وغير عاجلة — الشاحنة أوفر في التكلفة.'
          : 'كمية صغيرة وغير عاجلة — مندوب التوصيل كفاية وأرخص.';
      t.opts = [
        { id: 'air', label: 'شحن جوي سريع ✈️', ok: right === 'air' },
        { id: 'truck', label: 'شاحنة نقل 🚚', ok: right === 'truck' },
        { id: 'courier', label: 'مندوب توصيل 🛵', ok: right === 'courier' },
      ];
      s.task = t;
    } else if (kind === 'quality') {
      const t = blankTask(s.nextId++, 'quality', base);
      t.item = rand(L.items);
      t.qty = 6;
      t.ordered = Math.floor(Math.random() * 6);
      t.urgent = Math.random() < 0.5; // true = صنف مختلف، false = لون مختلف
      t.shown = rand(L.items.filter((i) => i !== t.item));
      t.client = rand(['#7c3aed', '#16a34a', '#f97316', '#0ea5e9', '#e11d48'].filter((c) => c !== ITEM_BY_ID[t.item].color));
      t.steps = ['inspect'];
      t.why = `القطعة رقم ${t.ordered + 1} ${t.urgent ? 'صنفها' : 'لونها'} مختلف عن باقي الدفعة — المعيبة بتتفرز قبل الشحن.`;
      t.opts = Array.from({ length: 6 }).map((_, i) => ({ id: String(i), label: `قطعة ${i + 1}`, ok: i === t.ordered }));
      s.task = t;
    } else if (kind === 'pricing') {
      const t = blankTask(s.nextId++, 'pricing', base);
      const margin = Math.random() < 0.5;
      const cost = rand([80, 120, 200, 240, 320, 400, 480]);
      const pct = rand([10, 20, 25, 30, 40, 50]);
      const part = (cost * pct) / 100;
      const right = margin ? cost + part : cost - part;
      t.item = rand(L.items);
      t.urgent = margin; // true = تسعير بهامش ربح، false = خصم
      t.ordered = cost;
      t.qty = pct;
      t.steps = ['price'];
      t.why = margin
        ? `السعر = التكلفة + ${pct}% منها = ${cost} + ${part} = ${right} ج.`
        : `الخصم ${pct}% = ${part} ج، فتدفع ${cost} − ${part} = ${right} ج.`;
      const wrong = [margin ? cost + pct : cost - pct, part, right + (pct >= 25 ? -20 : 30)].filter((v, i, a) => v > 0 && v !== right && a.indexOf(v) === i).slice(0, 2);
      while (wrong.length < 2) wrong.push(right + 10 * (wrong.length + 2));
      t.opts = shuffle([right, ...wrong]).map((v) => ({ id: String(v), label: `${v} ج`, ok: v === right }));
      s.task = t;
    } else if (kind === 'stocktake') {
      const t = blankTask(s.nextId++, 'stocktake', base);
      t.item = rand(L.items);
      t.ordered = 4 + Math.floor(Math.random() * 5);
      t.qty = t.ordered;
      let res: 'match' | 'lack' | 'extra' = 'match';
      if (Math.random() < F.badChance) res = rand<'match' | 'lack' | 'extra'>(['lack', 'extra']);
      if (res === 'lack') t.qty = t.ordered - (1 + Math.floor(Math.random() * 2));
      if (res === 'extra') t.qty = Math.min(10, t.ordered + 1 + Math.floor(Math.random() * 2));
      t.steps = ['count'];
      t.why =
        res === 'match'
          ? 'العد مطابق للنظام — سجّل الجرد وكمّل.'
          : res === 'lack'
            ? 'الرف فيه أقل من النظام — سجّل عجز وراجع السبب (سرقة أو خطأ تسجيل).'
            : 'الرف فيه أكتر من النظام — سجّل زيادة وراجع الاستلامات.';
      t.opts = [
        { id: 'match', label: 'مطابق — سجّل الجرد', ok: res === 'match' },
        { id: 'lack', label: 'عجز — سجّل النقص', ok: res === 'lack' },
        { id: 'extra', label: 'زيادة — سجّل الزيادة', ok: res === 'extra' },
      ];
      s.task = t;
    } else {
      const steps: CustomizeStep[] = F.steps === 4 ? ['item', 'color', 'print', 'size'] : ['item', 'color', 'print'];
      const t = blankTask(s.nextId++, 'customize', base + steps.length * 2_500);
      t.client = rand(FACTORY_CLIENTS);
      t.spec = { item: rand(L.items), color: rand(FACTORY_COLORS).id, print: rand(FACTORY_PRINTS).id, size: rand(FACTORY_SIZES) };
      t.steps = steps;
      t.opts = buildOpts('item', t.spec, L.items);
      s.task = t;
    }
    beep(600, 0.08, 'triangle', 0.035);
  };

  const factoryChoose = (idx: number) => {
    const s = g.current;
    if (phaseRef.current !== 'playing' || s.winAt) return;
    const t = s.task;
    if (!t || t.state !== 'working') return;
    const speed = Math.round((t.patience / t.maxPatience) * 10);

    const win = () => {
      s.combo += 1;
      s.bestCombo = Math.max(s.bestCombo, s.combo);
      if (s.combo % 5 === 0) grantPower();
      s.handUntil = s.t + 500;
      return 1 + Math.min(s.combo, 10) * 0.1;
    };
    const lose = (ratio: number, msg: string) => {
      t.patience = Math.max(0, t.patience - t.maxPatience * ratio);
      t.hitUntil = s.t + 350;
      s.combo = 0;
      s.mistakes += 1;
      popup(0, 'قرار غلط!', 'bad');
      say(msg, false, 3800);
      setMood('sad', 800);
      beep(190, 0.2, 'square', 0.04);
    };

    if (t.kind === 'receive') {
      const opt = DELIVERY_OPTIONS[idx];
      if (!opt) return;
      if (opt.correctFor.includes(t.scenario)) {
        const mult = win();
        const gained = (Math.round((80 + speed * 2) * mult) + (t.scenario !== 'ok' ? 25 : 0)) * takeDouble();
        s.score += gained;
        s.sales += 1;
        popup(0, `+${gained}`, 'good');
        if (t.scenario !== 'ok') popup(0, 'اكتشفت المشكلة! +25', 'gold');
        say(`صح! ${DELIVERY_WHY[t.scenario]}`, true, 3400);
        setMood('happy', 1000);
        beep(880, 0.16, 'triangle', 0.05);
        t.state = 'done';
        t.leaveAt = s.t + 900;
      } else {
        lose(0.3, `لأ… ${DELIVERY_WHY[t.scenario]}`);
      }
      rerender();
      return;
    }

    const step = t.steps[t.stepIdx];
    const opt = t.opts[idx];
    if (!opt) return;
    if (opt.ok) {
      const mult = win();
      t.chosen[step] = opt.id;
      let gained = Math.round(25 * mult);
      beep(620 + t.stepIdx * 60, 0.1, 'triangle', 0.05);
      if (t.stepIdx + 1 >= t.steps.length) {
        gained += 60 + speed * 2;
        s.sales += 1;
        t.state = 'done';
        t.leaveAt = s.t + 1100;
        say(t.kind === 'customize' ? `طلبية ${t.client} خلصت مطابقة للمواصفات 👏` : `صح! ${t.why}`, true, 3200);
        setMood('happy', 1100);
        beep(880, 0.16, 'triangle', 0.05);
      } else {
        t.stepIdx += 1;
        t.opts = buildOpts(t.steps[t.stepIdx], t.spec, levelRef.current.items);
      }
      gained *= takeDouble();
      s.score += gained;
      popup(0, `+${gained}`, 'good');
    } else {
      lose(0.2, `لأ… ${t.why || STEP_WHY[step]}`);
    }
    rerender();
  };

  // ── نهاية المرحلة ──
  const endLevel = (passed: boolean, reason: LevelResult['reason']) => {
    const s = g.current;
    const L = levelRef.current;
    const timeBonus = passed ? Math.floor(Math.max(0, s.timeLeft) / 1000) * 3 : 0;
    const levelScore = s.score + timeBonus;
    const stars = passed ? 1 + (s.lives >= 2 ? 1 : 0) + (s.score >= L.starScore ? 1 : 0) : 0;
    const res: LevelResult = {
      passed,
      reason,
      levelScore,
      timeBonus,
      stars,
      sales: s.sales,
      lost: s.lost,
      bestCombo: s.bestCombo,
      lives: s.lives,
      medals: passed
        ? [
            s.lost === 0 && s.lives >= START_LIVES ? '🛡️ بدون خسارة' : '',
            s.mistakes === 0 ? '🎯 بلا أخطاء' : '',
            s.bestCombo >= 10 ? `🔥 كومبو ×${s.bestCombo}` : '',
            s.timeLeft >= L.durationMs * 0.4 ? '⚡ سريع' : '',
            s.powers.freeze + s.powers.hint + s.powers.double === 0 && s.bestCombo >= 5 ? '✨ استغلال القدرات' : '',
          ].filter(Boolean)
        : [],
    };
    setResult(res);
    setSaveInfo(null);
    setEndTip(rand(END_TIPS));

    if (passed) {
      runScoreRef.current += levelScore;
      clearedInRunRef.current = Math.max(clearedInRunRef.current, L.id);
      setBoard((b) => {
        const st = [...b.myStars];
        while (st.length < L.id) st.push(0);
        st[L.id - 1] = Math.max(st[L.id - 1] ?? 0, stars);
        return { ...b, myMaxLevel: Math.max(b.myMaxLevel, L.id), myStars: st };
      });
      saveGameProgress(GAME_ID, L.id, stars);
      const last = L.id >= LEVEL_COUNT;
      jingle(last ? [523, 659, 784, 1047, 784, 1047] : [523, 659, 784, 1047]);
      setPhase(last ? 'campaignDone' : 'levelDone');
      // حفظ النتيجة الكلية (بدون زيادة عدّاد اللعب إلا عند انتهاء الجولة)
      submitGameScore(GAME_ID, runScoreRef.current, clearedInRunRef.current, last).then((r) => {
        if (r.success) {
          setBoard((b) => ({ ...b, myBest: r.best ?? b.myBest }));
          if (last) setSaveInfo({ isNewBest: !!r.isNewBest, total: runScoreRef.current });
          refreshBoard();
        }
      });
    } else {
      jingle([392, 330, 262]);
      setPhase('failed');
      const total = runScoreRef.current + levelScore;
      submitGameScore(GAME_ID, total, clearedInRunRef.current, true).then((r) => {
        if (r.success) {
          setBoard((b) => ({ ...b, myBest: r.best ?? b.myBest }));
          setSaveInfo({ isNewBest: !!r.isNewBest, total });
          refreshBoard();
        }
      });
    }
  };

  // ── خطوة المحرك ──
  const step = (dt: number) => {
    const s = g.current;
    const L = levelRef.current;
    s.t += dt;
    s.timeLeft -= dt;
    const progress = clamp(1 - s.timeLeft / L.durationMs, 0, 1);
    const isFactory = L.mode === 'factory';
    const sg = surgeAt(L, progress);

    // توتر آخر 10 ثواني: دقّات + لافتة
    const secLeft = Math.ceil(s.timeLeft / 1000);
    if (!s.winAt && secLeft <= 10 && secLeft > 0 && secLeft !== s.lastTickSec) {
      s.lastTickSec = secLeft;
      beep(secLeft <= 3 ? 880 : 660, 0.07, 'square', 0.04);
      if (secLeft === 10) shout('آخر 10 ثواني! ⏱️', 'red', 'كمّل الهدف قبل ما الوقت يخلص', 1300);
    }

    // أحداث مفاجئة (محلات بس): عملة ذهبية + هجوم الزباين
    if (!isFactory && !s.winAt && progress < 0.9) {
      if (!s.coin && s.t >= s.nextCoinAt) {
        s.coin = { id: s.nextId++, x: 12 + Math.random() * 76, y: 26 + Math.random() * 28, until: s.t + 3800 };
        s.nextCoinAt = s.t + 12_000 + Math.random() * 9_000;
        beep(1175, 0.08, 'triangle', 0.04);
      }
      if (s.coin && s.t > s.coin.until) s.coin = null;
      if (L.id >= 3 && progress > 0.1 && s.t >= s.nextRushAt && s.t >= s.rushUntil && progress < 0.8) {
        s.rushUntil = s.t + 7_000;
        s.nextRushAt = s.t + 7_000 + 22_000 + Math.random() * 12_000;
        shout('هجوم الزباين! 🚀', 'blue', 'زباين أكتر ونقاط ×1.5 لمدة 7 ثواني', 1500);
        shake(320);
        jingle([392, 523, 659]);
      }
    }

    // إعلان موجة السوق (زحمة موسم / قفزة دولار…)
    if (sg && !s.surgeAnnounced && !isFactory) {
      s.surgeAnnounced = true;
      say(sg.label, true, 3200);
      beep(784, 0.18, 'triangle', 0.05);
    }

    // ساعة الذهب
    if (L.happyHour && !s.winAt && s.t >= s.nextBoostAt && s.t >= s.boostUntil) {
      s.boostUntil = s.t + BOOST_MS;
      s.nextBoostAt = s.t + BOOST_MS + 13_000 + Math.random() * 8_000;
      say('ساعة الذهب! كل نقاطك ×2 لثواني ⚡', true, 2600);
      beep(988, 0.2, 'triangle', 0.05);
    }

    // مهام المصنع (استلام / تخصيص)
    if (isFactory && !s.winAt) {
      const tk = s.task;
      if (!tk) {
        s.nextTaskIn -= dt;
        if (s.nextTaskIn <= 0) makeTask(progress);
      } else if (tk.state === 'working') {
        if (s.t >= s.freezeUntil) tk.patience -= dt;
        if (tk.patience <= 0) {
          loseLife(0);
          say(tk.kind === 'receive' ? 'العربية مشيت قبل ما تخلّص الاستلام!' : 'العميل مستنّي وطلبيته اتأخرت!', false, 3000);
          s.task = null;
          s.nextTaskIn = 900;
        }
      } else if (s.t >= tk.leaveAt) {
        s.task = null;
        s.nextTaskIn = 450;
      }
    }

    // دخول الزباين
    if (!s.winAt && !isFactory) {
      s.spawnIn -= dt;
      const cap = progress < 0.2 ? Math.max(1, L.slots - 1) : L.slots;
      if (s.spawnIn <= 0 && active().length < cap) {
        spawn(progress);
        s.spawnIn = (lerp(L.spawnEvery[0], L.spawnEvery[1], progress) + Math.random() * 700) / ((sg?.spawnMult ?? 1) * (s.t < s.rushUntil ? 1.7 : 1));
      } else if (s.spawnIn <= 0) {
        s.spawnIn = 500;
      }
    }

    // صبر الزباين
    for (const c of s.customers) {
      if (c.state !== 'waiting') continue;
      if (s.t >= s.freezeUntil) c.patience -= dt;
      if (c.patience <= 0) {
        loseLife(c.slot);
        finishCustomer(c, 'angry');
      }
    }
    s.customers = s.customers.filter((c) => c.state === 'waiting' || s.t < c.leaveAt);
    s.popups = s.popups.filter((p) => s.t < p.until);
    s.fx = s.fx.filter((f) => s.t < f.until);
    if (s.big && s.t > s.big.until) s.big = null;
    if (s.tip && s.t > s.tip.until) s.tip = null;
    if (s.mood !== 'idle' && s.t > s.moodUntil) s.mood = 'idle';
    if (s.selected === null) selectNeediest();

    // نهاية المرحلة
    if (!s.winAt && s.sales >= L.targetSales) s.winAt = s.t + 900;
    if (s.winAt) {
      if (s.t >= s.winAt) endLevel(true, 'target');
      return;
    }
    if (s.lives <= 0) {
      s.lives = 0;
      endLevel(false, 'lives');
    } else if (s.timeLeft <= 0) {
      s.timeLeft = 0;
      endLevel(false, 'time');
    }
  };

  // ── حلقة اللعب ──
  useEffect(() => {
    if (phase !== 'playing') return;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const dt = Math.min(now - last, 250);
      last = now;
      step(dt);
      rerender();
    }, 100);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // إيقاف تلقائي لما التبويب يتخبّى
  useEffect(() => {
    const onVis = () => {
      if (document.hidden && phaseRef.current === 'playing') setPhase('paused');
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [setPhase]);

  // ── اختصارات الكيبورد ──
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const key = e.key.toLowerCase();
      if (key === 'f') {
        toggleFullscreen();
        return;
      }
      if (key === 'm') {
        toggleMute();
        return;
      }
      if (key === 'b') {
        cycleSide();
        return;
      }
      if (key === 'p') {
        if (phaseRef.current === 'playing') setPhase('paused');
        else if (phaseRef.current === 'paused') setPhase('playing');
        return;
      }
      if (e.key === 'Escape' || key === 'h') {
        if (phaseRef.current === 'playing') setPhase('paused');
        else if (phaseRef.current === 'paused' && e.key === 'Escape') setPhase('playing');
        return;
      }
      if (phaseRef.current !== 'playing') return;
      if (key === 'z' || key === 'x' || key === 'c') {
        activatePower(key === 'z' ? 'freeze' : key === 'x' ? 'hint' : 'double');
        return;
      }
      if (levelRef.current.mode !== 'factory') {
        if (e.key === 'ArrowLeft' || key === 'a') {
          e.preventDefault();
          cycleSelect(-1);
          return;
        }
        if (e.key === 'ArrowRight' || key === 'd' || e.key === 'Tab') {
          e.preventDefault();
          cycleSelect(1);
          return;
        }
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          smartServe();
          return;
        }
      }
      const n = e.key === '0' ? 10 : Number(e.key);
      if (!Number.isInteger(n) || n < 1) return;
      if (levelRef.current.mode === 'factory') {
        factoryChoose(n - 1);
        return;
      }
      const s = g.current;
      const sel = s.customers.find((x) => x.id === s.selected && x.state === 'waiting');
      if (sel && sel.objections.length) {
        if (n <= 3) answer(n - 1);
      } else if (n <= levelRef.current.items.length) {
        serve(levelRef.current.items[n - 1]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toggleFullscreen]);

  // ── التحكم في سير اللعبة ──
  // أي مدير يقدر يدخل أي مرحلة؛ الطالب بيفتح المراحل بالترتيب
  const canPickAny = isAdmin;
  const unlockedUpTo = canPickAny ? LEVEL_COUNT : Math.min(LEVEL_COUNT, board.myMaxLevel + 1);
  const continueFrom = Math.min(LEVEL_COUNT, board.myMaxLevel + 1);

  const openBriefing = (idx: number, resetRun: boolean) => {
    if (resetRun) {
      runScoreRef.current = 0;
      clearedInRunRef.current = 0;
    }
    setLevel(idx);
    g.current = newGame(LEVELS[idx]);
    setResult(null);
    setSaveInfo(null);
    setPhase('briefing');
  };

  const beginLevel = () => {
    g.current = newGame(levelRef.current);
    g.current.big = { id: g.current.nextId++, text: 'انطلق! 🚀', tone: 'gold', until: 1100 };
    setResult(null);
    setPhase('playing');
    beep(523, 0.1, 'triangle', 0.05);
    jingle([392, 523, 659]);
    rerender();
  };

  const backToMenu = () => {
    g.current = newGame(LEVELS[0]);
    setResult(null);
    setSaveInfo(null);
    setPhase('menu');
    refreshBoard();
  };

  // ── قيم العرض ──
  const s = g.current;
  const L = LEVELS[levelIdx];
  const theme = THEMES[L.theme];
  const slots = L.slots;
  const isFactory = L.mode === 'factory';
  const showField = phase !== 'menu' && phase !== 'briefing';
  const inAction = phase === 'playing' || phase === 'paused';
  const task = isFactory ? s.task : null;
  const selected = s.customers.find((c) => c.id === s.selected && c.state === 'waiting') ?? null;
  const curObjection = selected?.objections[0] ?? null;
  // تلميح 💡: رقم الإجابة/القطعة الصح (لو القدرة شغّالة)
  let hintIdx: number | null = null;
  if (phase === 'playing' && s.t < s.hintUntil) {
    if (isFactory) {
      if (task && task.state === 'working') {
        hintIdx = task.kind === 'receive' ? DELIVERY_OPTIONS.findIndex((o) => o.correctFor.includes(task.scenario)) : task.opts.findIndex((o) => o.ok);
      }
    } else if (selected) {
      if (curObjection) hintIdx = curObjection.shuffled.findIndex((o) => o.ok);
      else {
        const need = selected.wants.find((w) => !selected.got.includes(w));
        hintIdx = need ? L.items.indexOf(need) : null;
      }
    }
  }
  const hintCls = 'ring-4 ring-yellow-300 animate-pulse';
  const walking = phase === 'playing' && s.t < s.walkUntil;
  const handing = phase === 'playing' && s.t < s.handUntil;
  let abuMood: AbuMood = phase === 'playing' && s.t < s.moodUntil ? s.mood : 'idle';
  if (phase === 'levelDone' || phase === 'campaignDone') abuMood = 'happy';
  if (phase === 'failed') abuMood = 'sad';
  if (phase === 'playing' && abuMood === 'idle' && curObjection) abuMood = 'talk';
  const abuLeft = isFactory ? 11 : ((Math.min(s.abuSlot, slots - 1) + 0.5) / slots) * 100;
  const secondsLeft = Math.max(0, Math.ceil(s.timeLeft / 1000));
  const comboMult = (1 + Math.min(s.combo, 10) * 0.1).toFixed(1);
  const boosting = phase === 'playing' && s.t < s.boostUntil;
  const rushing = phase === 'playing' && s.t < s.rushUntil && !s.winAt;
  const rushSecs = Math.max(0, Math.ceil((s.rushUntil - s.t) / 1000));
  const danger = phase === 'playing' && !s.winAt && (secondsLeft <= 10 || s.lives <= 1);
  const shaking = phase === 'playing' && s.t < s.shakeUntil;
  const boostSecs = Math.max(0, Math.ceil((s.boostUntil - s.t) / 1000));
  const ip = (px: number) => Math.round(px * k); // مقاس الأيقونات بالبكسل
  const outfit: AbuOutfit = L.outfit ?? 'blazer';
  const progressNow = clamp(1 - s.timeLeft / L.durationMs, 0, 1);
  const surgeNow = phase === 'playing' && !isFactory ? surgeAt(L, progressNow) : null;
  const goalWord = !isFactory ? 'مبيعات' : L.factory?.kind === 'receive' ? 'شحنات' : L.factory?.kind === 'customize' ? 'طلبيات تصنيع' : L.factory?.kind === 'dispatch' ? 'شحنات موزّعة' : L.factory?.kind === 'stocktake' ? 'جردات' : L.factory?.kind === 'quality' ? 'فحوصات' : L.factory?.kind === 'pricing' ? 'تسعيرات' : 'مهام';
  const colorOf = (id: string) => FACTORY_COLORS.find((c) => c.id === id);
  const printOf = (id: string) => FACTORY_PRINTS.find((p) => p.id === id);
  const taskRatio = task ? task.patience / task.maxPatience : 0;

  const fallbackStyle: React.CSSProperties = fallbackFs
    ? { position: 'fixed', inset: 0, zIndex: 9999, height: '100dvh', width: '100vw', maxWidth: 'none', borderRadius: 0 }
    : {};

  return (
    <div className="space-y-4">
      {/* مشغّل القرآن: خارج نافذة اللعبة تمامًا (مستقل عن إيقاف اللعبة وكتم أصواتها) */}
      <QuranPlayer />
      {/* زر ملء الشاشة: خارج نافذة اللعبة، كبير وواضح */}
      <div className="flex justify-center">
        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label="ملء الشاشة"
          title="ملء الشاشة (F)"
          className="inline-flex items-center justify-center gap-3 rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 px-8 py-3.5 text-lg font-black text-white shadow-lg shadow-orange-500/40 transition hover:brightness-110 active:scale-95 md:text-xl"
        >
          <Maximize2 size={26} />
          ملء الشاشة
          <kbd className="hidden rounded-md bg-white/25 px-2 py-0.5 text-sm font-bold md:inline">F</kbd>
        </button>
      </div>
      <div
        ref={rootRef}
        dir="rtl"
        className={cn('sm-root', fs && 'is-fs', !fs && side === 'hidden' && 'is-wide', !fs && side === 'mini' && 'is-mid', shaking && 'shaking')}
        style={{ fontSize: `${16 * k}px`, ...fallbackStyle }}
      >
        <style>{`
          .sm-root { position: relative; display: flex; flex-direction: column; width: 100%; max-width: 1180px; margin: 0 auto; height: clamp(540px, 82vh, 860px); border-radius: 1.1em; overflow: hidden; background: #0d0c28; color: #fff; user-select: none; -webkit-user-select: none; box-shadow: 0 .6em 2.4em rgba(0,0,0,.35); border: 1px solid rgba(255,255,255,.1); }
          .sm-root.is-fs { max-width: none; height: 100vh; height: 100dvh; border-radius: 0; border: 0; }
          .sm-root.is-mid { max-width: 1320px; }
          .sm-root.is-wide { max-width: 1520px; height: clamp(560px, 90vh, 980px); }
          /* القائمة الجانبية (لوحة الطالب + لوحة المدير): مخفية أو مصغّرة بأيقونات فقط */
          html[data-game-side="hidden"] .dash-aside, html[data-game-side="hidden"] .admin-sidebar { display: none !important; }
          html[data-game-side="hidden"] .dash-grid { grid-template-columns: minmax(0, 1fr) !important; }
          .sm-stage { position: relative; flex: 1 1 0; min-height: 0; overflow: hidden; }
          .sm-dock { flex: 0 0 auto; min-height: 10.4em; max-height: 38%; overflow-y: auto; display: flex; flex-direction: column; gap: .5em; padding: .6em .7em .7em; background: linear-gradient(180deg, #14123a, #0d0c28); border-top: 2px solid rgba(255,255,255,.1); }
          .sm-hud { position: absolute; inset-inline: .5em; top: .5em; z-index: 30; display: flex; align-items: center; justify-content: space-between; gap: .6em; padding: .4em .75em; border-radius: 1em; background: rgba(0,0,0,.42); backdrop-filter: blur(4px); font-size: .88em; font-weight: 800; }
          .sm-chip { display: inline-flex; align-items: center; gap: .3em; white-space: nowrap; }
          .sm-iconbtn { display: grid; place-items: center; width: 2em; height: 2em; border-radius: 999px; background: rgba(255,255,255,.13); color: #fff; transition: background .15s, transform .1s; }
          .sm-iconbtn:hover { background: rgba(255,255,255,.26); }
          .sm-iconbtn:active { transform: scale(.92); }
          .sm-bar { height: .42em; border-radius: 999px; background: rgba(0,0,0,.35); overflow: hidden; }
          .sm-overlay { position: absolute; inset: 0; z-index: 50; display: flex; flex-direction: column; align-items: center; padding: 1em; background: rgba(16,14,46,.86); backdrop-filter: blur(3px); overflow-y: auto; text-align: center; }
          .sm-ov-in { margin: auto; display: flex; flex-direction: column; align-items: center; gap: .55em; width: 100%; max-width: 38em; }
          .sm-btn { display: inline-flex; align-items: center; justify-content: center; gap: .5em; border-radius: .9em; padding: .7em 1.6em; font-size: 1em; font-weight: 900; color: #fff; background: linear-gradient(135deg, #f97316, #ea580c); box-shadow: 0 .3em 1em rgba(249,115,22,.45); transition: transform .12s, filter .15s; }
          .sm-btn:hover { filter: brightness(1.08); }
          .sm-btn:active { transform: scale(.95); }
          .sm-btn.ghost { background: rgba(255,255,255,.12); box-shadow: none; font-weight: 800; }
          .sm-lvl { position: relative; display: flex; flex-direction: column; align-items: center; gap: .15em; padding: .55em .3em; border-radius: .8em; border: 2px solid rgba(255,255,255,.14); background: rgba(255,255,255,.07); color: #fff; font-weight: 800; transition: transform .12s, border-color .15s, background .15s; }
          .sm-lvl:not(:disabled):hover { transform: translateY(-.15em); border-color: #fb923c; background: rgba(251,146,60,.16); }
          .sm-lvl:disabled { opacity: .45; cursor: not-allowed; }
          .sm-item { position: relative; display: flex; flex-direction: column; align-items: center; gap: .1em; padding: .4em .2em; border-radius: .8em; border: 1px solid rgba(255,255,255,.14); background: rgba(255,255,255,.07); color: #fff; transition: transform .12s, background .15s, border-color .15s; }
          .sm-item:not(:disabled):hover { transform: translateY(-.15em); border-color: #fb923c; background: rgba(251,146,60,.16); }
          .sm-item:active { transform: scale(.94); }
          .sm-item:disabled { opacity: .5; }
          .sm-opt { text-align: start; padding: .55em .75em; border-radius: .8em; border: 1px solid rgba(255,255,255,.16); background: rgba(255,255,255,.08); color: #fff; font-weight: 700; font-size: .92em; line-height: 1.5; transition: background .15s, border-color .15s, transform .1s; }
          .sm-opt:hover { background: rgba(251,146,60,.2); border-color: #fb923c; }
          .sm-opt:active { transform: scale(.98); }
          .shaking .sm-stage { animation: sm-shake .38s ease-in-out; }
          .sm-danger { position: absolute; inset: 0; z-index: 35; pointer-events: none; box-shadow: inset 0 0 5em rgba(239,68,68,.6); animation: sm-danger 1s ease-in-out infinite; }
          .sm-danger.lite { box-shadow: inset 0 0 3em rgba(239,68,68,.32); }
          .sm-coin { position: absolute; z-index: 46; font-size: 2.3em; line-height: 1; cursor: pointer; filter: drop-shadow(0 0 .4em #fbbf24); animation: sm-coin 1s ease-in-out infinite; }
          .sm-fire { color: #fb923c; text-shadow: 0 0 .7em #f97316; animation: sm-firepulse .7s ease-in-out infinite; }
          .sm-hot { color: #fda4af; animation: sm-firepulse .5s ease-in-out infinite; }
          .sm-pulse { animation: sm-firepulse .8s ease-in-out infinite; }
          @keyframes sm-shake { 0%,100% { transform: translate(0,0) } 20% { transform: translate(-.35em,.15em) } 40% { transform: translate(.3em,-.2em) } 60% { transform: translate(-.25em,.1em) } 80% { transform: translate(.2em,-.1em) } }
          @keyframes sm-danger { 0%,100% { opacity: .45 } 50% { opacity: 1 } }
          @keyframes sm-coin { 0%,100% { transform: translate(-50%,-50%) scale(1) rotate(-10deg) } 50% { transform: translate(-50%,-64%) scale(1.2) rotate(10deg) } }
          @keyframes sm-firepulse { 0%,100% { transform: scale(1) } 50% { transform: scale(1.14) } }
          .sm-idle { animation: sm-idle 2.4s ease-in-out infinite; }
          .sm-boost { animation: sm-boost .8s ease-in-out infinite; }
          .sm-twinkle { animation: sm-twinkle 1.6s ease-in-out infinite; }
          @keyframes sm-idle { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-3px) } }
          @keyframes sm-boost { 0%,100% { transform: translateX(-50%) scale(1) } 50% { transform: translateX(-50%) scale(1.06) } }
          @keyframes sm-twinkle { 0%,100% { opacity: .55 } 50% { opacity: 1 } }
          @media (prefers-reduced-motion: reduce) { .sm-idle, .sm-boost, .sm-twinkle, .sm-danger, .sm-coin, .sm-fire, .sm-hot, .sm-pulse, .shaking .sm-stage { animation: none; } }
        `}</style>

        {/* ═════════ المسرح ═════════ */}
        <div
          dir="ltr"
          className="sm-stage"
          style={{ background: '#111' }}
        >
          <ShopBackdrop level={L.scene ?? L.id} hue={L.hue} />

          {/* شماعة الملابس + اللافتة */}
          <div className={cn('pointer-events-none absolute inset-x-0 top-[16.5%] flex items-start justify-around px-[6%] opacity-85', isFactory && 'hidden')}>
            {Array.from(new Set<ItemId>([...L.items, 'tshirt', 'hoodie', 'cap', 'jacket', 'pants', 'shoes', 'bag'])).slice(0, L.slots + 2).map((id, i) => (
              <div key={i} className="flex flex-col items-center">
                <span className="h-[.7em] w-px bg-white/40" />
                <ItemIcon id={id} size={ip(26)} />
              </div>
            ))}
          </div>
          <div className={cn('pointer-events-none absolute inset-x-[5%] top-[16.2%] h-[2px] rounded bg-white/35', isFactory && 'hidden')} />
          <div
            className="pointer-events-none absolute left-1/2 top-[.6%] -translate-x-1/2 whitespace-nowrap rounded-full border px-4 py-[1px] text-[.68em] font-black tracking-wide"
            style={{ color: theme.neon, borderColor: `${theme.neon}99`, background: `${theme.neon}1a`, textShadow: `0 0 .8em ${theme.neon}` }}
          >
            ABOSOFYAN STORE
          </div>
          {/* ── HUD ── */}
          {phase !== 'menu' && (
            <div dir="rtl" className="sm-hud">
              <div className="flex items-center gap-[.9em]">
                <span className="sm-chip rounded-full bg-orange-500/90 px-[.6em] py-[.05em] text-[.95em]" title="المرحلة">
                  المرحلة {L.id}
                </span>
                {L.season && (
                  <span className="sm-chip hidden rounded-full bg-white/15 px-[.6em] py-[.05em] text-[.85em] md:inline-flex" title="موسم / سوق">
                    {L.season}
                  </span>
                )}
                <span className="sm-chip" title="الوقت المتبقي">
                  <Timer size={ip(15)} className="text-sky-300" />
                  <span className={cn('tabular-nums', phase === 'playing' && secondsLeft <= 10 && 'sm-hot')}>{phase === 'briefing' ? Math.round(L.durationMs / 1000) : secondsLeft}</span>
                </span>
                <span className="sm-chip" title="الأرواح">
                  {Array.from({ length: START_LIVES }).map((_, i) => (
                    <Heart
                      key={i}
                      size={ip(15)}
                      className={i < (phase === 'briefing' ? START_LIVES : s.lives) ? 'fill-rose-500 text-rose-500' : 'text-white/30'}
                    />
                  ))}
                </span>
              </div>

              {/* هدف المرحلة */}
              <div className="hidden min-w-[9em] flex-1 items-center gap-[.5em] sm:flex" title={`${goalWord} مطلوبة`}>
                <Target size={ip(14)} className="shrink-0 text-emerald-300" />
                <div className="sm-bar flex-1">
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-emerald-300 to-sky-300"
                    style={{ width: `${clamp(((phase === 'briefing' ? 0 : s.sales) / L.targetSales) * 100, 0, 100)}%`, transition: 'width .2s' }}
                  />
                </div>
                <span className="tabular-nums text-[.95em]">
                  {phase === 'briefing' ? 0 : s.sales}/{L.targetSales}
                </span>
              </div>

              <div className="flex items-center gap-[.8em]">
                <span
                  className={cn('sm-chip transition-opacity', s.combo >= 2 ? 'opacity-100' : 'opacity-40', s.combo >= 5 && 'sm-fire')}
                  title="كومبو: كل قطعة صح ورا بعض بترفع مضاعف النقاط"
                >
                  <Flame size={ip(15)} className="text-orange-400" />×{comboMult}
                </span>
                <span className="sm-chip" title="نقاط المرحلة">
                  <Trophy size={ip(15)} className="text-amber-300" />
                  <span className="tabular-nums">{phase === 'briefing' ? 0 : s.score}</span>
                </span>
                {inAction && (
                  <button
                    type="button"
                    onClick={() => setPhase(phase === 'playing' ? 'paused' : 'playing')}
                    aria-label={phase === 'playing' ? 'إيقاف مؤقت' : 'متابعة'}
                    title="إيقاف مؤقت (P)"
                    className="sm-iconbtn"
                  >
                    {phase === 'playing' ? <Pause size={ip(13)} /> : <Play size={ip(13)} />}
                  </button>
                )}
                <button type="button" onClick={toggleMute} aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'} title="الصوت (M)" className="sm-iconbtn">
                  {muted ? <VolumeX size={ip(13)} /> : <Volume2 size={ip(13)} />}
                </button>
                {!fs && (
                  <button type="button" onClick={cycleSide} aria-label={sideTitle} title={sideTitle} className="sm-iconbtn">
                    {side === 'hidden' ? <PanelRightOpen size={ip(13)} /> : <PanelRightClose size={ip(13)} />}
                  </button>
                )}
                {fs && (
                  <button type="button" onClick={toggleFullscreen} aria-label="خروج من ملء الشاشة" title="خروج من ملء الشاشة (F)" className="sm-iconbtn">
                    <Minimize2 size={ip(13)} />
                  </button>
                )}
              </div>
            </div>
          )}
          {phase !== 'menu' && (
            <div className="absolute inset-x-[.5em] top-[3.6em] z-30 sm:hidden">
              <div className="sm-bar">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-emerald-300 to-sky-300"
                  style={{ width: `${clamp(((phase === 'briefing' ? 0 : s.sales) / L.targetSales) * 100, 0, 100)}%`, transition: 'width .2s' }}
                />
              </div>
            </div>
          )}
          {/* شريط الوقت */}
          {phase !== 'menu' && (
            <div className="absolute inset-x-[.5em] top-[3.35em] z-30 hidden sm:block">
              <div className="sm-bar" style={{ height: '.3em' }}>
                <div
                  className="h-full rounded-full bg-gradient-to-l from-sky-300 to-orange-400"
                  style={{ width: `${phase === 'briefing' ? 100 : (s.timeLeft / L.durationMs) * 100}%`, transition: 'width .1s linear' }}
                />
              </div>
            </div>
          )}

          {/* توتر / عملة / هجوم / لافتة كبيرة */}
          {danger && <div className={cn('sm-danger', secondsLeft > 10 && 'lite')} aria-hidden="true" />}
          {rushing && (
            <div dir="rtl" className="sm-pulse absolute left-[.6em] top-[4.6em] z-40 inline-flex items-center gap-[.35em] whitespace-nowrap rounded-full bg-gradient-to-r from-rose-400 to-fuchsia-400 px-[.9em] py-[.12em] text-[.8em] font-black text-white shadow-lg">
              🚀 هجوم الزباين — نقاط ×1.5 ({rushSecs}ث)
            </div>
          )}
          {s.coin && phase === 'playing' && (
            <button key={s.coin.id} type="button" onClick={grabCoin} aria-label="عملة ذهبية — اضغط عليها" className="sm-coin" style={{ left: `${s.coin.x}%`, top: `${s.coin.y}%` }}>
              🪙
            </button>
          )}
          <div className="pointer-events-none absolute inset-x-0 top-[30%] z-[45] flex justify-center" dir="rtl">
            <AnimatePresence>
              {s.big && phase === 'playing' && (
                <motion.div
                  key={s.big.id}
                  initial={{ scale: 0.3, opacity: 0, rotate: -4 }}
                  animate={{ scale: 1, opacity: 1, rotate: 0 }}
                  exit={{ scale: 1.35, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 17 }}
                  className="text-center"
                >
                  <div
                    className={cn(
                      'rounded-[.5em] px-[.7em] py-[.05em] text-[2.1em] font-black leading-tight text-white shadow-2xl',
                      s.big.tone === 'fire' && 'bg-gradient-to-r from-orange-500 to-red-500',
                      s.big.tone === 'gold' && 'bg-gradient-to-r from-amber-400 to-orange-500',
                      s.big.tone === 'red' && 'bg-gradient-to-r from-rose-600 to-red-700',
                      s.big.tone === 'blue' && 'bg-gradient-to-r from-sky-500 to-violet-600'
                    )}
                    style={{ textShadow: '0 .05em .15em rgba(0,0,0,.45)' }}
                  >
                    {s.big.text}
                  </div>
                  {s.big.sub && <div className="mt-[.25em] text-[.85em] font-extrabold text-white" style={{ textShadow: '0 1px 6px rgba(0,0,0,.8)' }}>{s.big.sub}</div>}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* ساعة الذهب */}
          {boosting && (
            <div
              dir="rtl"
              className="sm-boost absolute left-1/2 top-[4.6em] z-40 inline-flex items-center gap-[.4em] whitespace-nowrap rounded-full bg-gradient-to-r from-amber-300 to-orange-400 px-[1em] py-[.15em] text-[.85em] font-black text-amber-950 shadow-lg"
            >
              <Zap size={ip(14)} className="fill-amber-900" />
              ساعة الذهب — نقاط ×2 ({boostSecs}ث)
            </div>
          )}
          {surgeNow && (
            <div
              dir="rtl"
              className="sm-boost absolute left-1/2 z-40 inline-flex items-center gap-[.4em] whitespace-nowrap rounded-full bg-gradient-to-r from-sky-300 to-violet-300 px-[1em] py-[.15em] text-[.82em] font-black text-slate-900 shadow-lg"
              style={{ top: boosting ? '7.2em' : '4.6em' }}
            >
              {surgeNow.label}
            </div>
          )}

          {/* ── مهمة المصنع (استلام / تخصيص) ── */}
          {showField && isFactory && (
            <div dir="rtl" className="absolute bottom-[44%] left-[22%] right-[3%] top-[19%] z-10 flex items-center justify-center">
              <AnimatePresence>
                {task && (
                  <motion.div
                    key={task.id}
                    initial={{ y: -30, opacity: 0 }}
                    animate={{ y: 0, opacity: 1, x: s.t < task.hitUntil ? [0, -6, 6, -4, 0] : 0 }}
                    exit={{ y: -20, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="flex flex-col items-center gap-[.4em]"
                  >
                    {task.kind === 'receive' ? (
                      <div className="flex items-stretch justify-center gap-[.8em]">
                        <div className="flex min-w-[8em] flex-col items-center justify-center rounded-[.8em] border-2 border-amber-300 bg-amber-50 px-[.7em] py-[.4em] text-slate-800 shadow-md">
                          <span className="text-[.62em] font-black text-slate-500">📋 أمر الشراء</span>
                          <span className="flex items-center gap-[.3em] text-[.85em] font-black">
                            <ItemIcon id={task.item} size={ip(30)} /> {task.ordered} × {ITEM_BY_ID[task.item].name}
                          </span>
                        </div>
                        <div className="relative flex min-w-[10em] flex-col items-center justify-center rounded-[.8em] border-2 border-[#7a4a1d] bg-[#c8914f] px-[.7em] py-[.4em] shadow-md">
                          <span className="text-[.62em] font-black text-amber-950">📦 الشحنة اللي وصلت</span>
                          <span className="flex flex-wrap items-center justify-center gap-[.15em]">
                            {Array.from({ length: task.qty }).map((_, i) => {
                              const bad = i < task.defects;
                              return (
                                <span key={i} className="relative">
                                  <ItemIcon id={task.shown} size={ip(28)} className={bad ? 'opacity-60 grayscale' : ''} />
                                  {bad && <span className="absolute inset-0 grid place-items-center text-[1.1em] font-black text-rose-600">✖</span>}
                                </span>
                              );
                            })}
                          </span>
                          {task.state === 'done' && (
                            <span className="absolute -left-[.5em] -top-[.5em] grid h-[1.8em] w-[1.8em] place-items-center rounded-full bg-emerald-400 font-black text-emerald-950">✓</span>
                          )}
                        </div>
                      </div>
                    ) : task.kind === 'quality' ? (
                      <div className="rounded-[.8em] border-2 border-white/25 bg-black/35 px-[.8em] py-[.4em] shadow-md">
                        <div className="mb-[.2em] text-center text-[.62em] font-black text-white/70">🔬 دفعة للفحص — لاقي القطعة المعيبة</div>
                        <div className="grid grid-cols-6 gap-[.3em]">
                          {Array.from({ length: 6 }).map((_, i) => {
                            const bad = i === task.ordered;
                            return (
                              <span key={i} className="relative grid place-items-center rounded-[.4em] bg-white/10 p-[.15em]">
                                <ItemIcon id={bad && task.urgent ? task.shown : task.item} size={ip(26)} color={bad && !task.urgent ? task.client : undefined} />
                                <b className="absolute -top-[.3em] right-0 text-[.6em] text-amber-300">{i + 1}</b>
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    ) : task.kind === 'pricing' ? (
                      <div className="flex items-stretch justify-center gap-[.8em]">
                        <div className="min-w-[10em] rounded-[.8em] border-2 border-emerald-300 bg-emerald-50 px-[.9em] py-[.4em] text-slate-800 shadow-md">
                          <div className="text-[.62em] font-black text-slate-500">🧮 {task.urgent ? 'تسعير للبيع' : 'حساب خصم'}</div>
                          <div className="flex items-center gap-[.3em] text-[.8em] font-black">
                            <ItemIcon id={task.item} size={ip(28)} />
                            {task.urgent ? `التكلفة ${task.ordered} ج` : `السعر ${task.ordered} ج`}
                          </div>
                          <div className="text-[.78em] font-black text-emerald-700">{task.urgent ? `هامش ربح ${task.qty}%` : `خصم ${task.qty}%`}</div>
                          <div className="text-[.62em] font-bold text-slate-500">{task.urgent ? 'سعر البيع النهائي؟' : 'هتدفع كام؟'}</div>
                        </div>
                      </div>
                    ) : task.kind === 'dispatch' ? (
                      <div className="flex items-stretch justify-center gap-[.8em]">
                        <div className="min-w-[10em] rounded-[.8em] border-2 border-amber-300 bg-amber-50 px-[.8em] py-[.4em] text-slate-800 shadow-md">
                          <div className="text-[.62em] font-black text-slate-500">📦 طلب شحن إلى {task.client}</div>
                          <div className="flex items-center gap-[.3em] text-[.85em] font-black">
                            <ItemIcon id={task.item} size={ip(30)} /> {task.qty} قطعة
                          </div>
                          <div className={cn('text-[.72em] font-black', task.urgent ? 'text-rose-600' : 'text-slate-600')}>{task.urgent ? '⚡ عاجل' : 'غير عاجل'}</div>
                        </div>
                        <div className="rounded-[.8em] border-2 border-white/25 bg-black/35 px-[.8em] py-[.4em] text-[.68em] font-bold leading-[1.7] text-white/90 shadow-md">
                          <div className="text-[.9em] font-black text-white/70">📜 قواعد الشحن</div>
                          <div>⚡ عاجل ← ✈️ جوي</div>
                          <div>8 قطع فأكتر ← 🚚 شاحنة</div>
                          <div>غير كده ← 🛵 مندوب</div>
                        </div>
                      </div>
                    ) : task.kind === 'stocktake' ? (
                      <div className="flex items-stretch justify-center gap-[.8em]">
                        <div className="flex min-w-[8em] flex-col items-center justify-center rounded-[.8em] border-2 border-sky-300 bg-sky-50 px-[.7em] py-[.4em] text-slate-800 shadow-md">
                          <span className="text-[.62em] font-black text-slate-500">💻 رقم النظام</span>
                          <span className="flex items-center gap-[.3em] text-[.85em] font-black">
                            <ItemIcon id={task.item} size={ip(28)} /> {task.ordered}
                          </span>
                        </div>
                        <div className="relative flex min-w-[10em] flex-col items-center justify-center rounded-[.8em] border-2 border-slate-500 bg-slate-700 px-[.7em] py-[.4em] shadow-md">
                          <span className="text-[.62em] font-black text-white/70">🗂️ اللي على الرف</span>
                          <span className="flex flex-wrap items-center justify-center gap-[.15em]">
                            {Array.from({ length: task.qty }).map((_, i) => (
                              <ItemIcon key={i} id={task.item} size={ip(24)} />
                            ))}
                          </span>
                          {task.state === 'done' && (
                            <span className="absolute -left-[.5em] -top-[.5em] grid h-[1.8em] w-[1.8em] place-items-center rounded-full bg-emerald-400 font-black text-emerald-950">✓</span>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-stretch justify-center gap-[.8em]">
                        <div className="min-w-[11em] rounded-[.8em] border-2 border-sky-300 bg-sky-50 px-[.8em] py-[.4em] text-slate-800 shadow-md">
                          <div className="text-[.62em] font-black text-slate-500">📝 طلبية: {task.client}</div>
                          <ul className="space-y-[.1em] text-[.72em] font-bold leading-[1.5]">
                            <li>الصنف: <b>{ITEM_BY_ID[task.spec.item].name}</b></li>
                            <li className="flex items-center gap-[.3em]">
                              اللون:
                              <span className="inline-block h-[.9em] w-[.9em] rounded-full border border-slate-400" style={{ background: colorOf(task.spec.color)?.hex }} />
                              <b>{colorOf(task.spec.color)?.name}</b>
                            </li>
                            <li>الطباعة: <b>{printOf(task.spec.print)?.icon} {printOf(task.spec.print)?.name}</b></li>
                            {task.steps.includes('size') && <li>المقاس: <b>{task.spec.size}</b></li>}
                          </ul>
                        </div>
                        <div className="relative flex min-w-[8em] flex-col items-center justify-center rounded-[.8em] border-2 border-white/25 bg-black/35 px-[.7em] py-[.4em] shadow-md">
                          <span className="text-[.62em] font-black text-white/70">🧵 المنتج في التصنيع</span>
                          <span className="relative inline-grid place-items-center">
                            {task.chosen.item ? (
                              <ItemIcon id={task.chosen.item as ItemId} size={ip(46)} color={task.chosen.color ? colorOf(task.chosen.color)?.hex : '#94a3b8'} />
                            ) : (
                              <span className="grid h-[2.6em] w-[2.6em] place-items-center rounded-[.6em] border-2 border-dashed border-white/40 text-[1.2em]">❓</span>
                            )}
                            {task.chosen.print && task.chosen.print !== 'none' && (
                              <span className="absolute text-[.9em]">{printOf(task.chosen.print)?.icon}</span>
                            )}
                          </span>
                          {task.chosen.size && <span className="text-[.65em] font-black text-white/85">مقاس {task.chosen.size}</span>}
                          {task.state === 'done' && (
                            <span className="absolute -left-[.5em] -top-[.5em] grid h-[1.8em] w-[1.8em] place-items-center rounded-full bg-emerald-400 font-black text-emerald-950">✓</span>
                          )}
                        </div>
                      </div>
                    )}
                    <div className="sm-bar w-[70%]" style={{ height: '.38em' }}>
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.max(0, taskRatio * 100)}%`,
                          background: taskRatio > 0.55 ? '#34d399' : taskRatio > 0.28 ? '#fbbf24' : '#f87171',
                          transition: 'width .1s linear',
                        }}
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* ── الزباين ── */}
          {showField && !isFactory && (
            <div
              onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
              onTouchEnd={(e) => {
                const x0 = touchX.current;
                touchX.current = null;
                if (x0 === null || phaseRef.current !== 'playing') return;
                const dx = e.changedTouches[0].clientX - x0;
                if (Math.abs(dx) > 55) cycleSelect(dx > 0 ? -1 : 1);
              }}
              className="absolute inset-x-0 top-[22%] z-10 grid h-[35%]" style={{ gridTemplateColumns: `repeat(${slots}, minmax(0, 1fr))` }}>
              {Array.from({ length: slots }).map((_, slot) => {
                const c = s.customers.find((x) => x.slot === slot);
                const urgent = c ? c.patience / c.maxPatience < 0.3 : false;
                return (
                  <div key={slot} className="relative flex items-end justify-center">
                    <AnimatePresence>
                      {c && (
                        <motion.button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            if (phaseRef.current !== 'playing') return;
                            select(c.id);
                            rerender();
                          }}
                          initial={{ y: -40, opacity: 0 }}
                          animate={{
                            y: c.state === 'happy' ? [0, -14, 0] : 0,
                            x: s.t < c.hitUntil ? [0, -6, 6, -4, 0] : 0,
                            opacity: 1,
                          }}
                          exit={{ y: -30, opacity: 0 }}
                          transition={{ duration: 0.35 }}
                          aria-label={`زبون يطلب ${c.wants.map((w) => ITEM_BY_ID[w].name).join(' و')}`}
                          className="relative flex w-full flex-col items-center justify-end focus:outline-none"
                          disabled={c.state !== 'waiting'}
                        >
                          {/* فقاعة الطلب */}
                          <div
                            dir="rtl"
                            className={cn(
                              'relative mb-[.3em] flex min-h-[2.1em] min-w-[2.7em] items-center justify-center gap-[.25em] rounded-[1.1em] border-2 bg-white px-[.5em] py-[.2em] text-[.7em] font-bold text-slate-800 shadow-md',
                              c.vip ? 'border-amber-400 bg-amber-50' : c.id === s.selected ? 'border-orange-400' : 'border-transparent',
                              c.vip && c.id === s.selected && 'ring-2 ring-orange-400'
                            )}
                          >
                            {c.state === 'happy' ? (
                              <span className="text-emerald-600">شكرًا! 😍</span>
                            ) : c.state === 'angry' ? (
                              <span className="text-rose-600">همشي! 😠</span>
                            ) : c.objections.length ? (
                              <span className="text-rose-600">
                                💬 {c.objections[0].tag}
                                {c.objections.length > 1 && <b className="mr-1 rounded-full bg-rose-100 px-1 text-[.85em]">+1</b>}
                              </span>
                            ) : (
                              <>
                                {c.rush && <Zap size={ip(13)} className="fill-orange-500 text-orange-500" aria-label="مستعجل" />}
                                {c.wants.map((w) => (
                                  <span key={w} className="relative">
                                    <ItemIcon id={w} size={ip(26)} className={c.got.includes(w) ? 'opacity-30' : ''} />
                                    {c.got.includes(w) && (
                                      <span className="absolute inset-0 grid place-items-center text-[1.2em] text-emerald-600">✓</span>
                                    )}
                                  </span>
                                ))}
                              </>
                            )}
                            <span className="absolute -bottom-[.4em] left-1/2 h-[.8em] w-[.8em] -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-inherit bg-inherit" />
                          </div>
                          {/* الزبون */}
                          <div className={cn('relative', c.state === 'waiting' && 'sm-idle')} style={{ width: '5.6em' }}>
                            {c.id === s.selected && (
                              <span className="absolute -bottom-1 left-1/2 h-[.8em] w-[120%] -translate-x-1/2 rounded-full bg-orange-400/40 blur-[3px]" />
                            )}
                            {c.secret && <span className="absolute -top-[.2em] right-0 z-10 text-[.9em]" title="مشتري سري: خدّمه بدون أخطاء">🕵️</span>}
                            <CustomerFace look={c.look} state={c.state} urgent={urgent} />
                          </div>
                          {/* الصبر */}
                          <div className="sm-bar mt-[.25em] w-[70%]" style={{ height: '.38em' }}>
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${Math.max(0, (c.patience / c.maxPatience) * 100)}%`,
                                background: c.patience / c.maxPatience > 0.55 ? '#34d399' : c.patience / c.maxPatience > 0.28 ? '#fbbf24' : '#f87171',
                                transition: 'width .1s linear',
                              }}
                            />
                          </div>
                        </motion.button>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          )}

          {/* الكاونتر */}
          <div
            className="pointer-events-none absolute inset-x-0 top-[57%] z-20 h-[7%] border-y-2 border-[#5a3418]"
            style={{ background: 'linear-gradient(180deg,#f0bd83 0%,#d49a5e 45%,#b9824f 100%)', boxShadow: '0 .4em 1em rgba(0,0,0,.28)' }}
          />

          {/* الفقاعات العائمة (نقاط/تنبيهات) */}
          <div className="pointer-events-none absolute inset-0 z-40">
            <AnimatePresence>
              {s.popups.map((p) => (
                <motion.div
                  key={p.id}
                  dir="rtl"
                  initial={{ opacity: 1, y: 0, scale: 0.8 }}
                  animate={{ opacity: 0, y: -46, scale: 1.1 }}
                  transition={{ duration: 0.9, ease: 'easeOut' }}
                  className={cn(
                    'absolute top-[26%] -translate-x-1/2 whitespace-nowrap rounded-full px-[.7em] py-[.1em] text-[.82em] font-black shadow-lg',
                    p.tone === 'good' && 'bg-emerald-400 text-emerald-950',
                    p.tone === 'bad' && 'bg-rose-500 text-white',
                    p.tone === 'gold' && 'bg-amber-300 text-amber-950'
                  )}
                  style={{ left: `${((p.slot + 0.5) / slots) * 100}%` }}
                >
                  {p.text}
                </motion.div>
              ))}
              {s.fx.map((f) => (
                <motion.span
                  key={f.id}
                  initial={{ opacity: 1, y: 0, x: 0, scale: 0.6 }}
                  animate={{ opacity: 0, y: -95, x: f.dx, scale: 1.25, rotate: f.dx }}
                  transition={{ duration: 0.9, ease: 'easeOut' }}
                  className="absolute top-[30%] text-[1.3em]"
                  style={{ left: `${((f.slot + 0.5) / slots) * 100}%` }}
                >
                  🪙
                </motion.span>
              ))}
            </AnimatePresence>
          </div>

          {/* أبو سفيان — بيمشي بين الزباين */}
          {inAction || phase === 'levelDone' || phase === 'failed' || phase === 'campaignDone' ? (
            <motion.div
              className="absolute bottom-[1%] z-20 -translate-x-1/2"
              style={{ width: '9.6em' }}
              animate={{ left: `${abuLeft}%` }}
              transition={{ type: 'spring', stiffness: 140, damping: 18 }}
            >
              <AbuSofyanCartoon mood={abuMood} walking={walking} handing={handing} outfit={outfit} className="h-auto w-full" />
            </motion.div>
          ) : null}

          {/* ══════ الشاشات الفوقية ══════ */}

          {/* ── القائمة: اختيار المرحلة ── */}
          {phase === 'menu' && (
            <div dir="rtl" className="sm-overlay">
              <div className="absolute left-[.7em] top-[.7em] flex gap-[.4em]">
                <button type="button" onClick={toggleMute} aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'} className="sm-iconbtn">
                  {muted ? <VolumeX size={ip(14)} /> : <Volume2 size={ip(14)} />}
                </button>
                {!fs && (
                  <button type="button" onClick={cycleSide} aria-label={sideTitle} title={sideTitle} className="sm-iconbtn">
                    {side === 'hidden' ? <PanelRightOpen size={ip(14)} /> : <PanelRightClose size={ip(14)} />}
                  </button>
                )}
                {fs && (
                  <button type="button" onClick={toggleFullscreen} aria-label="خروج من ملء الشاشة" title="خروج من ملء الشاشة (F)" className="sm-iconbtn">
                    <Minimize2 size={ip(14)} />
                  </button>
                )}
              </div>
              <div className="sm-ov-in">
                <div style={{ width: '6.6em' }}>
                  <AbuSofyanCartoon mood="happy" className="h-auto w-full" />
                </div>
                <h2 className="text-[1.9em] font-black leading-tight">مدير المبيعات</h2>
                <p className="max-w-[30em] text-[.88em] leading-6 text-white/80">
                  الزباين بيدخلوا بطلبات — اضغط على القطعة المطلوبة قبل ما صبرهم يخلص. لو اعترض (غالي، هفكر…) اختار الرد الصح الأول.
                  خلّص <b>{LEVEL_COUNT} مرحلة</b>: من أول يوم شغل، للجمعة البيضاء، لحد مواسم السنة وسوق الجملة ومصنع البضاعة (استلام وتخصيص) — وأبو سفيان بزيّ جديد في كل مرحلة.
                </p>

                <div className="mt-[.3em] grid w-full gap-[.5em]" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(5.6em, 1fr))' }}>
                  {LEVELS.map((lv, i) => {
                    const locked = lv.id > unlockedUpTo;
                    const st = board.myStars[i] ?? 0;
                    return (
                      <button
                        key={lv.id}
                        type="button"
                        disabled={locked}
                        onClick={() => openBriefing(i, true)}
                        className="sm-lvl"
                        title={locked ? 'اجتز المرحلة السابقة لفتحها' : canPickAny ? `${lv.name} (وضع المدير: أي مرحلة)` : lv.name}
                      >
                        <span className="text-[1.35em] font-black leading-none">{locked ? <Lock size={ip(18)} /> : lv.id}</span>
                        {lv.badge && !locked && <span className="text-[.85em] leading-none">{lv.badge}</span>}
                        <span className="line-clamp-1 text-[.68em] font-bold text-white/80">{lv.name}</span>
                        <Stars n={st} size={ip(12)} />
                      </button>
                    );
                  })}
                </div>

                <button type="button" onClick={() => openBriefing(Math.max(0, continueFrom - 1), true)} className="sm-btn mt-[.4em]">
                  <Play size={ip(18)} className="fill-white" />
                  {continueFrom > 1 ? `كمّل من المرحلة ${continueFrom}` : 'ابدأ الوردية'}
                </button>
                <p className="text-[.72em] text-white/60">
                  اختصارات: 1–7 للقطع والردود وقرارات المصنع · P إيقاف مؤقت · F ملء الشاشة · M كتم الصوت
                </p>
                {board.myBest > 0 && <p className="text-[.78em] text-white/70">أفضل نتيجة ليك: {board.myBest}</p>}
              </div>
            </div>
          )}

          {/* ── بداية المرحلة ── */}
          {phase === 'briefing' && (
            <div dir="rtl" className="sm-overlay" style={{ paddingTop: '4.4em' }}>
              <div className="sm-ov-in">
                <p className="rounded-full bg-orange-500 px-[.9em] py-[.1em] text-[.8em] font-black">المرحلة {L.id} من {LEVEL_COUNT}</p>
                <h2 className="text-[1.9em] font-black leading-tight">{L.name}</h2>
                {L.season && <p className="rounded-full bg-white/15 px-[.8em] py-[.05em] text-[.78em] font-bold">{L.season}</p>}
                {!!L.secretChance && <p className="rounded-full bg-violet-400/25 px-[.8em] py-[.05em] text-[.74em] font-bold">🕵️ فيه «مشتري سري»: خدّمه بدون أخطاء = +100</p>}
                <p className="max-w-[30em] text-[.92em] leading-7 text-white/85">{L.twist}</p>
                <div className="flex items-center gap-[.6em]">
                  <div style={{ width: '4.6em' }}>
                    <AbuSofyanCartoon mood="idle" outfit={outfit} className="h-auto w-full" />
                  </div>
                  <div className="text-start text-[.8em] text-white/80">
                    زيّ اليوم
                    <br />
                    <b className="text-white">{OUTFIT_LABEL[outfit]}</b>
                  </div>
                </div>
                {!isFactory && (
                  <div className="flex flex-wrap items-center justify-center gap-[.5em]">
                    {L.items.map((id) => (
                      <span key={id} className="relative flex flex-col items-center rounded-[.7em] bg-white/10 px-[.45em] py-[.25em]">
                        {L.hot?.includes(id) && <span className="absolute -right-[.3em] -top-[.5em] text-[.8em]">🔥</span>}
                        <ItemIcon id={id} size={ip(30)} />
                        <small className="text-[.62em] font-bold">{ITEM_BY_ID[id].name}</small>
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-center gap-[1em] text-[.82em] text-white/85">
                  <span className="inline-flex items-center gap-1"><Target size={ip(14)} className="text-emerald-300" /> اهدف: <b>{L.targetSales}</b> {goalWord}</span>
                  <span className="inline-flex items-center gap-1"><Timer size={ip(14)} className="text-sky-300" /> <b>{Math.round(L.durationMs / 1000)}</b> ثانية</span>
                  <span className="inline-flex items-center gap-1"><Heart size={ip(14)} className="fill-rose-500 text-rose-500" /> <b>{START_LIVES}</b> أرواح</span>
                </div>
                <div className="mt-[.3em] flex flex-wrap items-center justify-center gap-[.6em]">
                  <button type="button" onClick={beginLevel} className="sm-btn">
                    <Play size={ip(18)} className="fill-white" />
                    يلا نبدأ
                  </button>
                  <button type="button" onClick={backToMenu} className="sm-btn ghost">المراحل</button>
                </div>
                {runScoreRef.current > 0 && <p className="text-[.78em] text-white/70">نقاطك لحد دلوقتي: {runScoreRef.current}</p>}
              </div>
            </div>
          )}

          {/* ── إيقاف مؤقت ── */}
          {phase === 'paused' && (
            <div dir="rtl" className="sm-overlay" style={{ background: 'rgba(10,9,32,.8)' }}>
              <div className="sm-ov-in">
                <h2 className="text-[2em] font-black">إيقاف مؤقت</h2>
                <div className="max-w-[28em] rounded-[.8em] bg-white/10 px-[1em] py-[.6em] text-start text-[.78em] leading-7 text-white/85">
                  <b>التحكم:</b> ← → أو A D أو Tab لتبديل الزبون · مسافة/Enter = القطعة الجاية · 1–7 للقطع والردود والقرارات ·
                  Z ❄️ تجميد · X 💡 تلميح · C ✨ ×2 · Esc/P إيقاف · M كتم · F ملء الشاشة · على الموبايل: اسحب يمين/شمال لتبديل الزبون.
                  <br />
                  <b>القدرات:</b> بتكسب قدرة عشوائية كل 5 كومبو (لحد 3 من كل نوع).
                </div>
                <button type="button" onClick={() => setPhase('playing')} className="sm-btn">
                  <Play size={ip(18)} className="fill-white" />
                  كمّل
                </button>
                <button type="button" onClick={() => openBriefing(levelIdx, false)} className="sm-btn ghost">
                  <RotateCcw size={ip(15)} />
                  أعد المرحلة
                </button>
                <button type="button" onClick={backToMenu} className="sm-btn ghost">القائمة</button>
              </div>
            </div>
          )}

          {/* ── نجاح مرحلة ── */}
          {(phase === 'levelDone' || phase === 'campaignDone') && result && (
            <>
              <Confetti />
              <div dir="rtl" className="sm-overlay" style={{ background: 'rgba(14,12,44,.72)' }}>
                <div className="sm-ov-in">
                  <p className="text-[.85em] font-bold text-emerald-300">
                    {phase === 'campaignDone' ? '🎉 خلّصت كل المراحل!' : `✅ المرحلة ${L.id} — ${L.name}`}
                  </p>
                  <Stars n={result.stars} size={ip(34)} />
                  <h2 className="text-[2.4em] font-black tabular-nums leading-none">
                    {phase === 'campaignDone' ? runScoreRef.current : result.levelScore}
                  </h2>
                  <p className="text-[1.05em] font-extrabold text-amber-300">{rankTitle(runScoreRef.current)}</p>
                  <div className="flex flex-wrap justify-center gap-[1em] text-[.78em] text-white/85">
                    <span>{isFactory ? 'مهام منجزة' : 'مبيعات'}: <b className="text-white">{result.sales}</b></span>
                    <span>أعلى كومبو: <b className="text-white">{result.bestCombo}</b></span>
                    <span>{isFactory ? 'مهام فاتت' : 'زباين ضاعوا'}: <b className="text-white">{result.lost}</b></span>
                    <span>مكافأة الوقت: <b className="text-white">+{result.timeBonus}</b></span>
                  </div>
                  {result.medals.length > 0 && (
                    <div className="flex flex-wrap justify-center gap-[.4em]">
                      {result.medals.map((m) => (
                        <span key={m} className="rounded-full bg-amber-300/90 px-[.7em] py-[.1em] text-[.74em] font-black text-amber-950">{m}</span>
                      ))}
                    </div>
                  )}
                  {phase === 'campaignDone' && saveInfo?.isNewBest && (
                    <p className="inline-flex items-center gap-1 rounded-full bg-amber-300 px-[.8em] py-[.1em] text-[.78em] font-black text-amber-950">
                      <Crown size={ip(13)} /> رقم قياسي جديد ليك!
                    </p>
                  )}
                  <p className="max-w-[28em] text-[.76em] leading-5 text-white/75">💡 {endTip}</p>
                  <div className="mt-[.3em] flex flex-wrap items-center justify-center gap-[.6em]">
                    {phase === 'levelDone' ? (
                      <button type="button" onClick={() => openBriefing(levelIdx + 1, false)} className="sm-btn">
                        <Play size={ip(18)} className="fill-white" />
                        المرحلة {L.id + 1}
                      </button>
                    ) : (
                      <button type="button" onClick={() => openBriefing(0, true)} className="sm-btn">
                        <RotateCcw size={ip(16)} />
                        العب من الأول
                      </button>
                    )}
                    {phase === 'levelDone' && (
                      <button type="button" onClick={() => openBriefing(levelIdx, false)} className="sm-btn ghost">
                        <RotateCcw size={ip(14)} />
                        أعد المرحلة
                      </button>
                    )}
                    <button type="button" onClick={backToMenu} className="sm-btn ghost">المراحل</button>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ── فشل مرحلة ── */}
          {phase === 'failed' && result && (
            <div dir="rtl" className="sm-overlay" style={{ background: 'rgba(20,10,30,.8)' }}>
              <div className="sm-ov-in">
                <p className="text-[.9em] font-bold text-rose-300">
                  {result.reason === 'lives' ? (isFactory ? 'الغلطات كترت… خلصت الأرواح' : 'الزباين زعلوا… خلصت الأرواح') : 'الوقت خلص قبل ما توصل للهدف'}
                </p>
                <h2 className="text-[1.6em] font-black">المرحلة {L.id} — {L.name}</h2>
                <p className="text-[.9em] text-white/85">
                  حققت <b>{result.sales}</b> من <b>{L.targetSales}</b> {goalWord}
                </p>
                <div className="flex flex-wrap justify-center gap-[1em] text-[.78em] text-white/85">
                  <span>نقاط المرحلة: <b className="text-white">{result.levelScore}</b></span>
                  <span>أعلى كومبو: <b className="text-white">{result.bestCombo}</b></span>
                  <span>{isFactory ? 'مهام فاتت' : 'زباين ضاعوا'}: <b className="text-white">{result.lost}</b></span>
                </div>
                {saveInfo?.isNewBest && (
                  <p className="inline-flex items-center gap-1 rounded-full bg-amber-300 px-[.8em] py-[.1em] text-[.78em] font-black text-amber-950">
                    <Crown size={ip(13)} /> رقم قياسي جديد ليك! ({saveInfo.total})
                  </p>
                )}
                <p className="max-w-[28em] text-[.76em] leading-5 text-white/75">💡 {endTip}</p>
                <div className="mt-[.3em] flex flex-wrap items-center justify-center gap-[.6em]">
                  <button type="button" onClick={() => openBriefing(levelIdx, false)} className="sm-btn">
                    <RotateCcw size={ip(16)} />
                    أعد المرحلة
                  </button>
                  <button type="button" onClick={backToMenu} className="sm-btn ghost">المراحل</button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ═════════ الشريط السفلي: تلميح + القطع/الردود ═════════ */}
        <div dir="rtl" className="sm-dock">
          <div
            aria-live="polite"
            className={cn(
              'rounded-[.8em] border-r-4 px-[.8em] py-[.4em] text-[.86em] font-semibold leading-6 transition-colors',
              s.tip
                ? s.tip.ok
                  ? 'border-emerald-400 bg-emerald-500/15'
                  : 'border-rose-400 bg-rose-500/15'
                : 'border-white/15 bg-white/[.06] text-white/70'
            )}
          >
            {s.tip
              ? `أبو سفيان: ${s.tip.text}`
              : phase === 'playing'
                ? isFactory
                  ? task?.kind === 'receive'
                    ? 'قارن الشحنة بأمر الشراء: النوع والعدد والحالة — واختار قرارك (1–3).'
                        : task?.kind === 'quality'
                      ? 'قارن القطع: اللي لونها أو صنفها مختلف هي المعيبة (اضغط رقمها).'
                      : task?.kind === 'pricing'
                        ? 'راجع النسبة: الهامش بيتضاف، والخصم بيتشال — من الرقم الأصلي.'
                        : task?.kind === 'dispatch'
                      ? 'طبّق قواعد الشحن: العاجل الأول، بعدين الكمية.'
                      : task?.kind === 'stocktake'
                        ? 'قارن عدد القطع على الرف برقم النظام.'
                        : 'طابق مواصفات العميل في كل خطوة بالحرف.'
                  : curObjection
                    ? 'الزبون عنده اعتراض — اختار ردك بحكمة.'
                    : 'اضغط على القطعة اللي الزبون طالبها (أو اضغط رقمها من الكيبورد).'
                : phase === 'paused'
                  ? 'اللعبة متوقفة مؤقتًا.'
                  : 'جاهز للوردية؟'}
          </div>

          {phase === 'playing' && (
            <div className="flex flex-wrap items-center justify-between gap-[.4em] text-[.74em]">
              <span className="hidden text-white/50 sm:inline">
                ⌨️ {isFactory ? '1–6 قرار' : '← → تبديل الزبون · مسافة = القطعة الجاية'} · Z X C قدرات · Esc إيقاف
              </span>
              <div className="flex items-center gap-[.35em]">
                {s.t < s.freezeUntil && <span className="rounded-full bg-sky-400/80 px-[.6em] font-black text-sky-950">❄️ متجمّد</span>}
                {s.doubleNext && <span className="rounded-full bg-amber-300 px-[.6em] font-black text-amber-950">✨ ×2 جاهزة</span>}
                {POWERS.map((pw) => (
                  <button
                    key={pw.id}
                    type="button"
                    disabled={s.powers[pw.id] <= 0}
                    onClick={() => activatePower(pw.id)}
                    title={`${pw.label} (${pw.key})`}
                    className="inline-flex items-center gap-[.3em] rounded-full border border-white/20 bg-white/10 px-[.7em] py-[.15em] font-extrabold text-white transition disabled:opacity-35 enabled:hover:bg-orange-500/30"
                  >
                    <span>{pw.icon}</span>
                    <span>{pw.label}</span>
                    <b className="rounded-full bg-black/40 px-[.45em]">{s.powers[pw.id]}</b>
                    <small className="hidden text-white/50 sm:inline">{pw.key}</small>
                  </button>
                ))}
              </div>
            </div>
          )}

          {isFactory ? (
            <div className="flex flex-col gap-[.4em]">
              {phase === 'playing' && task && task.state === 'working' ? (
                <>
                  <p className="text-[.9em] font-extrabold">
                    {task.kind === 'receive'
                      ? 'قرارك في الشحنة:'
                      : task.kind === 'dispatch'
                        ? 'اختار طريقة الشحن:'
                        : task.kind === 'stocktake'
                          ? 'قرارك في الجرد:'
                          : task.kind === 'quality'
                            ? 'اختار رقم القطعة المعيبة:'
                            : task.kind === 'pricing'
                              ? 'اختار السعر الصح:'
                              : `الخطوة ${task.stepIdx + 1} من ${task.steps.length}: اختار ${STEP_LABEL[task.steps[task.stepIdx]]}`}
                  </p>
                  <div className="grid gap-[.4em]" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(${fs ? '14em' : '10em'}, 1fr))` }}>
                    {(task.kind === 'receive'
                      ? DELIVERY_OPTIONS.map((o) => ({ id: o.id, label: o.t }) as FOpt)
                      : task.opts
                    ).map((o, i) => (
                      <button key={o.id} type="button" onClick={() => factoryChoose(i)} className={cn('sm-opt', hintIdx === i && hintCls)}>
                        <span className="ml-[.5em] inline-grid h-[1.5em] w-[1.5em] place-items-center rounded-full bg-orange-500 text-[.8em] font-black">{i + 1}</span>
                        {o.swatch && <span className="ml-[.4em] inline-block h-[1.1em] w-[1.1em] rounded-full border border-white/60 align-middle" style={{ background: o.swatch }} />}
                        {o.icon && <span className="ml-[.3em]">{o.icon}</span>}
                        {o.item && <ItemIcon id={o.item} size={ip(20)} className="ml-[.3em] inline-block align-middle" />}
                        {o.label}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <p className="py-[.8em] text-center text-[.85em] text-white/60">{phase === 'playing' ? 'المهمة الجاية بتوصل… 🚚' : '…'}</p>
              )}
            </div>
          ) : phase === 'playing' && curObjection ? (
            <div className="flex flex-col gap-[.4em]">
              <p className="text-[.9em] font-extrabold">الزبون بيقول: «{curObjection.text}»</p>
              <div className="grid gap-[.4em]" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(${fs ? '14em' : '12em'}, 1fr))` }}>
                {curObjection.shuffled.map((o, i) => (
                  <button key={o.t} type="button" onClick={() => answer(i)} className={cn('sm-opt', hintIdx === i && hintCls)}>
                    <span className="ml-[.5em] inline-grid h-[1.5em] w-[1.5em] place-items-center rounded-full bg-orange-500 text-[.8em] font-black">{i + 1}</span>
                    {o.t}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid gap-[.45em]" style={{ gridTemplateColumns: `repeat(${L.items.length <= 7 ? L.items.length : Math.ceil(L.items.length / 2)}, minmax(0, 1fr))` }}>
              {L.items.map((id, i) => {
                const it = ITEM_BY_ID[id];
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => serve(id)}
                    disabled={phase !== 'playing'}
                    aria-label={`${it.name} بسعر ${it.price} جنيه`}
                    className={cn('sm-item', hintIdx === i && hintCls)}
                  >
                    <span className="absolute right-[.4em] top-[.15em] hidden text-[.65em] font-bold text-white/55 sm:block">{i < 10 ? (i + 1) % 10 : ''}</span>
                    {L.hot?.includes(id) && <span className="absolute left-[.4em] top-[.15em] text-[.7em]" title="طلب عالي: نقاط ×1.5">🔥</span>}
                    <ItemIcon id={id} size={ip(38)} />
                    <span className="text-[.78em] font-extrabold">{it.name}</span>
                    <span className="text-[.64em] font-semibold text-white/60">{it.price} ج</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ═════════ لوحة الصدارة (خارج وضع ملء الشاشة) ═════════ */}
      <section dir="rtl" className="mx-auto max-w-[1180px] rounded-[var(--radius-lg)] border border-glass-white-10 bg-[var(--color-bg-secondary)] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="inline-flex items-center gap-2 text-sm font-extrabold text-text-primary">
            <Crown size={16} className="text-amber-500" />
            {board.full ? 'أفضل اللاعبين' : 'سجلّك'}
          </h3>
          <span className="text-xs font-semibold text-text-muted">
            {board.myBest > 0 ? `أفضل نتيجة ليك: ${board.myBest}` : ''}
            {board.myMaxLevel > 0 ? ` · أعلى مرحلة: ${board.myMaxLevel}/${LEVEL_COUNT}` : ''}
          </span>
        </div>
        {board.rows.length === 0 ? (
          <p className="text-sm text-text-muted">لسه مفيش نتايج — خلّص مرحلة وسجّل أول رقم.</p>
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
                <span className="text-xs font-semibold text-text-muted">مرحلة {Math.max(1, r.level)}</span>
                <span className="font-extrabold tabular-nums text-accent-600 dark:text-accent-300">{r.best}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
