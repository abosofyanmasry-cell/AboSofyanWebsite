// ============================================================
// زخارف الصفحة الرئيسية (ثيم مجتهد وأميرة + الملابس) — مكوّن سيرفر
// SVG فقط بدون صور خارجية، ومخفي عن قارئات الشاشة.
// ============================================================

type P = { className?: string };

const Shirt = ({ className }: P) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <path d="M17 6 4 14l5 8 5-3v23h20V19l5 3 5-8-13-8c-1 4-5 6-7 6s-6-2-7-6Z" />
  </svg>
);
const Hanger = ({ className }: P) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <path d="M24 17v4L5 35c-2 1.5-1 3 1 3h36c2 0 3-1.5 1-3L24 21" />
    <path d="M24 17c0-3 4-3.5 4-7a4 4 0 1 0-8 0" fill="none" />
  </svg>
);
const Button = ({ className }: P) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <circle cx="24" cy="24" r="19" />
    <circle cx="24" cy="24" r="12" fill="none" />
    <circle cx="19.5" cy="19.5" r="2" fill="#2e2744" />
    <circle cx="28.5" cy="19.5" r="2" fill="#2e2744" />
    <circle cx="19.5" cy="28.5" r="2" fill="#2e2744" />
    <circle cx="28.5" cy="28.5" r="2" fill="#2e2744" />
  </svg>
);
const Scissors = ({ className }: P) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <path d="M17 17 43 31M17 31 43 17" fill="none" strokeWidth="3.5" />
    <circle cx="11" cy="13" r="6" />
    <circle cx="11" cy="35" r="6" />
  </svg>
);
const Tag = ({ className }: P) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <path d="M4 26 26 4h18v18L22 44Z" />
    <circle cx="35" cy="13" r="3" fill="#2e2744" />
  </svg>
);
const Sparkle = ({ className }: P) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <path d="M24 2c2 14 8 20 22 22-14 2-20 8-22 22-2-14-8-20-22-22C16 22 22 16 24 2Z" />
  </svg>
);

const Spool = ({ className }: P) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <path d="M12 6h24v6H12zM12 36h24v6H12z" />
    <path d="M15 12h18v24H15z" fill="none" />
    <path d="M15 17h18M15 22h18M15 27h18M15 32h18" fill="none" strokeWidth="2.2" />
  </svg>
);
const Heart = ({ className }: P) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <path d="M24 42S5 30 5 16.5C5 10 10 6 15.5 6c3.6 0 6.6 1.9 8.5 5 1.9-3.1 4.9-5 8.5-5C38 6 43 10 43 16.5 43 30 24 42 24 42Z" />
  </svg>
);
const Needle = ({ className }: P) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <path d="M8 40 40 8l2 2L10 42Z" />
    <ellipse cx="38" cy="10" rx="2.6" ry="5.5" transform="rotate(45 38 10)" fill="none" />
    <path d="M6 44c6-1 10 3 14 0" fill="none" strokeWidth="2.4" />
  </svg>
);
const Zigzag = ({ className }: P) => (
  <svg viewBox="0 0 96 24" className={className} aria-hidden="true">
    <path d="M3 18 15 6l12 12L39 6l12 12L63 6l12 12L87 6l6 6" fill="none" strokeWidth="4" />
  </svg>
);

/** قطع ملابس وأدوات خياطة عائمة خلف الهيرو */
export function MjDecor() {
  return (
    <div className="mj-decor" aria-hidden="true">
      <Shirt className="mj-s mj-s-yellow mj-bob mj-pos-a" />
      <Sparkle className="mj-s mj-s-pink mj-bob-2 mj-pos-b" />
      <Hanger className="mj-s mj-s-lilac mj-bob-3 mj-pos-c" />
      <Button className="mj-s mj-s-pink mj-bob-2 mj-pos-d" />
      <Scissors className="mj-s mj-s-yellow mj-bob mj-pos-e" />
      <Tag className="mj-s mj-s-lilac mj-bob-3 mj-pos-f" />
      <Spool className="mj-s mj-s-pink mj-bob mj-pos-g" />
      <Heart className="mj-s mj-s-yellow mj-bob-2 mj-pos-h" />
      <Needle className="mj-s mj-s-lilac mj-bob-3 mj-pos-i" />
      <Zigzag className="mj-s mj-s-nofill mj-bob-2 mj-pos-j" />
    </div>
  );
}

const TAPE_WORDS = ['ابنِ براندك', 'قصّ • خيّط • بِع', 'خامات وتصنيع', 'هوية بصرية', 'تسويق يبيع', 'ابدأ صح'];

function TapeSet({ hidden }: { hidden?: boolean }) {
  return (
    <div className="mj-tape-set" aria-hidden={hidden || undefined}>
      {TAPE_WORDS.map((w) => (
        <span key={w} className="mj-tape-item">
          {w}
          <svg viewBox="0 0 48 48" className="mj-tape-btn" aria-hidden="true">
            <circle cx="24" cy="24" r="19" />
            <circle cx="19.5" cy="19.5" r="2" fill="#2e2744" />
            <circle cx="28.5" cy="19.5" r="2" fill="#2e2744" />
            <circle cx="19.5" cy="28.5" r="2" fill="#2e2744" />
            <circle cx="28.5" cy="28.5" r="2" fill="#2e2744" />
          </svg>
        </span>
      ))}
    </div>
  );
}

/** شريط قياس متحرك يفصل الهيرو عمّا بعده */
export function MjTape() {
  return (
    <div className="mj-tape" role="presentation">
      <div className="mj-tape-track">
        <TapeSet />
        <TapeSet hidden />
        <TapeSet hidden />
        <TapeSet hidden />
        <TapeSet hidden />
        <TapeSet hidden />
      </div>
    </div>
  );
}
