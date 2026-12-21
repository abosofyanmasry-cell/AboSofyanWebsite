'use client';

// ============================================================
// لعبة «سباق المصنع» — منصّات جانبية 2D على طريقة ماريو.
//
//  • أبو سفيان (بزيّ المصنع) بيجري ويقفز: اجمع الأقمشة 🧵 والعينات، واقفز فوق فخاخ البدايات
//    («طلبية 500 قطعة»، «مصنع بلا عقد»…) — كل فخ بتدهسه بيطلعلك درسه في الشريط العلوي.
//  • كتل «؟» فيها عينة (+200) أو «ختم الجودة» 🛡️ (بيحميك من ضربة). نقطة حفظ في منتصف المرحلة.
//  • في آخر كل مرحلة راية ثم «بوابة قرار» قصيرة (موقف من دورة تفادي أخطاء البدايات):
//    قرار صح = +500 وقلب إضافي، قرار غلط = −300 وخسارة قلب (من غير ما توصل للموت).
//  • 5 مراحل بخلفيات مختلفة، مولّدة عشوائيًا في كل جولة. قلوب 3، ونقاط ونجوم ولوحة صدارة.
//  • تحكم: ← → حركة · Space/↑ قفز (اضغط أطول = أعلى) · P إيقاف · F ملء الشاشة · M الصوت.
//    على الموبايل: لوحة اتجاهات (بتتحرك بالإبهام يمين/شمال من غير ما ترفعه) + زر قفز كبير، متعددة اللمس
//    (تتحرك وتقفز في نفس الوقت). في الوضع الأفقي/ملء الشاشة الأزرار بتظهر فوق اللعبة، وبنقفل الاتجاه أفقيًا.
//  • على الموبايل/التابلت: «الوضع الغامر» — زرار «ابدأ» بيدخّلك ملء الشاشة تلقائيًا واللعبة بتملّي الشاشة كلها
//    (المنظر بيتسع مع طول الشاشة، وHUD والأزرار فوق اللعبة مع مراعاة النوتش/safe-area).
//  • مشغّل القرآن فوق اللعبة (مفيش تشغيل تلقائي) + ملء الشاشة (Fullscreen API وبديل CSS).
//  • المحرك في factoryRunEngine.ts (canvas خفيف، من غير مكتبات).
// ============================================================

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Crown,
  Gamepad2,
  Heart,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { getGameLeaderboard, saveGameProgress, submitGameScore, type GameLeaderboard } from '@/actions/games';
import { GAME_OUTFITS } from '@/lib/games';
import { AbuSofyanCartoon, type AbuMood } from './AbuSofyanCartoon';
import { QuranPlayer } from './QuranPlayer';
import type { Choice, Scenario } from './mistakesTrapScenarios';
import { POOL } from './mistakesTrapMore';
import { FactoryRunEngine, THEMES, type EngineEvents, type Hud, type LevelStats, type SfxName } from './factoryRunEngine';

const GAME_ID = 'factory-run';
const OUTFIT = GAME_OUTFITS[GAME_ID];
const LEVELS = THEMES.length;
const START_LIVES = 3;
const MAX_LIVES = 5;

type Phase = 'menu' | 'playing' | 'gate' | 'gateResult' | 'gameover' | 'victory';

interface Gate {
  scenario: Scenario;
  left: Choice;
  right: Choice;
}

interface GateResult {
  choice: Choice;
  stars: number;
  score: number;
  lives: number;
}

// ─── أصوات بسيطة (WebAudio) — بتشتغل بعد أول ضغطة من المستخدم ───
function useSfx(enabled: boolean) {
  const ctxRef = useRef<AudioContext | null>(null);

  return useCallback(
    (name: SfxName) => {
      if (!enabled) return;
      try {
        const AC = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AC) return;
        const ctx = (ctxRef.current ??= new AC());
        if (ctx.state === 'suspended') void ctx.resume();
        const tone = (f: number, to: number, dur: number, type: OscillatorType, vol = 0.05, delay = 0) => {
          const t0 = ctx.currentTime + delay;
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = type;
          o.frequency.setValueAtTime(f, t0);
          o.frequency.exponentialRampToValueAtTime(Math.max(30, to), t0 + dur);
          g.gain.setValueAtTime(vol, t0);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
          o.connect(g).connect(ctx.destination);
          o.start(t0);
          o.stop(t0 + dur + 0.02);
        };
        switch (name) {
          case 'jump': tone(330, 700, 0.14, 'square'); break;
          case 'coin': tone(880, 1320, 0.1, 'square', 0.04); break;
          case 'stomp': tone(240, 90, 0.13, 'square'); break;
          case 'hurt': tone(320, 70, 0.32, 'sawtooth', 0.06); break;
          case 'bump': tone(140, 100, 0.06, 'square'); break;
          case 'item': tone(523, 784, 0.12, 'triangle'); tone(784, 1046, 0.14, 'triangle', 0.05, 0.1); break;
          case 'checkpoint': tone(660, 880, 0.12, 'triangle'); tone(880, 1175, 0.16, 'triangle', 0.05, 0.12); break;
          case 'flag': [523, 659, 784, 1046].forEach((f, i) => tone(f, f * 1.01, 0.16, 'square', 0.04, i * 0.12)); break;
        }
      } catch {
        /* الصوت اختياري */
      }
    },
    [enabled]
  );
}

/** لوحة الاتجاهات: الإبهام يتحرك بين اليمين والشمال من غير ما يتشال (لمس متعدد مدعوم) */
function DPad({ onDir, compact }: { onDir: (d: -1 | 0 | 1) => void; compact?: boolean }) {
  const [dir, setDir] = useState<-1 | 0 | 1>(0);
  const pressed = useRef(false);

  const apply = (d: -1 | 0 | 1) => {
    setDir((prev) => (prev === d ? prev : d));
    onDir(d);
  };
  const calc = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    apply(x < 0.46 ? -1 : x > 0.54 ? 1 : 0);
  };
  const release = () => {
    pressed.current = false;
    apply(0);
  };

  return (
    <div
      dir="ltr"
      role="group"
      aria-label="اتجاه الحركة"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        e.preventDefault();
        pressed.current = true;
        calc(e);
      }}
      onPointerMove={(e) => {
        if (pressed.current) calc(e);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onContextMenu={(e) => e.preventDefault()}
      className={cn(
        'flex touch-none select-none overflow-hidden rounded-3xl border border-[var(--accent-line)] bg-[var(--color-bg-secondary)] text-text-primary shadow-[var(--shadow-md)]',
        compact ? 'h-16 w-40' : 'h-[4.75rem] w-48'
      )}
    >
      <span className={cn('grid flex-1 place-items-center transition-colors', dir === -1 && 'bg-accent-500 text-white')}>
        <ArrowLeft size={compact ? 26 : 30} />
      </span>
      <span className="my-3 w-px bg-glass-white-10" />
      <span className={cn('grid flex-1 place-items-center transition-colors', dir === 1 && 'bg-accent-500 text-white')}>
        <ArrowRight size={compact ? 26 : 30} />
      </span>
    </div>
  );
}

/** زر القفز: اضغط أطول = قفزة أعلى */
function JumpButton({ onDown, onUp, compact }: { onDown: () => void; onUp: () => void; compact?: boolean }) {
  const [on, setOn] = useState(false);
  const up = () => {
    setOn(false);
    onUp();
  };
  return (
    <button
      type="button"
      aria-label="قفز"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        e.preventDefault();
        setOn(true);
        if (typeof navigator.vibrate === 'function') navigator.vibrate(8);
        onDown();
      }}
      onPointerUp={up}
      onPointerCancel={up}
      onLostPointerCapture={up}
      onContextMenu={(e) => e.preventDefault()}
      className={cn(
        'grid touch-none select-none place-items-center rounded-full border border-[var(--accent-line)] text-white shadow-[var(--shadow-accent)] transition-transform',
        on ? 'scale-90 bg-accent-600' : 'bg-gradient-to-br from-accent-500 to-accent-600',
        compact ? 'h-[4.5rem] w-[4.5rem]' : 'h-20 w-20'
      )}
    >
      <ArrowUp size={compact ? 32 : 36} />
    </button>
  );
}

export function FactoryRunGame() {
  const [phase, setPhase] = useState<Phase>('menu');
  const [level, setLevel] = useState(0);
  const [hud, setHud] = useState<Hud>({ lives: START_LIVES, score: 0, fabrics: 0, totalFabrics: 0, samples: 0, shield: false });
  const [paused, setPaused] = useState(false);
  const [sfxOn, setSfxOn] = useState(true);
  const [mood, setMood] = useState<AbuMood>('happy');
  const [walking, setWalking] = useState(false);
  const [gate, setGate] = useState<Gate | null>(null);
  const [gateResult, setGateResult] = useState<GateResult | null>(null);
  const [stats, setStats] = useState<LevelStats | null>(null);
  const [totalStars, setTotalStars] = useState<number[]>([]);
  const [finalScore, setFinalScore] = useState<{ score: number; isNewBest: boolean } | null>(null);
  const [touch, setTouch] = useState(false);
  const [showPad, setShowPad] = useState(false);
  const [landscapeShort, setLandscapeShort] = useState(false);
  const [portrait, setPortrait] = useState(false);
  const [board, setBoard] = useState<GameLeaderboard>({ rows: [], myBest: 0, myMaxLevel: 0, myStars: [], full: false });

  const rootRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const charRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<FactoryRunEngine | null>(null);
  const seedRef = useRef(1);
  const levelRef = useRef(0);
  const carryRef = useRef({ lives: START_LIVES, score: 0 });
  const levelStartScore = useRef(0);
  const usedGates = useRef<string[]>([]);

  const sfx = useSfx(sfxOn);
  const sfxRef = useRef(sfx);
  sfxRef.current = sfx;

  const inRun = phase === 'playing' || phase === 'gate' || phase === 'gateResult' || phase === 'gameover';

  const refreshBoard = useCallback(async () => {
    const res = await getGameLeaderboard(GAME_ID);
    setBoard((prev) => ({ ...res, myBest: Math.max(prev.myBest, res.myBest), myMaxLevel: Math.max(prev.myMaxLevel, res.myMaxLevel) }));
  }, []);

  useEffect(() => {
    refreshBoard();
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.matchMedia('(pointer: coarse)').matches;
    setTouch(isTouch);
    setShowPad(isTouch);
  }, [refreshBoard]);

  // اتجاه الشاشة: أفقي قصير (موبايل مقلوب) = أزرار فوق اللعبة، رأسي = أزرار تحتها + تنبيه
  useEffect(() => {
    const mqL = window.matchMedia('(orientation: landscape) and (max-height: 520px)');
    const mqP = window.matchMedia('(orientation: portrait)');
    const update = () => {
      setLandscapeShort(mqL.matches);
      setPortrait(mqP.matches);
      const e = engineRef.current;
      if (e) e.input.left = e.input.right = e.input.jump = false;
    };
    update();
    mqL.addEventListener('change', update);
    mqP.addEventListener('change', update);
    return () => {
      mqL.removeEventListener('change', update);
      mqP.removeEventListener('change', update);
    };
  }, []);

  // ── ملء الشاشة ──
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

  /** على الموبايل: نحاول نقفل الاتجاه أفقيًا (مش كل المتصفحات بتسمح، وده اختياري) */
  const lockLandscape = () => {
    if (!('ontouchstart' in window) && !(navigator.maxTouchPoints > 0)) return;
    const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
    o?.lock?.('landscape').catch(() => {});
  };

  const toggleFullscreen = useCallback(async () => {
    const el = rootRef.current as (HTMLDivElement & { webkitRequestFullscreen?: () => void }) | null;
    if (!el) return;
    const d = document as Document & { webkitExitFullscreen?: () => void; webkitFullscreenElement?: Element | null };
    if (d.fullscreenElement || d.webkitFullscreenElement) {
      try {
        screen.orientation?.unlock?.();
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
        lockLandscape();
        return;
      }
      if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
        lockLandscape();
        return;
      }
    } catch {
      /* ننزل للبديل */
    }
    setFallbackFs(true);
  }, [fallbackFs]);

  // ── بوابة القرار: موقف من فصل المرحلة ──
  const pickGate = useCallback((lv: number): Gate => {
    const all = POOL.filter((s) => s.chapter === lv + 1);
    const fresh = all.filter((s) => !usedGates.current.includes(s.id));
    const list = fresh.length ? fresh : all;
    const scenario = list[Math.floor(Math.random() * list.length)];
    usedGates.current.push(scenario.id);
    const flip = Math.random() < 0.5;
    return { scenario, left: flip ? scenario.b : scenario.a, right: flip ? scenario.a : scenario.b };
  }, []);

  // ── أحداث المحرك (بتتحدّث كل render عشان نتفادى القيم القديمة) ──
  const handlers = useRef<EngineEvents>({
    onHud: () => {},
    onLevelComplete: () => {},
    onGameOver: () => {},
    onSfx: () => {},
    onMood: () => {},
    onWalking: () => {},
  });
  handlers.current = {
    onHud: (h) => setHud(h),
    onSfx: (n) => {
      sfxRef.current(n);
      if (typeof navigator.vibrate === 'function' && (n === 'hurt' || n === 'flag')) navigator.vibrate(n === 'hurt' ? 60 : [30, 40, 30]);
    },
    onMood: (m) => setMood(m),
    onWalking: (w) => setWalking(w),
    onLevelComplete: (s) => {
      setStats(s);
      setGate(pickGate(levelRef.current));
      setPhase('gate');
    },
    onGameOver: () => {
      setPhase('gameover');
      submitGameScore(GAME_ID, handlersScore.current, levelRef.current, true).then((r) => {
        if (r.success) {
          setBoard((b) => ({ ...b, myBest: r.best ?? b.myBest }));
          refreshBoard();
        }
      });
    },
  };
  const handlersScore = useRef(0);
  handlersScore.current = hud.score;

  // ── إنشاء المحرك عند دخول الجولة ──
  useEffect(() => {
    if (!inRun) return;
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const proxy: EngineEvents = {
      onHud: (h) => handlers.current.onHud(h),
      onLevelComplete: (s) => handlers.current.onLevelComplete(s),
      onGameOver: () => handlers.current.onGameOver(),
      onSfx: (n) => handlers.current.onSfx(n),
      onMood: (m) => handlers.current.onMood(m),
      onWalking: (w) => handlers.current.onWalking(w),
    };
    const eng = new FactoryRunEngine(canvas, proxy);
    engineRef.current = eng;
    eng.setCharacter(charRef.current);
    const ro = new ResizeObserver(([entry]) => eng.resize(entry.contentRect.width, entry.contentRect.height));
    ro.observe(wrap);
    eng.resize(wrap.clientWidth, wrap.clientHeight);
    eng.loadLevel(levelRef.current, seedRef.current, carryRef.current);
    eng.showBanner(`المرحلة ${levelRef.current + 1}: ${THEMES[levelRef.current].name}`);
    eng.start();
    return () => {
      ro.disconnect();
      eng.destroy();
      engineRef.current = null;
    };
  }, [inRun]);

  // إيقاف المحرك خارج وضع اللعب
  useEffect(() => {
    engineRef.current?.setPaused(phase !== 'playing' || paused);
  }, [phase, paused, inRun]);

  // إيقاف تلقائي لما التبويب يختفي
  useEffect(() => {
    const onHide = () => {
      if (document.hidden) {
        setPaused(true);
        const e = engineRef.current;
        if (e) e.input.left = e.input.right = e.input.jump = false;
      }
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, []);

  // ── لوحة المفاتيح ──
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'KeyF') {
        toggleFullscreen();
        return;
      }
      if (e.code === 'KeyM') {
        setSfxOn((v) => !v);
        return;
      }
      if (phase === 'gate' && gate) {
        if (e.code === 'ArrowLeft') chooseGate('left');
        else if (e.code === 'ArrowRight') chooseGate('right');
        return;
      }
      if (phase !== 'playing') return;
      const eng = engineRef.current;
      if (!eng) return;
      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA':
          eng.input.left = true;
          e.preventDefault();
          break;
        case 'ArrowRight':
        case 'KeyD':
          eng.input.right = true;
          e.preventDefault();
          break;
        case 'ArrowUp':
        case 'KeyW':
        case 'Space':
          e.preventDefault();
          if (!e.repeat && !paused) eng.pressJump();
          break;
        case 'KeyP':
          setPaused((p) => !p);
          break;
      }
    };
    const onUp = (e: KeyboardEvent) => {
      const eng = engineRef.current;
      if (!eng) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') eng.input.left = false;
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') eng.input.right = false;
      else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') eng.releaseJump();
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, gate, paused, toggleFullscreen]);

  // ── مسار اللعب ──
  const start = () => {
    seedRef.current = Math.floor(Math.random() * 1_000_000) + 1;
    levelRef.current = 0;
    carryRef.current = { lives: START_LIVES, score: 0 };
    levelStartScore.current = 0;
    usedGates.current = [];
    setLevel(0);
    setHud({ lives: START_LIVES, score: 0, fabrics: 0, totalFabrics: 0, samples: 0, shield: false });
    setTotalStars([]);
    setFinalScore(null);
    setGate(null);
    setGateResult(null);
    setStats(null);
    setPaused(false);
    setMood('happy');
    sfxRef.current('item');
    setPhase('playing');
    // على الموبايل: نبدأ ملء الشاشة من نفس الضغطة (المتصفح بيطلب إيماءة من المستخدم)
    if (touch && !fs) void toggleFullscreen();
  };

  const retryLevel = () => {
    const carry = { lives: START_LIVES, score: Math.floor(levelStartScore.current / 2) };
    carryRef.current = carry;
    levelStartScore.current = carry.score;
    setPaused(false);
    setMood('happy');
    setGateResult(null);
    const eng = engineRef.current;
    if (eng) {
      eng.loadLevel(levelRef.current, seedRef.current, carry);
      eng.showBanner(`المرحلة ${levelRef.current + 1}: ${THEMES[levelRef.current].name}`);
    }
    setPhase('playing');
  };

  function chooseGate(side: 'left' | 'right') {
    if (!gate || !stats) return;
    const choice = side === 'left' ? gate.left : gate.right;
    const good = choice.good;
    const score = good ? stats.score + 500 : Math.max(0, stats.score - 300);
    const lives = good ? Math.min(MAX_LIVES, stats.lives + 1) : Math.max(1, stats.lives - 1);
    const pct = stats.totalFabrics ? stats.fabrics / stats.totalFabrics : 1;
    const stars = pct >= 0.8 && stats.deaths === 0 ? 3 : pct >= 0.5 ? 2 : 1;
    setGateResult({ choice, stars, score, lives });
    setHud((h) => ({ ...h, score, lives }));
    setPhase('gateResult');
  }

  const nextLevel = () => {
    if (!gateResult) return;
    const lv = levelRef.current;
    const { stars, score, lives } = gateResult;
    setTotalStars((s) => [...s.slice(0, lv), stars]);
    saveGameProgress(GAME_ID, lv + 1, stars);

    if (lv + 1 >= LEVELS) {
      const final = score + lives * 200;
      setFinalScore({ score: final, isNewBest: false });
      setHud((h) => ({ ...h, score: final }));
      setPhase('victory');
      submitGameScore(GAME_ID, final, LEVELS, true).then((r) => {
        if (r.success) {
          setFinalScore({ score: final, isNewBest: !!r.isNewBest });
          setBoard((b) => ({ ...b, myBest: r.best ?? b.myBest, myMaxLevel: Math.max(b.myMaxLevel, LEVELS) }));
          refreshBoard();
        }
      });
      return;
    }

    submitGameScore(GAME_ID, score, lv + 1, false).then((r) => {
      if (r.success) setBoard((b) => ({ ...b, myBest: r.best ?? b.myBest, myMaxLevel: Math.max(b.myMaxLevel, lv + 1) }));
    });
    levelRef.current = lv + 1;
    carryRef.current = { lives, score };
    levelStartScore.current = score;
    setLevel(lv + 1);
    setGateResult(null);
    setMood('happy');
    const eng = engineRef.current;
    if (eng) {
      eng.loadLevel(lv + 1, seedRef.current, carryRef.current);
      eng.showBanner(`المرحلة ${lv + 2}: ${THEMES[lv + 1].name}`);
    }
    setPhase('playing');
  }

  const setDir = (d: -1 | 0 | 1) => {
    const e = engineRef.current;
    if (!e) return;
    e.input.left = d === -1;
    e.input.right = d === 1;
  };
  const jumpDown = () => engineRef.current?.pressJump();
  const jumpUp = () => engineRef.current?.releaseJump();

  /** أزرار فوق اللعبة: في ملء الشاشة أو الموبايل المقلوب أفقيًا */
  const overlay = showPad && (fs || landscapeShort);
  const compact = fs && landscapeShort;
  /** الوضع الغامر: ملء الشاشة على جهاز لمس أثناء اللعب → اللعبة هي الشاشة كلها */
  const immersive = fs && touch && inRun;

  const earnedStars = useMemo(() => totalStars.reduce((a, b) => a + b, 0), [totalStars]);
  const theme = THEMES[Math.min(level, LEVELS - 1)];

  return (
    <div
      ref={rootRef}
      dir="rtl"
      className={cn(
        '[touch-action:manipulation]',
        immersive ? 'relative h-[100dvh] w-full overflow-hidden bg-black' : 'space-y-4',
        inRun && 'select-none [-webkit-touch-callout:none]',
        fs && !immersive && 'lgl-game-fs'
      )}
      style={fallbackFs ? { position: 'fixed', inset: 0, zIndex: 9999, height: '100dvh', width: '100vw' } : undefined}
    >
      {/* شريط الأدوات */}
      <div className={cn('flex items-center justify-end gap-2', immersive && 'hidden')}>
        <button
          type="button"
          onClick={() => setShowPad((v) => !v)}
          aria-pressed={showPad}
          aria-label="أزرار التحكم باللمس"
          title="أزرار التحكم باللمس"
          className={cn(
            'inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition-colors',
            showPad ? 'border-[var(--accent-line)] bg-[var(--accent-soft)] text-accent-600' : 'border-glass-white-10 bg-[var(--color-bg-secondary)] text-text-secondary hover:text-accent-600'
          )}
        >
          <Gamepad2 size={15} />
          أزرار اللمس
        </button>
        <button
          type="button"
          onClick={() => setSfxOn((v) => !v)}
          aria-label={sfxOn ? 'كتم المؤثرات' : 'تشغيل المؤثرات'}
          title="المؤثرات (M)"
          className="grid h-9 w-9 place-items-center rounded-lg border border-glass-white-10 bg-[var(--color-bg-secondary)] text-text-secondary transition-colors hover:text-accent-600"
        >
          {sfxOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
        </button>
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

      <div className={cn(compact && 'order-last', immersive && 'hidden')}>
        <QuranPlayer />
      </div>

      <div className={cn('lgl-game-inner', immersive ? 'contents' : cn('mx-auto w-full space-y-4', fs ? 'max-w-6xl' : 'max-w-4xl'))}>
        {/* ═════════ القائمة ═════════ */}
        {phase === 'menu' && (
          <section className="panel text-center">
            <div className="mx-auto w-28">
              <AbuSofyanCartoon outfit={OUTFIT} mood="talk" className="h-auto w-full" />
            </div>
            <h2 className="lgl-title mt-3 text-2xl font-black">سباق المصنع</h2>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-7 text-text-secondary">
              اجري بأبو سفيان في مصنع الملابس زي ماريو. اجمع الأقمشة 🧵 والعينات، واقفز فوق فخاخ البدايات
              <b className="text-text-primary"> بدل ما تقع فيها</b>، وفي آخر كل مرحلة بوابة قرار قصيرة.
            </p>

            <ul className="mx-auto mt-5 grid max-w-2xl gap-2 text-start text-xs leading-6 text-text-secondary sm:grid-cols-2">
              <li>⌨️ ← → حركة · Space / ↑ قفز (اضغط أطول = قفزة أعلى)</li>
              <li>🦶 اقفز على الفخ من فوق عشان تدهسه وتشوف درسه</li>
              <li>❓ اضرب الكتل من تحت: عينة (+200) أو ختم الجودة 🛡️</li>
              <li>🚩 الراية ثم بوابة قرار: صح = +500 وقلب إضافي</li>
            </ul>

            <ol className="mx-auto mt-5 grid max-w-2xl gap-2 text-xs sm:grid-cols-5">
              {THEMES.map((t, i) => (
                <li
                  key={t.name}
                  className={cn('rounded-xl border p-2', board.myMaxLevel > i ? 'border-[var(--accent-line)] bg-[var(--accent-soft)]' : 'border-glass-white-10 bg-[var(--color-bg-default)]')}
                >
                  <b className="block text-text-primary">المرحلة {i + 1}</b>
                  <span className="text-text-muted">{t.name}</span>
                  {board.myMaxLevel > i && <small className="block font-bold text-accent-600">✓ خلّصتها</small>}
                </li>
              ))}
            </ol>

            <p className="mt-4 text-xs text-text-muted">
              {LEVELS} مراحل · {START_LIVES} قلوب{board.myBest > 0 ? ` · أفضل نتيجة ليك: ${board.myBest}` : ''}
            </p>
            <button
              type="button"
              onClick={start}
              className="btn-shine mt-4 inline-flex h-12 items-center gap-2 rounded-[var(--radius-md)] bg-gradient-to-br from-accent-500 to-accent-600 px-8 text-sm font-extrabold text-white shadow-[var(--shadow-accent)] transition-transform active:scale-95"
            >
              <Play size={16} className="fill-white" />
              ابدأ السباق
            </button>
          </section>
        )}

        {/* ═════════ اللعب ═════════ */}
        {inRun && (
          <>
            <div className={cn('flex flex-wrap items-center justify-between gap-2 rounded-xl border border-glass-white-10 bg-[var(--color-bg-secondary)] px-3 py-2 text-sm font-extrabold text-text-primary', immersive && 'hidden')}>
              <span className="inline-flex items-center gap-1" aria-label={`القلوب ${hud.lives}`}>
                {Array.from({ length: Math.max(hud.lives, START_LIVES) }).map((_, i) => (
                  <Heart key={i} size={18} className={i < hud.lives ? 'fill-red-500 text-red-500' : 'text-text-muted/40'} />
                ))}
                {hud.shield && <span title="ختم الجودة">🛡️</span>}
              </span>
              <span>🧵 {hud.fabrics}/{hud.totalFabrics}</span>
              <span>🧪 {hud.samples}</span>
              <span className="tabular-nums">⭐ {hud.score}</span>
              <span className="hidden text-xs text-text-muted sm:inline">
                المرحلة {level + 1}/{LEVELS} · {theme.name}
              </span>
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'كمّل' : 'إيقاف مؤقت'}
                title="إيقاف (P)"
                className="grid h-8 w-8 place-items-center rounded-lg bg-glass-white-8 text-text-primary transition-colors hover:bg-glass-white-10"
              >
                {paused ? <Play size={15} /> : <Pause size={15} />}
              </button>
            </div>

            <div
              ref={wrapRef}
              dir="ltr"
              className={cn(
                'relative overflow-hidden bg-black',
                immersive ? 'absolute inset-0' : 'mx-auto w-full rounded-2xl border border-[var(--accent-line)] shadow-[var(--shadow-md)]'
              )}
              style={
                immersive
                  ? undefined
                  : {
                      aspectRatio: '16 / 9',
                      width: fs ? (compact ? 'min(100%, calc((100dvh - 7.5rem) * 16 / 9))' : overlay ? 'min(100%, calc((100dvh - 10rem) * 16 / 9))' : 'min(100%, calc((100dvh - 15rem) * 16 / 9))') : '100%',
                    }
              }
            >
              <canvas ref={canvasRef} className="absolute left-0 top-0" aria-label="شاشة اللعبة" />
              <div ref={charRef} className="pointer-events-none absolute left-0 top-0 will-change-transform" style={{ transformOrigin: '50% 100%' }}>
                <AbuSofyanCartoon outfit={OUTFIT} mood={mood} walking={walking} className="h-full w-full" />
              </div>
              {immersive && (
                <div
                  dir="rtl"
                  className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 text-xs font-extrabold text-white"
                  style={{
                    paddingTop: 'max(env(safe-area-inset-top), 6px)',
                    paddingLeft: 'max(env(safe-area-inset-left), 10px)',
                    paddingRight: 'max(env(safe-area-inset-right), 10px)',
                  }}
                >
                  <span className="inline-flex items-center gap-2 rounded-full bg-black/45 px-3 py-1.5">
                    <span className="inline-flex items-center gap-0.5" aria-label={`القلوب ${hud.lives}`}>
                      {Array.from({ length: Math.max(hud.lives, START_LIVES) }).map((_, i) => (
                        <Heart key={i} size={14} className={i < hud.lives ? 'fill-red-500 text-red-500' : 'text-white/30'} />
                      ))}
                      {hud.shield && <span>🛡️</span>}
                    </span>
                    <span>🧵 {hud.fabrics}/{hud.totalFabrics}</span>
                    <span>🧪 {hud.samples}</span>
                    <span className="tabular-nums">⭐ {hud.score}</span>
                    <span className="hidden text-white/70 sm:inline">م{level + 1} · {theme.name}</span>
                  </span>
                  <span className="pointer-events-auto inline-flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPaused((p) => !p)}
                      aria-label={paused ? 'كمّل' : 'إيقاف مؤقت'}
                      className="grid h-9 w-9 place-items-center rounded-full bg-black/45 active:scale-90"
                    >
                      {paused ? <Play size={15} /> : <Pause size={15} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSfxOn((v) => !v)}
                      aria-label={sfxOn ? 'كتم المؤثرات' : 'تشغيل المؤثرات'}
                      className="grid h-9 w-9 place-items-center rounded-full bg-black/45 active:scale-90"
                    >
                      {sfxOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
                    </button>
                    <button
                      type="button"
                      onClick={toggleFullscreen}
                      aria-label="خروج من ملء الشاشة"
                      className="grid h-9 w-9 place-items-center rounded-full bg-black/45 active:scale-90"
                    >
                      <Minimize2 size={15} />
                    </button>
                  </span>
                </div>
              )}
              {immersive && portrait && (
                <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 px-6 text-center">
                  <p className="mx-auto inline-block rounded-2xl bg-black/65 px-4 py-3 text-sm font-extrabold leading-7 text-white">
                    📱 لف الهاتف أفقيًا عشان اللعبة تملّي الشاشة كلها
                  </p>
                </div>
              )}
              {showPad && overlay && (
                <div
                  dir="ltr"
                  className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between opacity-85"
                  style={{
                    paddingBottom: 'max(env(safe-area-inset-bottom), 10px)',
                    paddingLeft: 'max(env(safe-area-inset-left), 12px)',
                    paddingRight: 'max(env(safe-area-inset-right), 12px)',
                  }}
                >
                  <div className="pointer-events-auto">
                    <DPad onDir={setDir} compact />
                  </div>
                  <div className="pointer-events-auto">
                    <JumpButton onDown={jumpDown} onUp={jumpUp} compact />
                  </div>
                </div>
              )}
            </div>

            {/* أزرار اللمس تحت اللعبة (الوضع الرأسي) */}
            {showPad && !overlay && (
              <>
                <div dir="ltr" className="mx-auto flex w-full max-w-md items-center justify-between px-2 pb-1">
                  <DPad onDir={setDir} />
                  <JumpButton onDown={jumpDown} onUp={jumpUp} />
                </div>
                {touch && portrait && !fs && (
                  <p className="text-center text-xs text-text-muted">📱 لف الموبايل أفقيًا أو اضغط «ملء الشاشة» لتحكم أريح</p>
                )}
              </>
            )}
            {!showPad && (
              <p className="text-center text-xs text-text-muted">← → حركة · Space / ↑ قفز · P إيقاف · F ملء الشاشة · M الصوت</p>
            )}
          </>
        )}
      </div>

      {/* ═════════ نوافذ (بتغطي الشاشة كلها) ═════════ */}
      {inRun && paused && phase === 'playing' && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-black/70 p-4" role="dialog" aria-label="إيقاف مؤقت">
          <div className="panel w-full max-w-sm text-center">
            <h3 className="lgl-title text-xl font-black">إيقاف مؤقت</h3>
            <p className="mt-1 text-sm text-text-secondary">خد نفسك… السباق مستنيك.</p>
            <button
              type="button"
              autoFocus
              onClick={() => setPaused(false)}
              className="btn-shine mt-4 inline-flex h-11 items-center gap-2 rounded-[var(--radius-md)] bg-gradient-to-br from-accent-500 to-accent-600 px-8 text-sm font-extrabold text-white shadow-[var(--shadow-accent)]"
            >
              <Play size={15} className="fill-white" />
              كمّل
            </button>
          </div>
        </div>
      )}

      {phase === 'gate' && gate && stats && (
        <div className="fixed inset-0 z-[60] overflow-y-auto bg-black/75 p-4" role="dialog" aria-label="بوابة القرار">
          <div className="mx-auto my-auto grid min-h-full max-w-lg place-items-center">
            <div className="panel w-full text-center">
              <p className="text-xs font-bold text-text-muted">🚩 وصلت لنهاية المرحلة {level + 1} · بوابة القرار</p>
              <div className="mx-auto mt-3 grid h-16 w-16 place-items-center rounded-2xl bg-[var(--accent-soft)] text-4xl" aria-hidden="true">
                {gate.scenario.emoji}
              </div>
              <p className="mt-1 text-xs font-bold text-text-muted">{gate.scenario.who}</p>
              <p className="mt-2 text-lg font-extrabold leading-9 text-text-primary">{gate.scenario.text}</p>
              <div dir="ltr" className="mt-5 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => chooseGate('left')}
                  className="flex min-h-[3.5rem] items-center gap-2 rounded-2xl border border-glass-white-10 bg-[var(--color-bg-default)] px-3 py-2 text-start transition-all hover:-translate-y-0.5 hover:border-[var(--accent-line)] active:scale-95"
                >
                  <ArrowLeft size={18} className="shrink-0 text-accent-600" aria-hidden="true" />
                  <span dir="rtl" className="text-sm font-extrabold leading-5 text-text-primary">{gate.left.label}</span>
                </button>
                <button
                  type="button"
                  onClick={() => chooseGate('right')}
                  className="flex min-h-[3.5rem] flex-row-reverse items-center gap-2 rounded-2xl border border-glass-white-10 bg-[var(--color-bg-default)] px-3 py-2 text-end transition-all hover:-translate-y-0.5 hover:border-[var(--accent-line)] active:scale-95"
                >
                  <ArrowRight size={18} className="shrink-0 text-accent-600" aria-hidden="true" />
                  <span dir="rtl" className="text-sm font-extrabold leading-5 text-text-primary">{gate.right.label}</span>
                </button>
              </div>
              <p className="mt-3 text-xs text-text-muted">اختار بالضغط أو بالأسهم ← →</p>
            </div>
          </div>
        </div>
      )}

      {phase === 'gateResult' && gateResult && stats && (
        <div className="fixed inset-0 z-[60] overflow-y-auto bg-black/75 p-4" role="dialog" aria-label="نتيجة القرار">
          <div className="mx-auto grid min-h-full max-w-lg place-items-center">
            <div className="panel w-full space-y-3 text-center">
              <div className="text-3xl" aria-hidden="true">{'⭐'.repeat(gateResult.stars)}</div>
              <h3 className="lgl-title text-xl font-black">
                {gateResult.choice.good ? 'قرار موفّق! +500 وقلب إضافي ❤️' : 'قرار غلط: −300 وخسرت قلب'}
              </h3>
              <div className="flex items-start gap-3 text-start">
                <div className="w-14 shrink-0">
                  <AbuSofyanCartoon outfit={OUTFIT} mood={gateResult.choice.good ? 'happy' : 'sad'} className="h-auto w-full" />
                </div>
                <p className="text-sm font-bold leading-7 text-text-primary">
                  {gateResult.choice.outcome}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--accent-soft)] p-3 text-start text-sm leading-7 text-text-secondary">
                <b className="text-text-primary">💡 الدرس: </b>
                {gate?.scenario.lesson}
              </div>
              <p className="text-xs font-semibold text-text-muted">
                أقمشة {stats.fabrics}/{stats.totalFabrics} · عينات {stats.samples} · مرات السقوط {stats.deaths} · النقاط {gateResult.score}
              </p>
              <button
                type="button"
                autoFocus
                onClick={nextLevel}
                className="btn-shine inline-flex h-11 w-full items-center justify-center rounded-[var(--radius-md)] bg-gradient-to-br from-accent-500 to-accent-600 text-sm font-extrabold text-white shadow-[var(--shadow-accent)] active:scale-95"
              >
                {level + 1 >= LEVELS ? 'شوف نتيجتك النهائية' : `المرحلة ${level + 2}: ${THEMES[level + 1].name}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {phase === 'gameover' && (
        <div className="fixed inset-0 z-[60] overflow-y-auto bg-black/75 p-4" role="dialog" aria-label="انتهت القلوب">
          <div className="mx-auto grid min-h-full max-w-md place-items-center">
            <div className="panel w-full space-y-3 text-center">
              <div className="mx-auto w-20">
                <AbuSofyanCartoon outfit={OUTFIT} mood="sad" className="h-auto w-full" />
              </div>
              <h3 className="lgl-title text-xl font-black">وقعت في الفخ 🪤</h3>
              <p className="text-sm text-text-secondary">خلصت القلوب في المرحلة {level + 1}. نقاطك: {hud.score}</p>
              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  autoFocus
                  onClick={retryLevel}
                  className="btn-shine inline-flex h-11 items-center gap-2 rounded-[var(--radius-md)] bg-gradient-to-br from-accent-500 to-accent-600 px-5 text-sm font-extrabold text-white shadow-[var(--shadow-accent)] active:scale-95"
                >
                  <RotateCcw size={15} />
                  أعد المرحلة (النقاط تقل للنص)
                </button>
                <button
                  type="button"
                  onClick={() => setPhase('menu')}
                  className="inline-flex h-11 items-center rounded-[var(--radius-md)] border border-glass-white-10 px-5 text-sm font-bold text-text-secondary hover:text-accent-600"
                >
                  القائمة
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {phase === 'victory' && (
        <div className="mx-auto w-full max-w-2xl">
          <section className="panel space-y-4 text-center">
            <div className="mx-auto w-24">
              <AbuSofyanCartoon outfit={OUTFIT} mood="happy" className="h-auto w-full" />
            </div>
            <h2 className="lgl-title text-2xl font-black">وصلت لقمة النمو! 👑</h2>
            <p className="text-sm text-text-secondary">خلّصت المراحل الخمس وعدّيت الفخاخ. نجومك: {earnedStars}/{LEVELS * 3}</p>
            <p className="text-sm font-bold text-text-primary">
              {finalScore && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs text-accent-600">
                  <Trophy size={13} /> {finalScore.score} نقطة{finalScore.isNewBest ? ' — رقم قياسي جديد!' : ''}
                </span>
              )}
            </p>
            <ul className="grid gap-2 sm:grid-cols-5">
              {THEMES.map((t, i) => (
                <li key={t.name} className="rounded-xl border border-glass-white-10 bg-[var(--color-bg-default)] p-2 text-xs">
                  <b className="block text-text-primary">المرحلة {i + 1}</b>
                  <span className="text-text-muted">{'⭐'.repeat(totalStars[i] ?? 1)}</span>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={start}
                className="btn-shine inline-flex h-11 items-center gap-2 rounded-[var(--radius-md)] bg-gradient-to-br from-accent-500 to-accent-600 px-6 text-sm font-extrabold text-white shadow-[var(--shadow-accent)] active:scale-95"
              >
                <RotateCcw size={16} />
                جولة جديدة (مراحل مختلفة الشكل)
              </button>
              <button
                type="button"
                onClick={() => setPhase('menu')}
                className="inline-flex h-11 items-center rounded-[var(--radius-md)] border border-glass-white-10 px-5 text-sm font-bold text-text-secondary hover:text-accent-600"
              >
                القائمة
              </button>
            </div>
          </section>
        </div>
      )}

      {/* ═════════ لوحة الصدارة ═════════ */}
      <div className={cn('mx-auto w-full max-w-4xl', immersive && 'hidden')}>
        <section className="rounded-[var(--radius-lg)] border border-glass-white-10 bg-[var(--color-bg-secondary)] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-2 text-sm font-extrabold text-text-primary">
              <Crown size={16} className="text-amber-500" />
              {board.full ? 'أفضل اللاعبين' : 'سجلّك'}
            </h3>
            <span className="text-xs font-semibold text-text-muted">
              {board.myBest > 0 ? `أفضل نتيجة ليك: ${board.myBest}` : ''}
              {board.myMaxLevel > 0 ? ` · أعلى مرحلة: ${Math.min(board.myMaxLevel, LEVELS)}/${LEVELS}` : ''}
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
                  <span className="text-xs font-semibold text-text-muted">مرحلة {Math.max(1, r.level)}/{LEVELS}</span>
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
