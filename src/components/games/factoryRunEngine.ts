// ============================================================
// محرك «سباق المصنع» — لعبة منصّات جانبية 2D على طريقة ماريو.
//  • جري + قفز (قفزة قصيرة/طويلة حسب مدة الضغط) + القفز على الأعداء (فخاخ البدايات).
//  • أقمشة (عملات) + كتل «؟» فيها عينات أو «ختم الجودة» (درع) + مواسير + سلالم + هاويات.
//  • نقطة حفظ في منتصف كل مرحلة + راية نهاية → بوابة قرار (بتتعرض من واجهة React).
//  • المرحلة بتتولّد عشوائيًا من «مقاطع» مظبوطة المسافات بحيث تتعدّى دايمًا بالقفز.
//  • الرسم كله على canvas خفيف (أشكال بسيطة، من غير صور)، وشخصية أبو سفيان بتتحرك كعنصر HTML فوقه
//    عن طريق transform مباشر (من غير إعادة رسم React).
// المحرك مستقل عن React: بيتواصل معاها بأحداث (EngineEvents) بس.
// ============================================================

export const VIEW_W = 800;
export const VIEW_H = 450;

const TILE = 40;
const GROUND_Y = 370;
const PW = 24; // عرض جسم اللاعب (للتصادم)
const PH = 46;
/** حجم رسمة أبو سفيان الظاهرة (بوحدات العالم) */
export const CHAR_W = 62;
export const CHAR_H = 70;

const GRAV = 2000;
const JUMP_V = 760;
const MAX_FALL = 1100;
const RUN = 270;
const ACC = 1900;
const FRIC = 2100;

export type SfxName = 'jump' | 'coin' | 'stomp' | 'hurt' | 'item' | 'bump' | 'flag' | 'checkpoint';

export interface Hud {
  lives: number;
  score: number;
  fabrics: number;
  totalFabrics: number;
  samples: number;
  shield: boolean;
}

export interface LevelStats {
  fabrics: number;
  totalFabrics: number;
  samples: number;
  deaths: number;
  score: number;
  lives: number;
}

export interface EngineEvents {
  onHud: (h: Hud) => void;
  onLevelComplete: (s: LevelStats) => void;
  onGameOver: () => void;
  onSfx: (n: SfxName) => void;
  onMood: (m: 'happy' | 'sad') => void;
  onWalking: (w: boolean) => void;
}

export interface EnemyType {
  id: string;
  emoji: string;
  label: string;
  tip: string;
  color: string;
}

/** فخاخ البدايات اللي بتظهر كأعداء — القفز عليها بيدهسها وبيطلع الدرس */
export const ENEMY_TYPES: EnemyType[] = [
  { id: 'order500', emoji: '📦', label: 'طلبية 500 قطعة', tip: 'ابدأ بكمية صغيرة تختبر بيها السوق', color: '#c0562c' },
  { id: 'nocontract', emoji: '📄', label: 'مصنع بلا عقد', tip: 'ما تدفعش كل الفلوس من غير عقد وعربون', color: '#6b6f8c' },
  { id: 'cheapfabric', emoji: '🧶', label: 'قماش رخيص', tip: 'الخامة الضعيفة بتكلّفك سمعتك', color: '#a63d7a' },
  { id: 'nosample', emoji: '✂️', label: 'إنتاج بلا عينة', tip: 'اطلب عينة وجرّبها قبل أي إنتاج', color: '#2f8f83' },
  { id: 'copy', emoji: '🪞', label: 'تقليد', tip: 'هويتك الخاصة أبقى من أي نسخة', color: '#5a6ad6' },
  { id: 'ads', emoji: '📣', label: 'إعلان بلا خطة', tip: 'ظبّط الصفحة والصور قبل ما تصرف على الإعلان', color: '#d1572b' },
  { id: 'underprice', emoji: '🏷️', label: 'سعر تحت التكلفة', tip: 'سعّر بهامش ربح يغطي كل التكاليف', color: '#b8892a' },
  { id: 'wrongsize', emoji: '📏', label: 'مقاس غلط', tip: 'جدول المقاسات الدقيق بيقلل المرتجعات', color: '#3c7fb8' },
];

export interface LevelTheme {
  name: string;
  sky0: string;
  sky1: string;
  sun: string;
  night: boolean;
  skyline: string;
  hill: string;
  hill2: string;
  groundTop: string;
  ground: string;
  groundDark: string;
  brick: string;
  brickDark: string;
}

export const THEMES: LevelTheme[] = [
  { name: 'فجر الفكرة', sky0: '#76d9e6', sky1: '#e3f9ef', sun: '#fff1b0', night: false, skyline: '#8fc9c0', hill: '#6cc6a0', hill2: '#4aa889', groundTop: '#5ed06f', ground: '#7a5435', groundDark: '#5e3f27', brick: '#cf7b42', brickDark: '#9a5427' },
  { name: 'مصنع الغروب', sky0: '#f5974f', sky1: '#ffe2a6', sun: '#fff7d6', night: false, skyline: '#a9573a', hill: '#c97c58', hill2: '#a95f44', groundTop: '#b5c25a', ground: '#6c4630', groundDark: '#4f3322', brick: '#d0603a', brickDark: '#93402a' },
  { name: 'ليل التسويق', sky0: '#1c1150', sky1: '#6b34a3', sun: '#f3ecff', night: true, skyline: '#2c1a68', hill: '#4a2b8c', hill2: '#35206b', groundTop: '#c06bff', ground: '#2f2062', groundDark: '#20164a', brick: '#8a52e0', brickDark: '#5f34a8' },
  { name: 'سوق النهار', sky0: '#58a8ff', sky1: '#d7efff', sun: '#fffbe0', night: false, skyline: '#7fa7d6', hill: '#6fbf7a', hill2: '#4da35e', groundTop: '#56c960', ground: '#80593a', groundDark: '#5f4129', brick: '#d98445', brickDark: '#a35a29' },
  { name: 'قمة النمو', sky0: '#f2b640', sky1: '#fff0bf', sun: '#fffdf0', night: false, skyline: '#c99a3e', hill: '#d9b055', hill2: '#b98b3a', groundTop: '#f2d35a', ground: '#7a5a2a', groundDark: '#5b421c', brick: '#e2a23a', brickDark: '#a8721d' },
];

type BlockKind = 'ground' | 'brick' | 'q' | 'step' | 'pipe';

interface Block {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: BlockKind;
  used: boolean;
  bump: number;
  content: 'sample' | 'stamp';
}

interface Coin {
  x: number;
  y: number;
  got: boolean;
  c: number;
}

interface Item {
  x: number;
  y: number;
  baseY: number;
  kind: 'sample' | 'stamp';
  got: boolean;
  t: number;
}

interface Enemy {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  type: EnemyType;
  dead: boolean;
  t: number;
  onGround: boolean;
}

interface Checkpoint {
  x: number;
  reached: boolean;
}

interface Level {
  width: number;
  blocks: Block[];
  coins: Coin[];
  enemies: Enemy[];
  items: Item[];
  checkpoints: Checkpoint[];
  flagX: number;
  theme: LevelTheme;
}

interface Popup {
  x: number;
  y: number;
  text: string;
  t: number;
  color: string;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const mod = (n: number, m: number) => ((n % m) + m) % m;
const clampN = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

// ─── توليد المرحلة ──────────────────────────────────────────
function generate(index: number, seed: number): Level {
  const rng = mulberry32(seed * 31 + index * 7919 + 17);
  const R = (a: number, b: number) => a + rng() * (b - a);
  const snap = (v: number) => Math.round(v / TILE) * TILE;

  const blocks: Block[] = [];
  const coins: Coin[] = [];
  const enemies: Enemy[] = [];
  const checkpoints: Checkpoint[] = [];

  const pool = [...ENEMY_TYPES];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const types = pool.slice(0, 3);

  const mk = (x: number, y: number, w: number, h: number, kind: BlockKind, content: 'sample' | 'stamp' = 'sample'): Block => ({
    x, y, w, h, kind, used: false, bump: 0, content,
  });
  const ground = (x0: number, x1: number) => blocks.push(mk(x0, GROUND_Y, x1 - x0, VIEW_H - GROUND_Y + 80, 'ground'));
  const coin = (x: number, y: number) => coins.push({ x, y, got: false, c: Math.floor(rng() * 5) });
  const arc = (cx: number, y: number, n: number, h: number) => {
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1);
      coin(cx + (i - (n - 1) / 2) * 34, y - Math.sin(t * Math.PI) * h);
    }
  };
  /** الأعداء بعيد عن أطراف القطعة (≥130 من الأول و≥150 من الآخر) عشان ما يطلعوش على حافة هاوية */
  const enemy = (x0: number, lo: number, hi: number) => {
    const x = Math.max(lo + 130, Math.min(hi - 150, x0));
    const type = types[Math.floor(rng() * types.length)];
    enemies.push({
      x, y: GROUND_Y - 34, w: 34, h: 32,
      vx: (rng() < 0.5 ? -1 : 1) * (48 + index * 7), vy: 0,
      type, dead: false, t: 0, onGround: false,
    });
  };

  ground(0, 520);
  let x = 520;
  const segs = 9 + index;
  const cpSeg = Math.floor(segs / 2);
  const pitWeight = 1.6 + index * 0.45;

  for (let s = 0; s < segs; s++) {
    let kind: 'flat' | 'pit' | 'plat' | 'stairs' | 'q' | 'pipe';
    if (s === cpSeg) kind = 'flat';
    else {
      const w: [typeof kind, number][] = [['flat', 2.4], ['pit', pitWeight], ['plat', 2], ['stairs', 1.4], ['q', 2], ['pipe', 1.8]];
      const total = w.reduce((a, b) => a + b[1], 0);
      let r = rng() * total;
      kind = 'flat';
      for (const [k, wt] of w) {
        if ((r -= wt) <= 0) { kind = k; break; }
      }
    }

    if (kind === 'flat') {
      const len = snap(R(400, 560));
      ground(x, x + len);
      if (s === cpSeg) checkpoints.push({ x: x + 80, reached: false });
      else enemy(x + len * R(0.45, 0.75), x, x + len);
      arc(x + len * 0.5, GROUND_Y - 50, 5, 70);
      x += len;
    } else if (kind === 'pit') {
      const gap = Math.round(R(90, 150) / 10) * 10;
      arc(x + gap / 2, GROUND_Y - 70, 5, 95);
      x += gap;
      const len = snap(R(360, 480));
      ground(x, x + len);
      if (rng() < 0.6) enemy(x + len * R(0.55, 0.8), x, x + len);
      x += len;
    } else if (kind === 'plat') {
      const len = snap(R(480, 640));
      ground(x, x + len);
      const n = 3 + Math.floor(rng() * 3);
      const bx = x + snap(len * 0.22);
      const qi = Math.floor(rng() * n);
      for (let i = 0; i < n; i++) {
        const isQ = i === qi;
        blocks.push(mk(bx + i * TILE, GROUND_Y - 3 * TILE, TILE, TILE, isQ ? 'q' : 'brick', rng() < 0.4 ? 'stamp' : 'sample'));
        if (!isQ) coin(bx + i * TILE + TILE / 2, GROUND_Y - 3 * TILE - 30);
      }
      enemy(x + len * R(0.6, 0.85), x + snap(len * 0.22) + 200, x + len);
      x += len;
    } else if (kind === 'stairs') {
      const k = 2 + (rng() < 0.45 ? 1 : 0);
      const lead = 80;
      const span = lead + (2 * k + 2) * TILE;
      ground(x, x + span + 280);
      for (let i = 1; i <= k; i++) blocks.push(mk(x + lead + (i - 1) * TILE, GROUND_Y - i * TILE, TILE, i * TILE, 'step'));
      blocks.push(mk(x + lead + k * TILE, GROUND_Y - k * TILE, 2 * TILE, k * TILE, 'step'));
      for (let i = k; i >= 1; i--) blocks.push(mk(x + lead + (k + 2) * TILE + (k - i) * TILE, GROUND_Y - i * TILE, TILE, i * TILE, 'step'));
      arc(x + lead + (k + 1) * TILE, GROUND_Y - k * TILE - 30, 3, 20);
      enemy(x + span + 100, x + span - 20, x + span + 280);
      x += span + 280;
    } else if (kind === 'q') {
      const len = snap(R(400, 520));
      ground(x, x + len);
      const bx = x + snap(len * 0.35);
      blocks.push(mk(bx, GROUND_Y - 3 * TILE, TILE, TILE, 'brick'));
      blocks.push(mk(bx + TILE, GROUND_Y - 3 * TILE, TILE, TILE, 'q', rng() < 0.5 ? 'stamp' : 'sample'));
      blocks.push(mk(bx + 2 * TILE, GROUND_Y - 3 * TILE, TILE, TILE, 'brick'));
      arc(bx + 1.5 * TILE, GROUND_Y - 3 * TILE - 40, 4, 25);
      enemy(x + len * R(0.6, 0.85), bx + 3 * TILE - 60, x + len);
      x += len;
    } else {
      const len = snap(R(400, 500));
      ground(x, x + len);
      const ph = (2 + (rng() < 0.25 ? 1 : 0)) * TILE;
      const px = x + snap(len * 0.4);
      blocks.push(mk(px, GROUND_Y - ph, 64, ph, 'pipe'));
      arc(px + 32, GROUND_Y - ph - 40, 3, 30);
      if (rng() < 0.7) enemy(px + 64 + 110, px + 64 - 40, x + len);
      x += len;
    }
  }

  ground(x, x + 700);
  const flagX = x + 460;
  const width = x + 700;

  return { width, blocks, coins, enemies, items: [], checkpoints, flagX, theme: THEMES[index % THEMES.length] };
}

// ─── المحرك ─────────────────────────────────────────────────
export class FactoryRunEngine {
  private ctx: CanvasRenderingContext2D;
  private ev: EngineEvents;
  private charEl: HTMLElement | null = null;
  private raf = 0;
  private last = 0;
  private acc = 0;
  private running = false;
  private paused = false;
  private k = 1;
  /** عرض المنظر بوحدات العالم — بيتغيّر مع نسبة الشاشة (موبايل طويل = منظر أوسع) */
  private viewW = VIEW_W;
  private offX = 0;
  private offY = 0;

  private level!: Level;
  private near: Block[] = [];
  private popups: Popup[] = [];
  private banner: { text: string; t: number } | null = null;
  private time = 0;

  // لاعب
  private px = 80;
  private py = GROUND_Y - PH;
  private vx = 0;
  private vy = 0;
  private onGround = false;
  private facing = 1;
  private coyote = 0;
  private jumpBuf = 0;
  private invuln = 0;
  private freeze = 0;
  private moodT = 0;
  private cam = 0;
  private cpX = 80;
  private walking = false;

  // حالة اللعب
  private lives = 3;
  private score = 0;
  private fabrics = 0;
  private samples = 0;
  private deaths = 0;
  private shield = false;
  private flagT = -1;
  private over = false;

  input = { left: false, right: false, jump: false };

  constructor(canvas: HTMLCanvasElement, ev: EngineEvents) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas 2d unsupported');
    this.ctx = ctx;
    this.ev = ev;
    this.canvas = canvas;
  }

  private canvas: HTMLCanvasElement;

  setCharacter(el: HTMLElement | null) {
    this.charEl = el;
    this.applyCharSize();
  }

  /**
   * مقاس اللوحة: لو اتمرّر الارتفاع الشاشة كلها بتتملّي (المنظر بيتسع أفقيًا على الشاشات الطويلة).
   * شاشة ضيقة جدًا (رأسي) → شرائط سوداء فوق/تحت، وشاشة عريضة جدًا → شرائط على الجنب.
   */
  resize(cssWidth: number, cssHeight?: number) {
    const w = Math.max(240, cssWidth);
    const h = Math.max(135, cssHeight ?? (w * VIEW_H) / VIEW_W);
    const MIN_VIEW = 600;
    const MAX_VIEW = 1150;
    let k = h / VIEW_H;
    let usedW = w;
    let usedH = h;
    let vw = w / k;
    if (vw < MIN_VIEW) {
      k = w / MIN_VIEW;
      vw = MIN_VIEW;
      usedH = VIEW_H * k;
    } else if (vw > MAX_VIEW) {
      vw = MAX_VIEW;
      usedW = vw * k;
    }
    this.k = k;
    this.viewW = vw;
    this.offX = (w - usedW) / 2;
    this.offY = (h - usedH) / 2;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(usedW * dpr);
    this.canvas.height = Math.round(usedH * dpr);
    this.canvas.style.width = `${usedW}px`;
    this.canvas.style.height = `${usedH}px`;
    this.canvas.style.left = `${this.offX}px`;
    this.canvas.style.top = `${this.offY}px`;
    this.applyCharSize();
    if (this.level) {
      this.cam = clampN(this.cam, 0, Math.max(0, this.level.width - this.viewW));
      this.draw();
    }
  }

  private applyCharSize() {
    if (!this.charEl) return;
    this.charEl.style.width = `${CHAR_W * this.k}px`;
    this.charEl.style.height = `${CHAR_H * this.k}px`;
  }

  /** تحميل مرحلة (index من 0). seed ثابت للجولة عشان إعادة المرحلة تطلع نفس الشكل */
  loadLevel(index: number, seed: number, carry: { lives: number; score: number }) {
    this.level = generate(index, seed);
    this.lives = carry.lives;
    this.score = carry.score;
    this.fabrics = 0;
    this.samples = 0;
    this.deaths = 0;
    this.shield = false;
    this.flagT = -1;
    this.over = false;
    this.popups = [];
    this.banner = null;
    this.cpX = 80;
    this.respawn(true);
    this.emitHud();
    this.draw();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const loop = (now: number) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - this.last) / 1000);
      this.last = now;
      if (this.paused) return;
      this.acc += dt;
      let guard = 0;
      while (this.acc >= 1 / 60 && guard++ < 6) {
        this.update(1 / 60);
        this.acc -= 1 / 60;
      }
      this.draw();
    };
    this.raf = requestAnimationFrame(loop);
  }

  setPaused(p: boolean) {
    this.paused = p;
    if (!p) {
      this.last = performance.now();
      this.acc = 0;
    }
  }

  destroy() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  pressJump() {
    this.input.jump = true;
    this.jumpBuf = 0.12;
  }

  releaseJump() {
    this.input.jump = false;
  }

  private emitHud() {
    this.ev.onHud({
      lives: this.lives,
      score: this.score,
      fabrics: this.fabrics,
      totalFabrics: this.level.coins.length,
      samples: this.samples,
      shield: this.shield,
    });
  }

  private addScore(n: number, x: number, y: number, text?: string, color = '#fff6c2') {
    this.score += n;
    this.popups.push({ x, y, text: text ?? `+${n}`, t: 0, color });
  }

  private respawn(first = false) {
    this.px = first ? 80 : this.cpX;
    this.py = GROUND_Y - PH - 2;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.invuln = first ? 0 : 1.6;
    this.freeze = first ? 0 : 0.45;
    this.cam = clampN(this.px - this.viewW * 0.38, 0, Math.max(0, this.level.width - this.viewW));
  }

  private die() {
    if (this.over) return;
    this.lives -= 1;
    this.deaths += 1;
    this.shield = false;
    this.ev.onSfx('hurt');
    this.setMood('sad');
    this.emitHud();
    if (this.lives <= 0) {
      this.over = true;
      this.ev.onGameOver();
      return;
    }
    this.respawn();
  }

  private hurt() {
    if (this.invuln > 0 || this.freeze > 0 || this.flagT >= 0) return;
    if (this.shield) {
      this.shield = false;
      this.invuln = 1.6;
      this.vy = -420;
      this.vx = -this.facing * 180;
      this.ev.onSfx('hurt');
      this.popups.push({ x: this.px, y: this.py - 10, text: 'الختم حماك!', t: 0, color: '#9ff5d5' });
      this.emitHud();
      return;
    }
    this.die();
  }

  private setMood(m: 'happy' | 'sad') {
    this.ev.onMood(m);
    this.moodT = m === 'sad' ? 1.3 : 0;
  }

  showBanner(text: string) {
    this.banner = { text, t: 0 };
  }

  private overlap(ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  private pointSolid(x: number, y: number) {
    for (const b of this.near) if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return true;
    return false;
  }

  private activate(b: Block) {
    b.bump = 1;
    if (b.kind !== 'q' || b.used) {
      this.ev.onSfx('bump');
      return;
    }
    b.used = true;
    const kind = b.content === 'stamp' && !this.shield ? 'stamp' : 'sample';
    this.level.items.push({ x: b.x + b.w / 2 - 12, y: b.y, baseY: b.y - 34, kind, got: false, t: 0 });
    this.ev.onSfx('item');
  }

  // ── التحديث ──
  private update(dt: number) {
    const L = this.level;
    this.time += dt;
    if (this.invuln > 0) this.invuln -= dt;
    if (this.moodT > 0) {
      this.moodT -= dt;
      if (this.moodT <= 0) this.ev.onMood('happy');
    }

    const winL = this.cam - 240;
    const winR = this.cam + this.viewW + 240;
    this.near = L.blocks.filter((b) => b.x + b.w > winL && b.x < winR);
    for (const b of L.blocks) if (b.bump > 0) b.bump = Math.max(0, b.bump - dt * 6);

    for (const p of this.popups) p.t += dt;
    this.popups = this.popups.filter((p) => p.t < 1.2);
    if (this.banner) {
      this.banner.t += dt;
      if (this.banner.t > 2.6) this.banner = null;
    }

    // وقفة قصيرة بعد الموت / راية النهاية
    if (this.flagT >= 0) {
      this.flagT += dt;
      this.vx *= 0.9;
      if (this.flagT > 1.1 && !this.over) {
        this.over = true;
        this.ev.onLevelComplete({
          fabrics: this.fabrics,
          totalFabrics: L.coins.length,
          samples: this.samples,
          deaths: this.deaths,
          score: this.score,
          lives: this.lives,
        });
      }
    }
    if (this.freeze > 0) {
      this.freeze -= dt;
      this.updateChar();
      return;
    }

    // حركة أفقية
    const dir = this.flagT >= 0 ? 0 : (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    const acc = this.onGround ? ACC : ACC * 0.65;
    if (dir !== 0) {
      this.vx = clampN(this.vx + dir * acc * dt, -RUN, RUN);
      this.facing = dir;
    } else {
      const f = (this.onGround ? FRIC : FRIC * 0.15) * dt;
      this.vx = Math.abs(this.vx) <= f ? 0 : this.vx - Math.sign(this.vx) * f;
    }

    // قفز (coyote + buffer + قفزة قصيرة عند ترك الزرار)
    this.coyote = this.onGround ? 0.1 : this.coyote - dt;
    this.jumpBuf -= dt;
    if (this.jumpBuf > 0 && this.coyote > 0 && this.flagT < 0) {
      this.vy = -JUMP_V;
      this.coyote = 0;
      this.jumpBuf = 0;
      this.onGround = false;
      this.ev.onSfx('jump');
    }
    this.vy += GRAV * dt;
    if (this.vy < 0 && !this.input.jump) this.vy += GRAV * 1.6 * dt;
    this.vy = Math.min(this.vy, MAX_FALL);

    // X
    this.px += this.vx * dt;
    this.px = clampN(this.px, 0, L.width - PW);
    for (const b of this.near) {
      if (this.overlap(this.px, this.py, PW, PH, b.x, b.y, b.w, b.h)) {
        if (this.vx > 0) this.px = b.x - PW;
        else if (this.vx < 0) this.px = b.x + b.w;
        else this.px = this.px + PW / 2 < b.x + b.w / 2 ? b.x - PW : b.x + b.w;
        this.vx = 0;
      }
    }
    // Y
    this.py += this.vy * dt;
    this.onGround = false;
    for (const b of this.near) {
      if (this.overlap(this.px, this.py, PW, PH, b.x, b.y, b.w, b.h)) {
        if (this.vy >= 0) {
          this.py = b.y - PH;
          this.onGround = true;
        } else {
          this.py = b.y + b.h;
          this.activate(b);
        }
        this.vy = 0;
      }
    }
    if (this.py > VIEW_H + 110) {
      this.die();
      this.updateChar();
      return;
    }

    // نقاط الحفظ
    for (const c of L.checkpoints) {
      if (!c.reached && this.px > c.x) {
        c.reached = true;
        this.cpX = c.x;
        this.ev.onSfx('checkpoint');
        this.showBanner('نقطة حفظ ✔');
      }
    }

    // أقمشة
    for (const c of L.coins) {
      if (!c.got && Math.abs(c.x - (this.px + PW / 2)) < 20 && Math.abs(c.y - (this.py + PH / 2)) < 30) {
        c.got = true;
        this.fabrics += 1;
        this.score += 10;
        this.ev.onSfx('coin');
        this.emitHud();
      }
    }
    // عناصر الكتل
    for (const it of L.items) {
      if (it.got) continue;
      it.t += dt;
      it.y = it.t < 0.25 ? it.y + (it.baseY - it.y) * Math.min(1, dt * 14) : it.baseY + Math.sin(this.time * 4) * 2;
      if (this.overlap(this.px, this.py, PW, PH, it.x, it.y, 24, 28)) {
        it.got = true;
        if (it.kind === 'sample') {
          this.samples += 1;
          this.addScore(200, it.x, it.y, '+200 عينة');
        } else {
          this.shield = true;
          this.addScore(100, it.x, it.y, 'ختم الجودة 🛡️', '#9ff5d5');
        }
        this.ev.onSfx('item');
        this.emitHud();
      }
    }

    // الأعداء
    for (const e of L.enemies) {
      if (e.dead) {
        e.t += dt;
        continue;
      }
      if (e.x > winR + 200 || e.x + e.w < winL - 400) continue;
      e.vy = Math.min(e.vy + GRAV * dt, MAX_FALL);
      e.x += e.vx * dt;
      for (const b of this.near) {
        if (this.overlap(e.x, e.y, e.w, e.h, b.x, b.y, b.w, b.h)) {
          e.x = e.vx > 0 ? b.x - e.w : b.x + b.w;
          e.vx = -e.vx;
        }
      }
      e.y += e.vy * dt;
      e.onGround = false;
      for (const b of this.near) {
        if (this.overlap(e.x, e.y, e.w, e.h, b.x, b.y, b.w, b.h)) {
          if (e.vy >= 0) {
            e.y = b.y - e.h;
            e.onGround = true;
          } else e.y = b.y + b.h;
          e.vy = 0;
        }
      }
      if (e.onGround) {
        const frontX = e.vx > 0 ? e.x + e.w + 3 : e.x - 3;
        if (!this.pointSolid(frontX, e.y + e.h + 6)) e.vx = -e.vx;
      }
      if (e.y > VIEW_H + 100) e.dead = true;

      // تصادم مع اللاعب
      if (this.flagT < 0 && this.overlap(this.px, this.py, PW, PH, e.x, e.y, e.w, e.h)) {
        const falling = this.vy > 60;
        const fromAbove = this.py + PH - e.y < 22;
        if (falling && fromAbove) {
          e.dead = true;
          e.t = 0;
          this.vy = -(this.input.jump ? 600 : 420);
          this.addScore(100, e.x, e.y - 8, '+100');
          this.ev.onSfx('stomp');
          this.showBanner(`${e.type.label}: ${e.type.tip}`);
          this.emitHud();
        } else {
          this.hurt();
        }
      }
    }
    L.enemies = L.enemies.filter((e) => !(e.dead && e.t > 0.5));

    // الراية
    if (this.flagT < 0 && this.px + PW > L.flagX) {
      this.flagT = 0;
      this.score += 300;
      this.ev.onSfx('flag');
      this.emitHud();
    }

    // الكاميرا
    const targetCam = clampN(this.px - this.viewW * 0.38, 0, Math.max(0, L.width - this.viewW));
    this.cam += (targetCam - this.cam) * Math.min(1, dt * 9);

    const w = this.onGround && Math.abs(this.vx) > 40;
    if (w !== this.walking) {
      this.walking = w;
      this.ev.onWalking(w);
    }
    this.updateChar();
  }

  private updateChar() {
    const el = this.charEl;
    if (!el) return;
    const k = this.k;
    const x = (this.px - this.cam + PW / 2 - CHAR_W / 2) * k + this.offX;
    const y = (this.py + PH - CHAR_H + 3) * k + this.offY;
    const bob = this.onGround && Math.abs(this.vx) > 40 ? Math.sin(this.time * 18) * 1.5 * k : 0;
    const tilt = this.onGround ? clampN(this.vx / RUN, -1, 1) * 3 : clampN(this.vy / 900, -1, 1) * -4 * this.facing;
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${(y + bob).toFixed(1)}px, 0) scaleX(${this.facing}) rotate(${tilt.toFixed(1)}deg)`;
    const blink = this.invuln > 0 && Math.floor(this.time * 14) % 2 === 0;
    el.style.opacity = this.freeze > 0 ? '0.35' : blink ? '0.45' : '1';
    el.style.filter = this.shield ? 'drop-shadow(0 0 6px #6df7c9)' : '';
  }

  // ── الرسم ──
  private txt(t: string, x: number, y: number, size: number, color = '#fff', stroke = 'rgba(0,0,0,.55)') {
    const c = this.ctx;
    c.font = `800 ${size}px Cairo, Tahoma, sans-serif`;
    c.textAlign = 'center';
    c.lineWidth = 3;
    c.strokeStyle = stroke;
    c.lineJoin = 'round';
    c.strokeText(t, x, y);
    c.fillStyle = color;
    c.fillText(t, x, y);
  }

  draw() {
    if (!this.level) return;
    const c = this.ctx;
    const L = this.level;
    const T = L.theme;
    const s = this.canvas.height / VIEW_H;
    c.setTransform(s, 0, 0, s, 0, 0);
    const cam = this.cam;

    // سما
    const g = c.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, T.sky0);
    g.addColorStop(1, T.sky1);
    c.fillStyle = g;
    c.fillRect(0, 0, this.viewW, VIEW_H);

    // شمس/قمر
    c.fillStyle = T.sun;
    c.globalAlpha = 0.9;
    c.beginPath();
    c.arc(640 - cam * 0.02, 82, 34, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 1;
    if (T.night) {
      c.fillStyle = 'rgba(255,255,255,.8)';
      for (let i = 0; i < 26; i++) c.fillRect(mod(i * 97 - cam * 0.05, this.viewW), (i * 53) % 190, 2, 2);
    }

    // سحب
    c.fillStyle = T.night ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.75)';
    for (let i = 0; i < 6; i++) {
      const cx = mod(i * 330 - cam * 0.15, 1900) - 200;
      const cy = 50 + ((i * 37) % 70);
      c.beginPath();
      c.arc(cx, cy, 20, 0, Math.PI * 2);
      c.arc(cx + 24, cy - 8, 26, 0, Math.PI * 2);
      c.arc(cx + 52, cy, 20, 0, Math.PI * 2);
      c.fill();
    }

    // أفق المصنع (مداخن)
    c.fillStyle = T.skyline;
    const bl: [number, number, number][] = [[90, 120, 1], [60, 80, 0], [110, 150, 1], [70, 100, 0], [100, 130, 0], [80, 90, 1]];
    const P = bl.reduce((a, b) => a + b[0], 0) + bl.length * 14;
    let bx = -mod(cam * 0.3, P);
    while (bx < this.viewW) {
      for (const [w, h, ch] of bl) {
        c.fillRect(bx, GROUND_Y - h, w, h + 10);
        if (ch) c.fillRect(bx + w * 0.7, GROUND_Y - h - 34, 12, 36);
        bx += w + 14;
      }
    }

    // تلال
    for (let layer = 0; layer < 2; layer++) {
      c.fillStyle = layer ? T.hill2 : T.hill;
      const sp = layer ? 0.55 : 0.4;
      c.beginPath();
      c.moveTo(0, VIEW_H);
      for (let x = 0; x <= this.viewW + 20; x += 20) {
        const wx = x + cam * sp;
        c.lineTo(x, GROUND_Y - 30 - layer * 8 - (Math.sin(wx / (110 + layer * 40) + layer * 2) * 26 + 26));
      }
      c.lineTo(this.viewW + 20, VIEW_H);
      c.closePath();
      c.fill();
    }

    // هاوية (توهّج أحمر تحت الفجوات)
    const lava = c.createLinearGradient(0, VIEW_H - 40, 0, VIEW_H);
    lava.addColorStop(0, 'rgba(255,80,40,0)');
    lava.addColorStop(1, 'rgba(255,90,40,.75)');
    c.fillStyle = lava;
    c.fillRect(0, VIEW_H - 40, this.viewW, 40);

    c.save();
    c.translate(-Math.round(cam), 0);
    const vl = cam - 60;
    const vr = cam + this.viewW + 60;

    // كتل
    for (const b of L.blocks) {
      if (b.x + b.w < vl || b.x > vr) continue;
      this.drawBlock(b, T);
    }

    // نقط الحفظ + الراية
    for (const cp of L.checkpoints) {
      if (cp.x < vl || cp.x > vr) continue;
      c.fillStyle = '#e8e8f0';
      c.fillRect(cp.x, GROUND_Y - 90, 4, 90);
      c.fillStyle = cp.reached ? '#3ddc84' : '#ff6b6b';
      c.beginPath();
      c.moveTo(cp.x + 4, GROUND_Y - 88);
      c.lineTo(cp.x + 34, GROUND_Y - 76);
      c.lineTo(cp.x + 4, GROUND_Y - 64);
      c.fill();
    }
    if (L.flagX > vl && L.flagX < vr) {
      const fx = L.flagX;
      c.fillStyle = '#dfe3ee';
      c.fillRect(fx, GROUND_Y - 220, 6, 220);
      c.fillStyle = '#ffd36b';
      c.beginPath();
      c.arc(fx + 3, GROUND_Y - 224, 7, 0, Math.PI * 2);
      c.fill();
      const drop = this.flagT >= 0 ? Math.min(1, this.flagT / 0.9) * 140 : 0;
      c.fillStyle = '#22c55e';
      c.beginPath();
      c.moveTo(fx + 6, GROUND_Y - 214 + drop);
      c.lineTo(fx + 66, GROUND_Y - 190 + drop);
      c.lineTo(fx + 6, GROUND_Y - 166 + drop);
      c.fill();
      this.txt('✔', fx + 30, GROUND_Y - 185 + drop, 16);
      c.fillStyle = '#6b7280';
      c.fillRect(fx - 14, GROUND_Y - 16, 34, 16);
    }

    // أقمشة
    for (const co of L.coins) {
      if (co.got || co.x < vl || co.x > vr) continue;
      const sx = Math.abs(Math.cos(this.time * 3 + co.x * 0.02));
      const col = ['#ff6b8b', '#4aa3ff', '#7be0a1', '#ffd36b', '#c084fc'][co.c];
      c.save();
      c.translate(co.x, co.y + Math.sin(this.time * 4 + co.x) * 2);
      c.scale(0.35 + sx * 0.65, 1);
      c.fillStyle = col;
      c.beginPath();
      c.arc(0, 0, 10, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = 'rgba(0,0,0,.35)';
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(0, 0, 6, 0, Math.PI * 1.6);
      c.stroke();
      c.fillStyle = 'rgba(255,255,255,.55)';
      c.fillRect(-3, -9, 3, 5);
      c.restore();
    }

    // عناصر الكتل
    for (const it of L.items) {
      if (it.got) continue;
      if (it.kind === 'sample') {
        c.fillStyle = '#ffd36b';
        c.fillRect(it.x, it.y, 24, 28);
        c.fillStyle = '#c2851c';
        for (let i = 0; i < 4; i++) c.fillRect(it.x + 3, it.y + 5 + i * 6, 18, 2);
        c.fillStyle = '#fff';
        c.beginPath();
        c.moveTo(it.x, it.y);
        for (let i = 0; i <= 4; i++) c.lineTo(it.x + i * 6, it.y + (i % 2 ? 4 : 0));
        c.lineTo(it.x + 24, it.y);
        c.fill();
      } else {
        c.fillStyle = '#34d399';
        c.beginPath();
        c.arc(it.x + 12, it.y + 14, 13, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = '#fff';
        c.lineWidth = 2;
        c.stroke();
        this.txt('✓', it.x + 12, it.y + 20, 16);
      }
    }

    // أعداء
    for (const e of L.enemies) {
      if (e.x < vl - 40 || e.x > vr + 40) continue;
      this.drawEnemy(e);
    }

    // نصوص صاعدة
    for (const p of this.popups) {
      c.globalAlpha = 1 - p.t / 1.2;
      this.txt(p.text, p.x + 12, p.y - p.t * 40, 14, p.color);
    }
    c.globalAlpha = 1;
    c.restore();

    // شريط الدرس
    if (this.banner) {
      const a = this.banner.t < 0.2 ? this.banner.t / 0.2 : this.banner.t > 2.2 ? Math.max(0, (2.6 - this.banner.t) / 0.4) : 1;
      c.globalAlpha = a;
      c.fillStyle = 'rgba(10,6,32,.82)';
      const w = Math.min(this.viewW - 40, 40 + this.banner.text.length * 9.2);
      c.beginPath();
      c.roundRect(this.viewW / 2 - w / 2, 58, w, 36, 12);
      c.fill();
      c.strokeStyle = 'rgba(255,211,107,.7)';
      c.lineWidth = 1.5;
      c.stroke();
      this.txt(this.banner.text, this.viewW / 2, 82, 15, '#ffe9a8', 'transparent');
      c.globalAlpha = 1;
    }
  }

  private drawBlock(b: Block, T: LevelTheme) {
    const c = this.ctx;
    const oy = -Math.sin(b.bump * Math.PI) * 8;
    if (b.kind === 'ground') {
      c.fillStyle = T.ground;
      c.fillRect(b.x, b.y, b.w, b.h);
      c.fillStyle = T.groundTop;
      c.fillRect(b.x, b.y, b.w, 12);
      c.fillStyle = T.groundDark;
      const x0 = Math.max(b.x, this.cam - 60);
      const x1 = Math.min(b.x + b.w, this.cam + this.viewW + 60);
      for (let x = Math.floor(x0 / TILE) * TILE; x < x1; x += TILE) {
        c.fillRect(x + 8, b.y + 26, 8, 6);
        c.fillRect(x + 26, b.y + 44, 8, 6);
      }
      return;
    }
    if (b.kind === 'pipe') {
      c.fillStyle = '#2fb344';
      c.fillRect(b.x + 4, b.y + 18, b.w - 8, b.h - 18);
      c.fillStyle = '#25913a';
      c.fillRect(b.x + b.w - 16, b.y + 18, 8, b.h - 18);
      c.fillStyle = '#3ed159';
      c.fillRect(b.x, b.y, b.w, 20);
      c.fillStyle = '#25913a';
      c.fillRect(b.x + b.w - 10, b.y, 10, 20);
      c.fillStyle = 'rgba(255,255,255,.35)';
      c.fillRect(b.x + 8, b.y + 3, 6, 14);
      return;
    }
    for (let ty = 0; ty < b.h; ty += TILE) {
      for (let tx = 0; tx < b.w; tx += TILE) {
        const x = b.x + tx;
        const y = b.y + ty + oy;
        if (b.kind === 'q') {
          c.fillStyle = b.used ? '#7a5a3a' : '#ffc233';
          c.fillRect(x, y, TILE, TILE);
          c.strokeStyle = b.used ? '#4e3a25' : '#b87a00';
          c.lineWidth = 2;
          c.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
          if (!b.used) this.txt('؟', x + TILE / 2, y + 29, 24, '#fff', '#a86a00');
        } else {
          c.fillStyle = b.kind === 'step' ? T.groundDark : T.brick;
          c.fillRect(x, y, TILE, TILE);
          c.strokeStyle = b.kind === 'step' ? 'rgba(0,0,0,.35)' : T.brickDark;
          c.lineWidth = 2;
          c.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
          c.beginPath();
          c.moveTo(x, y + TILE / 2);
          c.lineTo(x + TILE, y + TILE / 2);
          c.moveTo(x + TILE / 2, y);
          c.lineTo(x + TILE / 2, y + TILE / 2);
          c.stroke();
        }
      }
    }
  }

  private drawEnemy(e: Enemy) {
    const c = this.ctx;
    if (e.dead) {
      c.globalAlpha = Math.max(0, 1 - e.t / 0.5);
      c.fillStyle = e.type.color;
      c.fillRect(e.x - 2, e.y + e.h - 8, e.w + 4, 8);
      c.globalAlpha = 1;
      return;
    }
    const step = Math.sin(this.time * 10 + e.x * 0.05) * 3;
    // رجلين
    c.fillStyle = '#2a1a14';
    c.beginPath();
    c.ellipse(e.x + 9 + step, e.y + e.h, 8, 4, 0, 0, Math.PI * 2);
    c.ellipse(e.x + e.w - 9 - step, e.y + e.h, 8, 4, 0, 0, Math.PI * 2);
    c.fill();
    // جسم
    c.fillStyle = e.type.color;
    c.beginPath();
    c.roundRect(e.x, e.y, e.w, e.h - 2, [14, 14, 6, 6]);
    c.fill();
    c.strokeStyle = 'rgba(0,0,0,.4)';
    c.lineWidth = 2;
    c.stroke();
    // عيون غاضبة
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(e.x + 11, e.y + 11, 5, 0, Math.PI * 2);
    c.arc(e.x + e.w - 11, e.y + 11, 5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#111';
    const look = e.vx > 0 ? 1.5 : -1.5;
    c.beginPath();
    c.arc(e.x + 11 + look, e.y + 12, 2.4, 0, Math.PI * 2);
    c.arc(e.x + e.w - 11 + look, e.y + 12, 2.4, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#111';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(e.x + 5, e.y + 4);
    c.lineTo(e.x + 16, e.y + 8);
    c.moveTo(e.x + e.w - 5, e.y + 4);
    c.lineTo(e.x + e.w - 16, e.y + 8);
    c.stroke();
    c.font = '15px sans-serif';
    c.textAlign = 'center';
    c.fillStyle = '#fff';
    c.fillText(e.type.emoji, e.x + e.w / 2, e.y + e.h - 6);
    // اسم الفخ لما يقرّب
    const d = e.x - (this.px + PW);
    if (d < 360 && d > -120) this.txt(e.type.label, e.x + e.w / 2, e.y - 8, 11, '#fff');
  }
}
