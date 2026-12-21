// ============================================================
// OccasionDecor — زخارف المناسبات (رمضان / عيد الفطر / عيد الأضحى)
// تظهر فقط أثناء فترة المناسبة، فوق الثيم الأساسي دون تغيير ألوانه:
//   • OccasionHeaderDecor : زخارف معلّقة تحت الهيدر (تتلاشى عند التمرير)
//   • OccasionFooterBand  : أفق مساجد/إضاءات يعلو الفوتر
//   • OccasionHeroDecor   : زخارف خلفية خفيفة في الهيرو
//   • OccasionGreeting    : عبارة التهنئة
//   • OccasionOrnament    : أيقونة صغيرة في فواصل عناوين الأقسام
// الألوان من متغيرات --occ-* (انظر app/occasions.css).
// ============================================================

'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import type { OccasionType } from '@/lib/occasions';
import { useOccasion } from './OccasionProvider';

/** صفحات لا نضع فيها زخارف حتى لا تشتّت (الدردشة، المشاهدة، الإدارة) */
function useDecorAllowed(): boolean {
  const pathname = usePathname() || '';
  if (pathname === '/chat' || pathname.startsWith('/chat/')) return false;
  if (pathname.startsWith('/admin')) return false;
  if (/^\/courses\/[^/]+\/watch/.test(pathname)) return false;
  return true;
}

function useType(): OccasionType | null {
  const { active, meta } = useOccasion();
  return active && meta ? meta.id : null;
}

// ─── أشكال أساسية ────────────────────────────────────────────

const GOLD = 'var(--occ-gold)';

function Crescent({ size = 28, className, style }: { size?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} className={className} style={style} aria-hidden="true">
      <path d="M24 4a16 16 0 1 0 12 26A13 13 0 0 1 24 4z" fill={GOLD} />
      <path d="m31 9 1.6 3.4 3.7.5-2.7 2.6.7 3.7-3.3-1.8-3.3 1.8.7-3.7-2.7-2.6 3.7-.5z" fill={GOLD} />
    </svg>
  );
}

function Star8({ size = 24, className, style, color = GOLD }: { size?: number; className?: string; style?: React.CSSProperties; color?: string }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} className={className} style={style} aria-hidden="true">
      <g fill={color} fillOpacity="0.9">
        <rect x="8" y="8" width="24" height="24" rx="1.5" />
        <rect x="8" y="8" width="24" height="24" rx="1.5" transform="rotate(45 20 20)" />
      </g>
      <circle cx="20" cy="20" r="4.5" fill="var(--occ-2)" />
    </svg>
  );
}

function Sparkle({ size = 16, className, style, color = GOLD }: { size?: number; className?: string; style?: React.CSSProperties; color?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} style={style} aria-hidden="true">
      <path d="M12 0c.8 6.5 3.5 10.2 12 12-8.5 1.8-11.2 5.5-12 12-.8-6.5-3.5-10.2-12-12C8.5 10.2 11.2 6.5 12 0z" fill={color} />
    </svg>
  );
}

function Lantern({ height = 90, className, style }: { height?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 40 96" height={height} width={(height * 40) / 96} className={className} style={style} aria-hidden="true">
      <line x1="20" y1="0" x2="20" y2="16" stroke={GOLD} strokeWidth="1.4" />
      <path d="M20 14c-3.500 0-5.500 2-5.500 4.500h11C25.500 16 23.500 14 20 14z" fill={GOLD} />
      <path d="M12 24h16l-2 6H14z" fill={GOLD} />
      <path d="M14 30h12c3.500 6.500 4.500 14.500 0 26H14c-4.500-11.500-3.500-19.500 0-26z" fill="var(--occ-2)" fillOpacity="0.55" stroke={GOLD} strokeWidth="1.2" />
      <path d="M20 31v24M16.500 33c-1.500 7-1.500 14 .2 21M23.500 33c1.500 7 1.500 14-.2 21" stroke={GOLD} strokeOpacity="0.55" strokeWidth="1" fill="none" />
      <path d="M14 56h12l2.500 5h-17z" fill={GOLD} />
      <path d="M20 61v9" stroke={GOLD} strokeWidth="1.4" />
      <circle cx="20" cy="74" r="3" fill={GOLD} />
    </svg>
  );
}

function HangingStar({ drop = 40, size = 30, className, style }: { drop?: number; size?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={className} style={style}>
      <div className="mx-auto w-px" style={{ height: drop, background: GOLD, opacity: 0.8 }} />
      <Star8 size={size} />
    </div>
  );
}

// ─── زخارف الهيدر ────────────────────────────────────────────

function Bunting({ colors }: { colors: string[] }) {
  // حبل بقوس خفيف عليه رايات مثلثة (قوس تربيعي: y = 6 + 64·t·(1−t))
  const flags = Array.from({ length: 8 }, (_, i) => {
    const t = (i + 0.5) / 8;
    const x = 400 * t;
    const y = 6 + 64 * t * (1 - t);
    return { x, y, color: colors[i % colors.length] };
  });
  return (
    <svg viewBox="0 0 400 58" preserveAspectRatio="none" className="h-[46px] w-full md:h-[58px]" aria-hidden="true">
      <path d="M0 6Q200 38 400 6" fill="none" stroke={GOLD} strokeWidth="1.5" />
      {flags.map((f, i) => (
        <polygon key={i} points={`${f.x - 15},${f.y} ${f.x + 15},${f.y} ${f.x},${f.y + 24}`} fill={f.color} fillOpacity="0.92" />
      ))}
    </svg>
  );
}

function Balloon({ color, height = 90, className, style }: { color: string; height?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 40 100" height={height} width={(height * 40) / 100} className={className} style={style} aria-hidden="true">
      <ellipse cx="20" cy="22" rx="16" ry="20" fill={color} />
      <ellipse cx="14" cy="15" rx="4" ry="6" fill="#fff" fillOpacity="0.35" />
      <path d="M17 42h6l-3 5z" fill={color} />
      <path d="M20 47c-4 10 4 18 0 28s2 16 0 25" fill="none" stroke={GOLD} strokeWidth="1.2" />
    </svg>
  );
}

export function OccasionHeaderDecor() {
  const type = useType();
  const allowed = useDecorAllowed();
  const [atTop, setAtTop] = useState(true);

  useEffect(() => {
    const onScroll = () => setAtTop(window.scrollY < 360);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!type || !allowed) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-[calc(64px+var(--promo-h,0px))] z-[299] h-[210px] overflow-hidden transition-opacity duration-500 md:top-[calc(72px+var(--promo-h,0px))]"
      style={{ opacity: atTop ? 1 : 0 }}
    >
      {type === 'ramadan' && (
        <>
          {/* حبل ذهبي متدلٍّ بين الفوانيس */}
          <svg className="absolute inset-x-0 top-0 h-[26px] w-full" preserveAspectRatio="none" viewBox="0 0 400 26">
            <path d="M0 2Q50 22 100 2T200 2T300 2T400 2" fill="none" stroke={GOLD} strokeWidth="1.4" strokeOpacity="0.8" vectorEffect="non-scaling-stroke" />
          </svg>
          <Lantern height={120} className="occ-swing absolute top-0 left-[2%]" />
          <Lantern height={84} className="occ-swing absolute top-0 left-[11%]" style={{ animationDelay: '-1.2s' }} />
          <Lantern height={104} className="occ-swing absolute top-0 left-[20%] hidden sm:block" style={{ animationDelay: '-2.4s' }} />
          <Lantern height={72} className="occ-swing absolute top-0 left-[30%] hidden lg:block" style={{ animationDelay: '-0.4s' }} />
          <Lantern height={78} className="occ-swing absolute top-0 right-[30%] hidden lg:block" style={{ animationDelay: '-1.9s' }} />
          <Lantern height={108} className="occ-swing absolute top-0 right-[20%] hidden sm:block" style={{ animationDelay: '-2.9s' }} />
          <Lantern height={88} className="occ-swing absolute top-0 right-[11%]" style={{ animationDelay: '-0.8s' }} />
          <Lantern height={124} className="occ-swing absolute top-0 right-[2%]" style={{ animationDelay: '-1.6s' }} />
          <Crescent size={34} className="occ-twinkle absolute top-6 left-[40%] hidden lg:block" />
          <Crescent size={28} className="occ-twinkle absolute top-10 right-[41%] hidden lg:block" style={{ animationDelay: '-1.4s' }} />
          <Sparkle size={14} className="occ-twinkle absolute top-14 left-[36%] hidden md:block" />
          <Sparkle size={12} className="occ-twinkle absolute top-16 right-[36%] hidden md:block" style={{ animationDelay: '-2s' }} />
        </>
      )}

      {type === 'eid-fitr' && (
        <>
          <div className="occ-sway absolute inset-x-0 top-0 flex">
            <div className="flex-1"><Bunting colors={['var(--occ-gold)', '#EC5B93', '#22B8A6', '#F59E3B']} /></div>
            <div className="hidden flex-1 sm:block"><Bunting colors={['#22B8A6', 'var(--occ-gold)', '#EC5B93', '#8B7BE8']} /></div>
            <div className="hidden flex-1 lg:block"><Bunting colors={['#EC5B93', '#F59E3B', 'var(--occ-gold)', '#22B8A6']} /></div>
          </div>
          <div className="occ-sway absolute inset-x-0 top-[40px] hidden opacity-80 sm:flex" style={{ animationDelay: '-2s' }}>
            <div className="flex-1"><Bunting colors={['#8B7BE8', '#F59E3B', '#22B8A6', '#EC5B93']} /></div>
            <div className="flex-1"><Bunting colors={['var(--occ-gold)', '#22B8A6', '#EC5B93', '#F59E3B']} /></div>
          </div>
          <Balloon color="#EC5B93" height={120} className="occ-swing absolute top-[26px] left-[2%]" />
          <Balloon color="#22B8A6" height={92} className="occ-swing absolute top-[30px] left-[9%]" style={{ animationDelay: '-1.3s' }} />
          <Balloon color="#F59E3B" height={110} className="occ-swing absolute top-[26px] right-[2%]" style={{ animationDelay: '-0.7s' }} />
          <Balloon color="#8B7BE8" height={88} className="occ-swing absolute top-[32px] right-[9%]" style={{ animationDelay: '-2.2s' }} />
          <Balloon color="var(--occ-gold)" height={100} className="occ-swing absolute top-[30px] left-[17%] hidden md:block" style={{ animationDelay: '-1.9s' }} />
          <Balloon color="#EC5B93" height={96} className="occ-swing absolute top-[30px] right-[17%] hidden md:block" style={{ animationDelay: '-0.2s' }} />
        </>
      )}

      {type === 'eid-adha' && (
        <>
          <svg className="absolute inset-x-0 top-0 h-[26px] w-full" preserveAspectRatio="none" viewBox="0 0 400 26">
            <path d="M0 2Q50 22 100 2T200 2T300 2T400 2" fill="none" stroke={GOLD} strokeWidth="1.4" strokeOpacity="0.8" vectorEffect="non-scaling-stroke" />
          </svg>
          <HangingStar drop={46} size={40} className="occ-swing absolute top-0 left-[2%]" />
          <HangingStar drop={92} size={28} className="occ-swing absolute top-0 left-[10%]" style={{ animationDelay: '-1.1s' }} />
          <HangingStar drop={64} size={34} className="occ-swing absolute top-0 left-[18%] hidden sm:block" style={{ animationDelay: '-2.2s' }} />
          <Lantern height={96} className="occ-swing absolute top-0 left-[27%] hidden lg:block" style={{ animationDelay: '-0.6s' }} />
          <Lantern height={96} className="occ-swing absolute top-0 right-[27%] hidden lg:block" style={{ animationDelay: '-1.7s' }} />
          <HangingStar drop={70} size={32} className="occ-swing absolute top-0 right-[18%] hidden sm:block" style={{ animationDelay: '-0.3s' }} />
          <HangingStar drop={96} size={26} className="occ-swing absolute top-0 right-[10%]" style={{ animationDelay: '-1.9s' }} />
          <HangingStar drop={52} size={42} className="occ-swing absolute top-0 right-[2%]" style={{ animationDelay: '-0.9s' }} />
          <Crescent size={34} className="occ-twinkle absolute top-8 left-[44%] hidden lg:block" />
          <Crescent size={26} className="occ-twinkle absolute top-12 right-[45%] hidden lg:block" style={{ animationDelay: '-1.2s' }} />
        </>
      )}
    </div>
  );
}

// ─── جسيمات متساقطة على كامل الصفحة ──────────────────────────

const FITR_COLORS = ['#EC5B93', '#22B8A6', '#F59E3B', '#8B7BE8', 'var(--occ-gold)'];

export function OccasionAmbient() {
  const type = useType();
  const allowed = useDecorAllowed();
  if (!type || !allowed) return null;

  const items = Array.from({ length: 22 }, (_, i) => ({
    left: (i * 37 + 11) % 100,
    delay: -((i * 1.9) % 16),
    duration: 11 + ((i * 3) % 9),
    size: 11 + ((i * 5) % 14),
    mobile: i % 3 === 0,
  }));

  return (
    <div aria-hidden="true" className="occ-ambient pointer-events-none fixed inset-0 z-[40] overflow-hidden">
      {items.map((it, i) => (
        <span
          key={i}
          className={`occ-fall absolute top-0 ${it.mobile ? '' : 'hidden sm:block'}`}
          style={{ left: `${it.left}%`, animationDelay: `${it.delay}s`, animationDuration: `${it.duration}s` }}
        >
          {type === 'eid-fitr' ? (
            i % 2 === 0 ? (
              <Sparkle size={it.size} color={FITR_COLORS[i % FITR_COLORS.length]} />
            ) : (
              <span className="block rounded-[2px]" style={{ width: it.size * 0.55, height: it.size * 0.9, background: FITR_COLORS[i % FITR_COLORS.length], opacity: 0.9 }} />
            )
          ) : type === 'eid-adha' ? (
            i % 3 === 0 ? <Star8 size={it.size + 4} /> : <Sparkle size={it.size} />
          ) : i % 4 === 0 ? (
            <Crescent size={it.size + 8} />
          ) : (
            <Sparkle size={it.size} />
          )}
        </span>
      ))}
    </div>
  );
}

// ─── أفق الفوتر ──────────────────────────────────────────────

export function OccasionFooterBand() {
  const type = useType();
  const { meta } = useOccasion();
  if (!type || !meta) return null;

  const bulbColors = ['var(--occ-gold)', '#EC5B93', '#22B8A6', '#F59E3B'];

  return (
    <div aria-hidden="true" className="pointer-events-none relative -mb-px h-[120px] w-full overflow-hidden md:h-[150px]">
      {/* عبارة التهنئة وسط السماء */}
      <div className="occ-footer-greet absolute inset-x-0 top-[22px] text-center md:top-[30px]">{meta.greeting.split(' — ')[0]}</div>
      {/* سماء: عناصر حسب المناسبة */}
      {type === 'ramadan' && (
        <>
          <Crescent size={60} className="occ-twinkle absolute right-[9%] top-2" />
          <Crescent size={34} className="occ-twinkle absolute left-[10%] top-5 hidden sm:block" style={{ animationDelay: '-1s' }} />
          <Sparkle size={16} className="occ-twinkle absolute right-[34%] top-3" style={{ animationDelay: '-0.4s' }} />
          <Sparkle size={12} className="occ-twinkle absolute left-[30%] top-8 hidden sm:block" style={{ animationDelay: '-2.2s' }} />
          <Sparkle size={12} className="occ-twinkle absolute right-[22%] top-6" />
          <Sparkle size={10} className="occ-twinkle absolute left-[18%] top-4" style={{ animationDelay: '-1s' }} />
          <Sparkle size={14} className="occ-twinkle absolute left-[42%] top-2 hidden sm:block" style={{ animationDelay: '-2s' }} />
        </>
      )}
      {type === 'eid-adha' && (
        <>
          <Star8 size={44} className="occ-twinkle absolute right-[10%] top-3" />
          <Star8 size={30} className="occ-twinkle absolute left-[9%] top-4 hidden sm:block" style={{ animationDelay: '-0.5s' }} />
          <Sparkle size={14} className="occ-twinkle absolute right-[32%] top-4" />
          <Star8 size={16} className="occ-twinkle absolute left-[16%] top-5" style={{ animationDelay: '-1.3s' }} />
          <Crescent size={26} className="occ-twinkle absolute left-[44%] top-2 hidden sm:block" style={{ animationDelay: '-0.7s' }} />
        </>
      )}
      {type === 'eid-fitr' && (
        <>
        <Sparkle size={20} className="occ-twinkle absolute right-[12%] top-12" color="#EC5B93" />
        <Sparkle size={16} className="occ-twinkle absolute left-[14%] top-14" color="#22B8A6" style={{ animationDelay: '-1s' }} />
        <svg className="absolute inset-x-0 top-0 h-[30px] w-full" aria-hidden="true">
          <defs>
            <pattern id="occ-bulbs" width="120" height="30" patternUnits="userSpaceOnUse">
              <path d="M0 5Q15 14 30 5T60 5T90 5T120 5" fill="none" stroke={GOLD} strokeWidth="1" strokeOpacity="0.7" />
              {[15, 45, 75, 105].map((x, i) => (
                <g key={x}>
                  <line x1={x} y1="9" x2={x} y2="13" stroke={GOLD} strokeOpacity="0.7" />
                  <circle className="occ-twinkle" style={{ animationDelay: `${-i * 0.5}s` }} cx={x} cy="18" r="4.5" fill={bulbColors[i]} />
                </g>
              ))}
            </pattern>
          </defs>
          <rect width="100%" height="30" fill="url(#occ-bulbs)" />
        </svg>
        </>
      )}

      {/* أفق المساجد — بلون أعلى الفوتر ليبدو خارجًا منه */}
      <svg className="absolute inset-x-0 bottom-0 h-[56px] w-full md:h-[64px]" aria-hidden="true">
        <defs>
          <pattern id="occ-skyline" width="220" height="56" patternUnits="userSpaceOnUse">
            <g fill="var(--color-navy-900)">
              <rect x="0" y="49" width="220" height="8" />
              {/* قبة كبيرة */}
              <path d="M70 50v-14a22 22 0 0 1 44 0v14z" />
              <rect x="91" y="6" width="2" height="9" />
              {/* مئذنتان */}
              <rect x="128" y="18" width="8" height="32" />
              <path d="M128 18l4-11 4 11z" />
              <rect x="126" y="27" width="12" height="3" />
              <rect x="44" y="22" width="8" height="28" />
              <path d="M44 22l4-10 4 10z" />
              <rect x="42" y="30" width="12" height="3" />
              {/* قبة صغيرة */}
              <path d="M150 50v-6a10 10 0 0 1 20 0v6z" />
              <path d="M8 50v-5a8 8 0 0 1 16 0v5z" />
            </g>
            <circle cx="92" cy="5" r="2.2" fill={GOLD} />
            <circle cx="132" cy="6" r="1.8" fill={GOLD} />
            <circle cx="48" cy="11" r="1.8" fill={GOLD} />
          </pattern>
        </defs>
        <rect width="100%" height="56" fill="url(#occ-skyline)" />
      </svg>
    </div>
  );
}

// ─── الهيرو ──────────────────────────────────────────────────

export function OccasionHeroDecor() {
  const type = useType();
  const allowed = useDecorAllowed();
  if (!type || !allowed) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      {type === 'ramadan' && (
        <>
          <Crescent size={260} className="occ-float absolute -top-8 left-[2%] opacity-[0.22]" />
          <Lantern height={150} className="occ-swing absolute -top-2 right-[3%] hidden opacity-90 md:block" />
          <Lantern height={104} className="occ-swing absolute -top-2 right-[13%] hidden opacity-80 lg:block" style={{ animationDelay: '-1.5s' }} />
          <Lantern height={96} className="occ-swing absolute -top-2 left-[34%] hidden opacity-70 lg:block" style={{ animationDelay: '-2.3s' }} />
          {[['top-[22%] left-[40%]', 20], ['bottom-[24%] right-[44%]', 14], ['bottom-[18%] left-[14%]', 16], ['top-[40%] right-[8%]', 18], ['bottom-[10%] left-[48%]', 12], ['top-[12%] left-[22%]', 14]].map(([pos, size], i) => (
            <Sparkle key={i} size={size as number} className={`occ-twinkle absolute ${pos}`} style={{ animationDelay: `${-i * 0.7}s` }} />
          ))}
        </>
      )}
      {type === 'eid-fitr' && (
        <>
          <Crescent size={200} className="occ-float absolute top-2 left-[3%] opacity-[0.22]" />
          <Balloon color="#EC5B93" height={170} className="occ-float absolute bottom-[8%] right-[4%] hidden opacity-90 md:block" />
          <Balloon color="#22B8A6" height={130} className="occ-float absolute bottom-[14%] right-[13%] hidden opacity-80 lg:block" style={{ animationDelay: '-3s' }} />
          <Balloon color="#F59E3B" height={140} className="occ-float absolute bottom-[10%] left-[40%] hidden opacity-70 lg:block" style={{ animationDelay: '-5s' }} />
          {[
            ['top-[14%] left-[30%]', 22, '#EC5B93', '0s'],
            ['top-[30%] right-[8%]', 26, 'var(--occ-gold)', '-1s'],
            ['bottom-[20%] left-[12%]', 20, '#22B8A6', '-2s'],
            ['bottom-[14%] right-[34%]', 24, '#F59E3B', '-0.5s'],
            ['top-[8%] right-[30%]', 18, '#8B7BE8', '-1.7s'],
            ['top-[52%] left-[6%]', 18, '#EC5B93', '-2.6s'],
            ['top-[6%] left-[52%]', 16, '#22B8A6', '-0.9s'],
          ].map(([pos, size, color, delay], i) => (
            <Sparkle key={i} size={size as number} color={color as string} className={`occ-twinkle absolute ${pos}`} style={{ animationDelay: delay as string }} />
          ))}
        </>
      )}
      {type === 'eid-adha' && (
        <>
          <Star8 size={260} className="occ-float absolute -top-10 left-[2%] opacity-[0.18]" />
          <Crescent size={110} className="occ-twinkle absolute top-[14%] right-[6%] opacity-90" />
          <Lantern height={130} className="occ-swing absolute -top-2 right-[18%] hidden opacity-80 lg:block" style={{ animationDelay: '-1s' }} />
          {[['top-[24%] left-[40%]', 20], ['bottom-[22%] right-[42%]', 14], ['bottom-[16%] left-[12%]', 18], ['top-[46%] right-[10%]', 16], ['top-[10%] left-[24%]', 14]].map(([pos, size], i) => (
            <Sparkle key={i} size={size as number} className={`occ-twinkle absolute ${pos}`} style={{ animationDelay: `${-i * 0.8}s` }} />
          ))}
        </>
      )}
    </div>
  );
}

// ─── عبارة التهنئة ───────────────────────────────────────────

export function OccasionGreeting({ className = '' }: { className?: string }) {
  const { active, meta } = useOccasion();
  const type = useType();
  const allowed = useDecorAllowed();
  if (!active || !meta || !type || !allowed) return null;

  return (
    <div className={`occ-greeting ${className}`}>
      {type === 'eid-fitr' ? <Sparkle size={16} /> : type === 'eid-adha' ? <Star8 size={18} /> : <Crescent size={18} />}
      <span>{meta.greeting}</span>
    </div>
  );
}

// ─── فاصل عناوين الأقسام ─────────────────────────────────────

export function OccasionOrnament() {
  const type = useType();
  if (!type) return null;
  return (
    <span className="occ-ornament inline-flex items-center" aria-hidden="true">
      {type === 'eid-fitr' ? <Sparkle size={22} /> : type === 'eid-adha' ? <Star8 size={24} /> : <Crescent size={24} />}
    </span>
  );
}
