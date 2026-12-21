'use client';

// ============================================================
// غلاف اللعبة في قائمة الألعاب.
//  • لو للعبة صورة خارجية (GameDef.image — رابط https) بتظهر هي، ولو فشل تحميلها بنرجع للغلاف المرسوم.
//  • الغلاف المرسوم: مشهد SVG لكل لعبة + أبو سفيان بزيّ اللعبة (الزيّ بيختلف من لعبة للتانية).
//  • كل الرسم داخل الملف (من غير أي صور خارجية مطلوبة) فمفيش روابط بتتكسر.
// ============================================================

import { useState } from 'react';
import type { GameDef, GameId } from '@/lib/games';
import { AbuSofyanCartoon } from './AbuSofyanCartoon';

/** نجوم صغيرة ثابتة (مواقع محسوبة مسبقًا لتفادي اختلاف السيرفر/المتصفح) */
const STARS: [number, number, number][] = [
  [30, 24, 1.6], [86, 52, 1.1], [140, 18, 1.4], [210, 44, 1], [268, 20, 1.7], [330, 58, 1.2],
  [380, 26, 1.5], [58, 96, 1], [176, 84, 1.3], [300, 100, 1], [360, 90, 1.4], [12, 70, 1.2],
];

function Stars() {
  return (
    <g fill="#fff" opacity="0.85">
      {STARS.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} className="legend-twinkle" style={{ animationDelay: `${(i % 6) * 0.45}s` }} />
      ))}
    </g>
  );
}

/** مشهد «مدير المبيعات»: واجهة محل بتندة وشماعات ملابس وعملات */
function ShopScene({ c }: { c: GameDef['theme']['colors'] }) {
  return (
    <svg viewBox="0 0 400 240" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="shop-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c[0]} />
          <stop offset=".6" stopColor={c[1]} />
          <stop offset="1" stopColor={c[2]} />
        </linearGradient>
        <radialGradient id="shop-sun" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#fff3c4" stopOpacity=".95" />
          <stop offset="1" stopColor="#ffb347" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="240" fill="url(#shop-sky)" />
      <Stars />
      <circle cx="300" cy="120" r="90" fill="url(#shop-sun)" />
      {/* المحل */}
      <rect x="40" y="86" width="250" height="124" rx="6" fill="#2a1410" stroke="#ffcf7a" strokeWidth="2" />
      <path d="M30 86 H300 L286 58 H44 Z" fill="#e24b2a" stroke="#ffcf7a" strokeWidth="2" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <path key={i} d={`M${44 + i * 30.7} 58 H${74.7 + i * 30.7} L${78 + i * 30.7} 86 H${40 + i * 30.7} Z`} fill={i % 2 ? '#fff1d6' : '#e24b2a'} opacity=".92" />
      ))}
      <rect x="60" y="104" width="120" height="84" rx="4" fill="#ffe7b0" opacity=".18" stroke="#ffcf7a" strokeWidth="1.5" />
      {/* شماعة ملابس */}
      <path d="M72 120 H168" stroke="#ffcf7a" strokeWidth="3" strokeLinecap="round" />
      {[84, 106, 128, 150].map((x, i) => (
        <g key={x}>
          <path d={`M${x} 120 l-10 8 v32 h20 v-32 z`} fill={['#4aa3ff', '#ff6b8b', '#7be0a1', '#ffd36b'][i]} opacity=".95" />
          <circle cx={x} cy="119" r="2" fill="#ffcf7a" />
        </g>
      ))}
      <rect x="196" y="104" width="76" height="106" rx="4" fill="#150b09" stroke="#ffcf7a" strokeWidth="1.5" />
      <circle cx="262" cy="160" r="3" fill="#ffcf7a" />
      {/* لافتة مضيئة */}
      <rect x="92" y="30" width="116" height="22" rx="6" fill="#1b0b08" stroke="#ffcf7a" strokeWidth="2" />
      <text x="150" y="46" textAnchor="middle" fontSize="13" fontWeight="800" fill="#ffe9a8">مدير المبيعات</text>
      {/* عملات */}
      {[[330, 190], [352, 198], [338, 206]].map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="9" fill="#ffd54a" stroke="#b8860b" strokeWidth="1.5" />
          <text x={x} y={y + 3.5} textAnchor="middle" fontSize="10" fontWeight="900" fill="#8a5a00">ج</text>
        </g>
      ))}
      <rect y="206" width="400" height="34" fill="#1d0e0a" opacity=".85" />
    </svg>
  );
}

/** مشهد «فخ أخطاء البدايات»: مفترق طرق ليلي وفخ وكنز وكروت بتتسحب */
function TrapScene({ c }: { c: GameDef['theme']['colors'] }) {
  return (
    <svg viewBox="0 0 400 240" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="trap-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c[0]} />
          <stop offset=".65" stopColor={c[1]} />
          <stop offset="1" stopColor={c[2]} stopOpacity=".9" />
        </linearGradient>
        <radialGradient id="trap-moon" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#f4ecff" stopOpacity=".95" />
          <stop offset="1" stopColor="#b784ff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="240" fill="url(#trap-sky)" />
      <Stars />
      <circle cx="320" cy="60" r="60" fill="url(#trap-moon)" />
      <circle cx="320" cy="60" r="22" fill="#f4ecff" />
      <circle cx="312" cy="54" r="22" fill={c[1]} opacity=".35" />
      {/* جبال */}
      <path d="M0 170 L70 110 L120 150 L190 96 L260 156 L320 120 L400 168 V240 H0 Z" fill="#0b0624" opacity=".85" />
      {/* مفترق طرق */}
      <path d="M200 240 L200 176 L120 130 L132 124 L204 164 L276 124 L288 130 L208 176 L208 240 Z" fill="#2b1a66" stroke="#d6b8ff" strokeWidth="1.4" />
      <path d="M200 240 V178" stroke="#d6b8ff" strokeWidth="1" strokeDasharray="5 5" opacity=".7" />
      {/* فخ يسار: مسامير */}
      <g transform="translate(78 150)">
        <path d="M0 40 H56 V32 L48 12 L40 32 L32 8 L24 32 L16 12 L8 32 L0 32 Z" fill="#9aa3b8" stroke="#e3e8f5" strokeWidth="1.2" />
        <text x="28" y="-6" textAnchor="middle" fontSize="16">🪤</text>
      </g>
      {/* كنز يمين */}
      <g transform="translate(266 148)">
        <rect x="0" y="16" width="58" height="30" rx="5" fill="#8b5a1e" stroke="#ffd36b" strokeWidth="1.6" />
        <path d="M0 20 Q29 -6 58 20 Z" fill="#a46d26" stroke="#ffd36b" strokeWidth="1.6" />
        <circle cx="29" cy="28" r="4" fill="#ffd36b" />
        <text x="29" y="-4" textAnchor="middle" fontSize="16">✨</text>
      </g>
      {/* أسهم الاتجاه */}
      <path d="M150 104 l-18 8 l18 8 v-5 h14 v-6 h-14 z" fill="#ffd36b" opacity=".95" />
      <path d="M250 104 l18 8 l-18 8 v-5 h-14 v-6 h14 z" fill="#ffd36b" opacity=".95" />
      {/* كروت */}
      <g transform="rotate(-10 108 62)">
        <rect x="80" y="30" width="58" height="76" rx="9" fill="#1c1250" stroke="#d6b8ff" strokeWidth="1.6" />
        <text x="109" y="75" textAnchor="middle" fontSize="26">📦</text>
      </g>
      <g transform="rotate(8 292 70)">
        <rect x="262" y="38" width="58" height="76" rx="9" fill="#1c1250" stroke="#d6b8ff" strokeWidth="1.6" />
        <text x="291" y="83" textAnchor="middle" fontSize="26">💸</text>
      </g>
    </svg>
  );
}

/** مشهد «سباق المصنع»: مرحلة ماريو — مصنع ومداخن وكتل «؟» وماسورة وراية */
function FactoryScene({ c }: { c: GameDef['theme']['colors'] }) {
  return (
    <svg viewBox="0 0 400 240" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="fr-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c[0]} />
          <stop offset=".7" stopColor={c[1]} />
          <stop offset="1" stopColor={c[2]} />
        </linearGradient>
      </defs>
      <rect width="400" height="240" fill="url(#fr-sky)" />
      <Stars />
      {/* مصنع بعيد + مداخن */}
      <g fill="#0a3b44" opacity=".9">
        <rect x="20" y="118" width="90" height="70" />
        <rect x="34" y="82" width="14" height="40" />
        <rect x="70" y="92" width="12" height="30" />
        <rect x="120" y="132" width="70" height="56" />
        <rect x="140" y="104" width="12" height="32" />
      </g>
      <g fill="#cfeee8" opacity=".5">
        <circle cx="41" cy="72" r="9" />
        <circle cx="52" cy="60" r="12" />
        <circle cx="146" cy="94" r="8" />
      </g>
      {/* أرض */}
      <rect y="188" width="400" height="52" fill="#7a5435" />
      <rect y="188" width="400" height="10" fill="#5ed06f" />
      {/* ماسورة */}
      <rect x="226" y="150" width="46" height="38" fill="#2fb344" />
      <rect x="221" y="140" width="56" height="16" fill="#3ed159" />
      {/* كتل */}
      {[0, 1, 2].map((i) => (
        <rect key={i} x={120 + i * 30} y="128" width="28" height="28" fill={i === 1 ? '#ffc233' : '#cf7b42'} stroke="#8a4f20" strokeWidth="2" />
      ))}
      <text x="149" y="149" textAnchor="middle" fontSize="18" fontWeight="900" fill="#fff">؟</text>
      {/* أقمشة */}
      {[[132, 108], [160, 100], [188, 108]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="7" fill={['#ff6b8b', '#ffd36b', '#4aa3ff'][i]} stroke="#fff" strokeWidth="1.5" />
      ))}
      {/* عدو */}
      <g transform="translate(300 160)">
        <rect width="30" height="28" rx="10" fill="#c0562c" stroke="#5a2410" strokeWidth="2" />
        <circle cx="9" cy="10" r="4" fill="#fff" />
        <circle cx="21" cy="10" r="4" fill="#fff" />
        <circle cx="10" cy="11" r="1.8" fill="#111" />
        <circle cx="22" cy="11" r="1.8" fill="#111" />
        <text x="15" y="25" textAnchor="middle" fontSize="12">📦</text>
      </g>
      {/* راية */}
      <rect x="360" y="90" width="4" height="98" fill="#e8ecf5" />
      <path d="M364 94 L392 104 L364 114 Z" fill="#22c55e" />
    </svg>
  );
}

const SCENES: Record<GameId, (p: { c: GameDef['theme']['colors'] }) => JSX.Element> = {
  'sales-manager': ShopScene,
  'mistakes-trap': TrapScene,
  'factory-run': FactoryScene,
};

export function GameCover({ game, className = '' }: { game: GameDef; className?: string }) {
  const [broken, setBroken] = useState(false);
  const Scene = SCENES[game.id];
  const useImage = !!game.image && !broken;

  return (
    <div className={`relative isolate overflow-hidden ${className}`} style={{ background: game.theme.colors[0] }}>
      {useImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={game.image}
          alt={game.title}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <Scene c={game.theme.colors} />
      )}
      {/* تدرّج سفلي لقراءة أوضح + أبو سفيان بزيّ اللعبة */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
      <div className="legend-hero-float absolute bottom-0 end-3 w-24 sm:w-28">
        <AbuSofyanCartoon outfit={game.outfit} mood="happy" className="h-auto w-full drop-shadow-[0_8px_14px_rgba(0,0,0,.55)]" />
      </div>
    </div>
  );
}
