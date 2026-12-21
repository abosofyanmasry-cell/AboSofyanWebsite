'use client';

// ============================================================
// أبو سفيان بشكل كرتوني 2D (SVG) — مرسوم على ملامحه الحقيقية من الصورة:
//   • بشرة قمحية داكنة، شعر قصير مجعّد كثيف على القمة وجوانب مخفّفة.
//   • لحية كثيفة طويلة سوداء/بنية يتخللها شيب (ملح وفلفل) خصوصًا عند الذقن والخدود.
//   • بليزر كحلي مفتوح فوق تيشيرت أبيض، بنطلون كحلي غامق.
//   • الوقفة المميزة: يد ترفع علامة OK 👌 واليد الأخرى في الجيب.
// الحالات: idle (وقفة)، talk (بيتكلم)، happy (فرحان + قفزة)، sad (متضايق + اهتزاز)
// walking = true يحرّك الرجلين والجسم أثناء الانتقال بين الزباين.
// handing = true يمد اليد الأخرى لتسليم القطعة.
// outfit = الزيّ (الافتراضي: البليزر الكحلي). أزياء مراحل «السنة والسوق»:
//   galabeya (رمضان) · worker (استلام المصنع) · eid (العيد) · tailor (تخصيص/تصنيع) · summer (الصيف)
//   suit (غلاء الدولار) · school (المدارس) · winter (الشتا) · inspector (خط الإنتاج) · party (رأس السنة)
// ============================================================

import React from 'react';

export type AbuMood = 'idle' | 'talk' | 'happy' | 'sad';

// الألوان (مأخوذة من الصورة)
const SKIN = '#c58b5f';
const SKIN_LIGHT = '#d6a075';
const SKIN_SHADE = '#a56f48';
const HAIR = '#1d1511';
const BEARD = '#2b211b';
const BEARD_MID = '#4a3d34';
const GRAY = '#b9b6b1';
const GRAY_DARK = '#8d8a86';
const OUTLINE = '#120c08';

export type AbuOutfit =
  | 'blazer'
  | 'galabeya'
  | 'worker'
  | 'eid'
  | 'tailor'
  | 'summer'
  | 'suit'
  | 'school'
  | 'winter'
  | 'inspector'
  | 'party'
  | 'techie'
  | 'bazaar'
  | 'courier'
  | 'captain'
  | 'royal'
  | 'safari'
  | 'astronaut'
  | 'diver'
  | 'ranger'
  | 'parka'
  | 'knight'
  | 'magician'
  | 'pharaoh'
  | 'cowboy'
  | 'ninja'
  | 'caveman'
  | 'sultan'
  | 'pirate'
  | 'samurai'
  | 'wizard'
  | 'gondolier'
  | 'legend';

/** اسم الزيّ بالعربي (يظهر في شاشة بداية المرحلة) */
export const OUTFIT_LABEL: Record<AbuOutfit, string> = {
  blazer: 'البليزر الكحلي',
  galabeya: 'جلابية رمضان',
  worker: 'خوذة وvest المصنع',
  eid: 'بدلة العيد',
  tailor: 'مريلة الخياط',
  summer: 'ستايل الصيف',
  suit: 'بدلة العمل',
  school: 'ستايل المدارس',
  winter: 'بافر الشتا',
  inspector: 'بالطو مفتش الجودة',
  party: 'توكسيدو رأس السنة',
  techie: 'هودي التك وسماعة',
  bazaar: 'صديري وطربوش خان الخليلي',
  courier: 'جاكيت المندوب',
  captain: 'زيّ الكابتن',
  royal: 'رداء الإمبراطور وتاجه',
  safari: 'ستايل السفاري',
  astronaut: 'بدلة رائد الفضاء',
  diver: 'بدلة الغوص',
  ranger: 'زيّ حارس الغابة',
  parka: 'باركا القطب',
  knight: 'درع الفارس',
  magician: 'بدلة الساحر',
  pharaoh: 'رداء الفرعون',
  cowboy: 'زيّ راعي البقر',
  ninja: 'زيّ النينجا',
  caveman: 'فرو رجل الكهف',
  sultan: 'رداء السلطان',
  pirate: 'زيّ القرصان',
  samurai: 'زيّ الساموراي',
  wizard: 'رداء الساحر الحكيم',
  gondolier: 'زيّ الجندولي',
  legend: 'بدلة الأسطورة',
};

interface Palette {
  jacket: string;
  jacketDark: string;
  lapel: string;
  sleeve: string;
  sleeveDark: string;
  tee: string;
  teeShade: string;
  pants: string;
  pantsLight: string;
  shoe: string;
}

type Hat = 'hardhat' | 'hardhatWhite' | 'taqiyah' | 'cap' | 'beanie' | 'party' | 'headset' | 'tarboosh' | 'courierCap' | 'captain' | 'crown' | 'safari' | 'helmet' | 'mask' | 'knight' | 'cowboy' | 'pharaoh' | 'topHat' | 'hood' | 'headband' | 'bone' | 'turban' | 'pirate' | 'jingasa' | 'wizard' | 'boater' | 'laurel';

interface OutfitDef {
  palette: Palette;
  hat?: Hat;
  /** لون القبعة (للقبعات اللي بتدعم التلوين) */
  hatColor?: string;
  /** إضافات على الجسم/الوجه */
  extras?: Array<
    | 'vest'
    | 'placket'
    | 'pocketSquare'
    | 'tape'
    | 'florals'
    | 'tie'
    | 'quilt'
    | 'scarf'
    | 'badge'
    | 'glasses'
    | 'sunglasses'
    | 'crescentPin'
  >;
}

const OUTFITS: Record<AbuOutfit, OutfitDef> = {
  blazer: {
    palette: {
      jacket: '#1d2f63', jacketDark: '#15234b', lapel: '#2a4486', sleeve: '#1d2f63', sleeveDark: '#15234b',
      tee: '#f4f3ef', teeShade: '#d9d7d0', pants: '#1a2030', pantsLight: '#262e44', shoe: '#0d0d10',
    },
  },
  galabeya: {
    palette: {
      jacket: '#f5f3ea', jacketDark: '#dcd8c8', lapel: '#ece8d8', sleeve: '#f5f3ea', sleeveDark: '#dcd8c8',
      tee: '#fbfaf5', teeShade: '#e2ddca', pants: '#f5f3ea', pantsLight: '#dcd8c8', shoe: '#7a5a3a',
    },
    hat: 'taqiyah',
    extras: ['placket', 'crescentPin'],
  },
  worker: {
    palette: {
      jacket: '#f97316', jacketDark: '#c2410c', lapel: '#ea580c', sleeve: '#cbd5e1', sleeveDark: '#94a3b8',
      tee: '#e5e7eb', teeShade: '#cbd5e1', pants: '#2b4a7a', pantsLight: '#3b5f96', shoe: '#3b2a1a',
    },
    hat: 'hardhat',
    extras: ['vest'],
  },
  eid: {
    palette: {
      jacket: '#0f6b4f', jacketDark: '#0a4a37', lapel: '#d4a437', sleeve: '#0f6b4f', sleeveDark: '#0a4a37',
      tee: '#fff7e6', teeShade: '#e8d9b5', pants: '#e8dcc0', pantsLight: '#f3ead2', shoe: '#5a3a1a',
    },
    extras: ['pocketSquare'],
  },
  tailor: {
    palette: {
      jacket: '#2f5d8a', jacketDark: '#234669', lapel: '#3c70a3', sleeve: '#f1e7d0', sleeveDark: '#d9cba9',
      tee: '#f1e7d0', teeShade: '#d9cba9', pants: '#4b3a2a', pantsLight: '#5d4934', shoe: '#2a1d12',
    },
    extras: ['tape', 'glasses'],
  },
  summer: {
    palette: {
      jacket: '#0e9aa7', jacketDark: '#0a727c', lapel: '#22b8c4', sleeve: '#0e9aa7', sleeveDark: '#0a727c',
      tee: '#fef3c7', teeShade: '#f2dc9a', pants: '#c9b58a', pantsLight: '#d8c79f', shoe: '#e7e5e4',
    },
    hat: 'cap',
    extras: ['florals', 'sunglasses'],
  },
  suit: {
    palette: {
      jacket: '#374151', jacketDark: '#1f2937', lapel: '#4b5563', sleeve: '#374151', sleeveDark: '#1f2937',
      tee: '#ffffff', teeShade: '#e5e7eb', pants: '#1f2937', pantsLight: '#374151', shoe: '#0a0a0a',
    },
    extras: ['tie', 'pocketSquare'],
  },
  school: {
    palette: {
      jacket: '#d9a21b', jacketDark: '#a87a0e', lapel: '#e8b83a', sleeve: '#dbeafe', sleeveDark: '#bfdbfe',
      tee: '#dbeafe', teeShade: '#bfdbfe', pants: '#4a4036', pantsLight: '#5b5044', shoe: '#2a1d12',
    },
    extras: ['tie', 'glasses'],
  },
  winter: {
    palette: {
      jacket: '#1e3a8a', jacketDark: '#172554', lapel: '#2f4ea8', sleeve: '#1e3a8a', sleeveDark: '#172554',
      tee: '#e5e7eb', teeShade: '#cbd5e1', pants: '#1f2937', pantsLight: '#374151', shoe: '#3b2a1a',
    },
    hat: 'beanie',
    extras: ['quilt', 'scarf'],
  },
  inspector: {
    palette: {
      jacket: '#f1f5f9', jacketDark: '#cbd5e1', lapel: '#e2e8f0', sleeve: '#f1f5f9', sleeveDark: '#cbd5e1',
      tee: '#3b82f6', teeShade: '#2563eb', pants: '#1f2937', pantsLight: '#374151', shoe: '#111827',
    },
    hat: 'hardhatWhite',
    extras: ['badge'],
  },
  party: {
    palette: {
      jacket: '#111827', jacketDark: '#030712', lapel: '#374151', sleeve: '#111827', sleeveDark: '#030712',
      tee: '#ffffff', teeShade: '#e5e7eb', pants: '#111827', pantsLight: '#1f2937', shoe: '#000000',
    },
    hat: 'party',
    extras: ['tie', 'pocketSquare'],
  },
  techie: {
    palette: {
      jacket: '#374151', jacketDark: '#1f2937', lapel: '#4b5563', sleeve: '#374151', sleeveDark: '#1f2937',
      tee: '#a78bfa', teeShade: '#7c3aed', pants: '#111827', pantsLight: '#1f2937', shoe: '#f8fafc',
    },
    hat: 'headset',
    extras: ['glasses'],
  },
  bazaar: {
    palette: {
      jacket: '#7c4a21', jacketDark: '#5a3416', lapel: '#a56a35', sleeve: '#f5f3ea', sleeveDark: '#dcd8c8',
      tee: '#f5f3ea', teeShade: '#dcd8c8', pants: '#5b4630', pantsLight: '#6e573b', shoe: '#7a5a3a',
    },
    hat: 'tarboosh',
  },
  courier: {
    palette: {
      jacket: '#f59e0b', jacketDark: '#b45309', lapel: '#fbbf24', sleeve: '#f59e0b', sleeveDark: '#b45309',
      tee: '#111827', teeShade: '#1f2937', pants: '#1f2937', pantsLight: '#374151', shoe: '#111827',
    },
    hat: 'courierCap',
    extras: ['badge'],
  },
  captain: {
    palette: {
      jacket: '#1e293b', jacketDark: '#0f172a', lapel: '#334155', sleeve: '#1e293b', sleeveDark: '#0f172a',
      tee: '#ffffff', teeShade: '#e5e7eb', pants: '#1e293b', pantsLight: '#334155', shoe: '#000000',
    },
    hat: 'captain',
    extras: ['tie'],
  },
  royal: {
    palette: {
      jacket: '#7c1d3b', jacketDark: '#4c0f24', lapel: '#d4a437', sleeve: '#7c1d3b', sleeveDark: '#4c0f24',
      tee: '#fff7e6', teeShade: '#e8d9b5', pants: '#1a1020', pantsLight: '#2a1a33', shoe: '#2a1d12',
    },
    hat: 'crown',
    extras: ['pocketSquare'],
  },
  safari: {
    palette: {
      jacket: '#b8a26a', jacketDark: '#8c7a47', lapel: '#cdb97c', sleeve: '#b8a26a', sleeveDark: '#8c7a47',
      tee: '#f5efd8', teeShade: '#e2d8b4', pants: '#6b5b3a', pantsLight: '#7d6c47', shoe: '#3b2a1a',
    },
    hat: 'safari',
    extras: ['sunglasses'],
  },
  astronaut: {
    palette: {
      jacket: '#f1f5f9', jacketDark: '#cbd5e1', lapel: '#e2e8f0', sleeve: '#f1f5f9', sleeveDark: '#cbd5e1',
      tee: '#94a3b8', teeShade: '#64748b', pants: '#e2e8f0', pantsLight: '#cbd5e1', shoe: '#475569',
    },
    hat: 'helmet',
    extras: ['badge'],
  },
  diver: {
    palette: {
      jacket: '#0f766e', jacketDark: '#115e59', lapel: '#f97316', sleeve: '#0f766e', sleeveDark: '#115e59',
      tee: '#134e4a', teeShade: '#0f3d3a', pants: '#0f766e', pantsLight: '#14948a', shoe: '#f97316',
    },
    hat: 'mask',
  },
  ranger: {
    palette: {
      jacket: '#4d7c0f', jacketDark: '#365314', lapel: '#65a30d', sleeve: '#4d7c0f', sleeveDark: '#365314',
      tee: '#ecfccb', teeShade: '#d9f99d', pants: '#44403c', pantsLight: '#57534e', shoe: '#3b2a1a',
    },
    hat: 'safari',
    hatColor: '#4d7c0f',
    extras: ['pocketSquare'],
  },
  parka: {
    palette: {
      jacket: '#0e7490', jacketDark: '#155e75', lapel: '#f1f5f9', sleeve: '#0e7490', sleeveDark: '#155e75',
      tee: '#e5e7eb', teeShade: '#cbd5e1', pants: '#1f2937', pantsLight: '#374151', shoe: '#3b2a1a',
    },
    hat: 'hood',
    extras: ['quilt'],
  },
  knight: {
    palette: {
      jacket: '#94a3b8', jacketDark: '#64748b', lapel: '#cbd5e1', sleeve: '#94a3b8', sleeveDark: '#64748b',
      tee: '#475569', teeShade: '#334155', pants: '#475569', pantsLight: '#64748b', shoe: '#1f2937',
    },
    hat: 'knight',
    extras: ['quilt'],
  },
  magician: {
    palette: {
      jacket: '#1f1147', jacketDark: '#0f0a2a', lapel: '#7c3aed', sleeve: '#1f1147', sleeveDark: '#0f0a2a',
      tee: '#ffffff', teeShade: '#e5e7eb', pants: '#1f1147', pantsLight: '#2e1a6b', shoe: '#000000',
    },
    hat: 'topHat',
    extras: ['tie', 'pocketSquare'],
  },
  pharaoh: {
    palette: {
      jacket: '#f5f3ea', jacketDark: '#dcd8c8', lapel: '#d4a437', sleeve: '#f5f3ea', sleeveDark: '#dcd8c8',
      tee: '#fbfaf5', teeShade: '#e2ddca', pants: '#f5f3ea', pantsLight: '#dcd8c8', shoe: '#d4a437',
    },
    hat: 'pharaoh',
    extras: ['placket'],
  },
  cowboy: {
    palette: {
      jacket: '#92400e', jacketDark: '#78350f', lapel: '#b45309', sleeve: '#dc2626', sleeveDark: '#991b1b',
      tee: '#fef3c7', teeShade: '#fde68a', pants: '#1e3a8a', pantsLight: '#2f4fa8', shoe: '#5a3a1a',
    },
    hat: 'cowboy',
    extras: ['tie'],
  },
  ninja: {
    palette: {
      jacket: '#111827', jacketDark: '#030712', lapel: '#1f2937', sleeve: '#111827', sleeveDark: '#030712',
      tee: '#374151', teeShade: '#1f2937', pants: '#111827', pantsLight: '#1f2937', shoe: '#000000',
    },
    hat: 'headband',
  },
  caveman: {
    palette: {
      jacket: '#a16207', jacketDark: '#78350f', lapel: '#d6a35a', sleeve: '#a16207', sleeveDark: '#78350f',
      tee: '#d6a35a', teeShade: '#b8873f', pants: '#78350f', pantsLight: '#92400e', shoe: '#3b2a1a',
    },
    hat: 'bone',
    extras: ['quilt'],
  },
  sultan: {
    palette: {
      jacket: '#7e22ce', jacketDark: '#581c87', lapel: '#fbbf24', sleeve: '#7e22ce', sleeveDark: '#581c87',
      tee: '#fef3c7', teeShade: '#fde68a', pants: '#fef3c7', pantsLight: '#fde68a', shoe: '#b45309',
    },
    hat: 'turban',
    extras: ['placket'],
  },
  pirate: {
    palette: {
      jacket: '#7f1d1d', jacketDark: '#450a0a', lapel: '#1f2937', sleeve: '#f5f3ea', sleeveDark: '#dcd8c8',
      tee: '#f5f3ea', teeShade: '#dcd8c8', pants: '#1f2937', pantsLight: '#374151', shoe: '#111827',
    },
    hat: 'pirate',
    extras: ['tape'],
  },
  samurai: {
    palette: {
      jacket: '#b91c1c', jacketDark: '#7f1d1d', lapel: '#111827', sleeve: '#b91c1c', sleeveDark: '#7f1d1d',
      tee: '#f1f5f9', teeShade: '#cbd5e1', pants: '#1f2937', pantsLight: '#374151', shoe: '#111827',
    },
    hat: 'jingasa',
    extras: ['placket'],
  },
  wizard: {
    palette: {
      jacket: '#312e81', jacketDark: '#1e1b4b', lapel: '#818cf8', sleeve: '#312e81', sleeveDark: '#1e1b4b',
      tee: '#c7d2fe', teeShade: '#a5b4fc', pants: '#312e81', pantsLight: '#4338ca', shoe: '#1e1b4b',
    },
    hat: 'wizard',
    extras: ['placket'],
  },
  gondolier: {
    palette: {
      jacket: '#f8fafc', jacketDark: '#e2e8f0', lapel: '#1d4ed8', sleeve: '#f8fafc', sleeveDark: '#e2e8f0',
      tee: '#1d4ed8', teeShade: '#1e40af', pants: '#111827', pantsLight: '#1f2937', shoe: '#f8fafc',
    },
    hat: 'boater',
    extras: ['tie'],
  },
  legend: {
    palette: {
      jacket: '#d4a437', jacketDark: '#a67c1a', lapel: '#fde68a', sleeve: '#d4a437', sleeveDark: '#a67c1a',
      tee: '#fff7e6', teeShade: '#f5e3b0', pants: '#1a1020', pantsLight: '#2a1a33', shoe: '#d4a437',
    },
    hat: 'laurel',
    extras: ['pocketSquare'],
  },
};

interface Props {
  mood?: AbuMood;
  walking?: boolean;
  /** هل يمد يده لتسليم القطعة؟ */
  handing?: boolean;
  /** الزيّ (افتراضي: البليزر الكحلي) */
  outfit?: AbuOutfit;
  className?: string;
}

/** يد بعلامة OK — تُرسم حول مركز (cx, cy): ثلاث أصابع مرفوعة + دائرة الإبهام والسبابة */
function OkHand({ cx, cy }: { cx: number; cy: number }) {
  const finger = (x1: number, y1: number, x2: number, y2: number, fill: string) => (
    <g strokeLinecap="round" fill="none">
      <path d={`M${x1} ${y1} L${x2} ${y2}`} stroke={OUTLINE} strokeWidth="12.5" />
      <path d={`M${x1} ${y1} L${x2} ${y2}`} stroke={fill} strokeWidth="8.6" />
    </g>
  );
  return (
    <g transform={`translate(${cx} ${cy}) scale(1.12)`} strokeLinejoin="round" strokeLinecap="round">
      {/* الأصابع: خنصر - بنصر - وسطى */}
      {finger(-12, 0, -17, -17, SKIN)}
      {finger(-3, -2, -5, -26, SKIN)}
      {finger(6, -2, 9, -29, SKIN_LIGHT)}
      {/* الكف */}
      <ellipse cx="0" cy="7" rx="15" ry="13" fill={SKIN} stroke={OUTLINE} strokeWidth="2.4" />
      <path d="M-9 -1 Q0 -5 9 -1" fill="none" stroke={SKIN_SHADE} strokeWidth="1.4" opacity=".7" />
      {/* الإبهام + السبابة = دائرة OK */}
      <circle cx="15" cy="9" r="8.4" fill="none" stroke={OUTLINE} strokeWidth="8.6" />
      <circle cx="15" cy="9" r="8.4" fill="none" stroke={SKIN_LIGHT} strokeWidth="5" />
      <circle cx="15" cy="9" r="3.6" fill="#e9edf5" opacity=".0" />
    </g>
  );
}

export function AbuSofyanCartoon({ mood = 'idle', walking = false, handing = false, outfit = 'blazer', className }: Props) {
  const happy = mood === 'happy';
  const sad = mood === 'sad';
  const talk = mood === 'talk';

  const def = OUTFITS[outfit] ?? OUTFITS.blazer;
  const P = def.palette;
  const BLAZER = P.jacket;
  const BLAZER_DARK = P.jacketDark;
  const LAPEL = P.lapel;
  const SLEEVE = P.sleeve;
  const TEE = P.tee;
  const TEE_SHADE = P.teeShade;
  const PANTS = P.pants;
  const PANTS_LIGHT = P.pantsLight;
  const SHOE = P.shoe;
  const has = (e: NonNullable<OutfitDef['extras']>[number]) => !!def.extras?.includes(e);
  // معرّفات التدرّج لكل زيّ (عشان لو ظهر أكتر من زيّ في نفس الصفحة ما يتخلطوش)
  const tieColor = outfit === 'party' ? '#f59e0b' : outfit === 'school' ? '#7c3aed' : outfit === 'captain' ? '#facc15' : outfit === 'magician' ? '#a855f7' : outfit === 'cowboy' ? '#fde68a' : outfit === 'gondolier' ? '#dc2626' : '#dc2626';
  const gBody = `abu-blazer-g-${outfit}`;
  const gSleeve = `abu-sleeve-g-${outfit}`;

  return (
    <svg
      viewBox="-20 0 240 270"
      className={className}
      role="img"
      aria-label="أبو سفيان"
      style={{ overflow: 'visible' }}
    >
      <style>{`
        .abu-body { transform-origin: 100px 250px; animation: abu-bob 2.4s ease-in-out infinite; }
        .abu-body.is-happy { animation: abu-jump .55s ease-out 2; }
        .abu-body.is-sad { animation: abu-shake .45s ease-in-out 2; }
        .abu-body.is-walk { animation: abu-walk .32s ease-in-out infinite; }
        .abu-leg-l, .abu-leg-r { transform-box: fill-box; transform-origin: 50% 0%; }
        .abu-leg-l.is-walk { animation: abu-leg .32s ease-in-out infinite; }
        .abu-leg-r.is-walk { animation: abu-leg .32s ease-in-out infinite reverse; }
        .abu-ok { transform-origin: 64px 158px; animation: abu-ok 3.2s ease-in-out infinite; }
        .abu-ok.is-happy { animation: abu-ok-happy .5s ease-in-out 4; }
        .abu-give { transform-origin: 136px 158px; animation: abu-give .35s ease-out forwards; }
        .abu-mouth-talk { transform-box: fill-box; transform-origin: 50% 50%; animation: abu-talk .22s ease-in-out infinite; }
        .abu-blink { transform-box: fill-box; transform-origin: 50% 50%; animation: abu-blink 4.2s infinite; }
        @keyframes abu-bob { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-2.5px) } }
        @keyframes abu-jump { 0% { transform: translateY(0) } 40% { transform: translateY(-18px) } 100% { transform: translateY(0) } }
        @keyframes abu-shake { 0%,100% { transform: translateX(0) } 25% { transform: translateX(-5px) } 75% { transform: translateX(5px) } }
        @keyframes abu-walk { 0%,100% { transform: translateY(0) rotate(-1.5deg) } 50% { transform: translateY(-4px) rotate(1.5deg) } }
        @keyframes abu-leg { 0%,100% { transform: rotate(14deg) } 50% { transform: rotate(-14deg) } }
        @keyframes abu-ok { 0%,100% { transform: rotate(0deg) } 50% { transform: rotate(-3deg) } }
        @keyframes abu-ok-happy { 0%,100% { transform: rotate(0deg) } 50% { transform: rotate(-12deg) } }
        @keyframes abu-give { from { transform: rotate(0deg) } to { transform: rotate(-8deg) } }
        @keyframes abu-talk { 0%,100% { transform: scaleY(.45) } 50% { transform: scaleY(1) } }
        @keyframes abu-blink { 0%,94%,100% { transform: scaleY(1) } 96%,98% { transform: scaleY(.1) } }
        @media (prefers-reduced-motion: reduce) {
          .abu-body, .abu-leg-l, .abu-leg-r, .abu-ok, .abu-give, .abu-mouth-talk, .abu-blink { animation: none !important; }
        }
      `}</style>

      <defs>
        <clipPath id="abu-beard-clip">
          <path d="M56 100 C52 136 66 164 100 178 C134 164 148 136 144 100 C141 111 133 118 121 123 L79 123 C67 118 59 111 56 100Z" />
        </clipPath>
        <linearGradient id="abu-gray-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={GRAY} stopOpacity="0" />
          <stop offset="1" stopColor={GRAY} stopOpacity=".62" />
        </linearGradient>
        <linearGradient id={gBody} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={BLAZER_DARK} />
          <stop offset=".45" stopColor={BLAZER} />
          <stop offset="1" stopColor={BLAZER_DARK} />
        </linearGradient>
        <linearGradient id={gSleeve} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={P.sleeveDark} />
          <stop offset=".45" stopColor={SLEEVE} />
          <stop offset="1" stopColor={P.sleeveDark} />
        </linearGradient>
      </defs>

      {/* ظل الأرض */}
      <ellipse cx="100" cy="263" rx="56" ry="7" fill="rgba(15,23,42,.24)" />

      <g className={`abu-body ${happy ? 'is-happy' : sad ? 'is-sad' : walking ? 'is-walk' : ''}`}>
        {/* ── الرجلين (بنطلون كحلي غامق + حذاء) ── */}
        <g stroke={OUTLINE} strokeWidth="2.5" strokeLinejoin="round">
          <g className={`abu-leg-l ${walking ? 'is-walk' : ''}`}>
            <rect x="74" y="204" width="24" height="50" rx="7" fill={PANTS} />
            <path d="M78 214 V248" stroke={PANTS_LIGHT} strokeWidth="2" fill="none" />
            <path d="M64 251 h31 a5 5 0 0 1 5 5 v3 h-40 v-4 a4 4 0 0 1 4-4z" fill={SHOE} />
          </g>
          <g className={`abu-leg-r ${walking ? 'is-walk' : ''}`}>
            <rect x="102" y="204" width="24" height="50" rx="7" fill={PANTS} />
            <path d="M106 214 V248" stroke={PANTS_LIGHT} strokeWidth="2" fill="none" />
            <path d="M105 251 h31 a4 4 0 0 1 4 4 v4 h-40 v-3 a5 5 0 0 1 5-5z" fill={SHOE} />
          </g>
        </g>

        {/* ── الذراع الأخرى (يمين الشاشة): في الجيب، أو ممدودة وقت التسليم ── */}
        {handing ? (
          <g className="abu-give" stroke={OUTLINE} strokeLinejoin="round" strokeLinecap="round">
            <path d="M136 160 L166 186" fill="none" strokeWidth="26" />
            <path d="M136 160 L166 186" fill="none" stroke={SLEEVE} strokeWidth="21" />
            <circle cx="174" cy="192" r="10" fill={SKIN} strokeWidth="2.5" />
            <path d="M164 182 l7 5" stroke={TEE} strokeWidth="5" />
          </g>
        ) : (
          <g stroke={OUTLINE} strokeLinejoin="round" strokeLinecap="round">
            <path d="M138 160 L150 212" fill="none" strokeWidth="26" />
            <path d="M138 160 L150 212" fill="none" stroke={`url(#${gSleeve})`} strokeWidth="21" />
          </g>
        )}

        {/* ── الجسم: بليزر كحلي مفتوح + تيشيرت أبيض ── */}
        <g stroke={OUTLINE} strokeWidth="2.5" strokeLinejoin="round">
          <path d="M58 156 Q100 140 142 156 L148 222 Q100 234 52 222 Z" fill={`url(#${gBody})`} />
          {/* التيشيرت الأبيض (رقبة دائرية) */}
          <path d="M82 150 Q100 170 118 150 L124 226 Q100 232 76 226 Z" fill={TEE} />
          <path d="M84 152 Q100 168 116 152" fill="none" stroke={TEE_SHADE} strokeWidth="2.2" />
          <path d="M88 190 Q100 196 112 190" fill="none" stroke={TEE_SHADE} strokeWidth="1.6" opacity=".7" />
          {/* ياقات البليزر */}
          <path d="M80 148 L99 204 L84 214 L66 160 Z" fill={LAPEL} />
          <path d="M120 148 L101 204 L116 214 L134 160 Z" fill={LAPEL} />
          <path d="M80 148 L88 168 L76 166" fill="none" strokeWidth="2" />
          <path d="M120 148 L112 168 L124 166" fill="none" strokeWidth="2" />
        </g>
        {/* أزرار + جيوب */}
        <g stroke={OUTLINE} strokeWidth="1.8" strokeLinecap="round">
          <circle cx="114" cy="208" r="2.6" fill={BLAZER_DARK} />
          <circle cx="114" cy="220" r="2.6" fill={BLAZER_DARK} />
          <path d="M122 182 L134 180" fill="none" />
          <path d="M60 206 H78" fill="none" opacity=".7" />
        </g>

        {/* ── إضافات الزيّ على الجسم ── */}
        {has('quilt') && (
          <g fill="none" stroke={OUTLINE} strokeWidth="1.8" strokeLinecap="round" opacity=".5">
            <path d="M57 178 Q100 190 144 178" />
            <path d="M54 200 Q100 212 147 200" />
          </g>
        )}
        {has('vest') && (
          <g fill="none" strokeLinecap="round">
            {['M57 190 L79 194', 'M143 190 L121 194', 'M55 209 L78 213', 'M145 209 L122 213'].map((d) => (
              <g key={d}>
                <path d={d} stroke={OUTLINE} strokeWidth="8.6" />
                <path d={d} stroke="#e2e8f0" strokeWidth="5.4" />
              </g>
            ))}
          </g>
        )}
        {has('placket') && (
          <g>
            <path d="M100 172 V228" stroke="#c9c4ad" strokeWidth="2.2" fill="none" />
            {[184, 200, 216].map((y) => (
              <circle key={y} cx="100" cy={y} r="2.6" fill="#c9a15a" stroke={OUTLINE} strokeWidth="1.2" />
            ))}
          </g>
        )}
        {has('crescentPin') && (
          <g>
            <circle cx="128" cy="176" r="6.5" fill="#d4a437" stroke={OUTLINE} strokeWidth="1.2" />
            <circle cx="130.6" cy="174.6" r="5.4" fill={BLAZER} />
          </g>
        )}
        {has('pocketSquare') && (
          <path
            d="M121 183 L128 176 L135 180 L134 187 L122 187Z"
            fill={outfit === 'eid' || outfit === 'party' || outfit === 'royal' ? '#fbbf24' : '#f8fafc'}
            stroke={OUTLINE}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        )}
        {has('tape') && (
          <g fill="none" strokeLinecap="round">
            {['M82 148 Q79 190 90 222', 'M118 148 Q121 190 110 222'].map((d) => (
              <g key={d}>
                <path d={d} stroke={OUTLINE} strokeWidth="8.6" />
                <path d={d} stroke="#facc15" strokeWidth="5.4" />
              </g>
            ))}
            <path d="M79 172 h5 M79 184 h5 M80 196 h5 M80 208 h5 M121 172 h-5 M121 184 h-5 M120 196 h-5 M120 208 h-5" stroke={OUTLINE} strokeWidth="1.2" />
          </g>
        )}
        {has('florals') && (
          <g stroke={OUTLINE} strokeWidth="1">
            {([[64, 176, '#fb7185'], [70, 200, '#fde047'], [62, 213, '#fb7185'], [136, 176, '#fde047'], [131, 199, '#fb7185'], [139, 213, '#fde047']] as const).map(([x, y, c]) => (
              <g key={`${x}${y}`}>
                <circle cx={x} cy={y} r="4.4" fill={c} />
                <circle cx={x} cy={y} r="1.5" fill="#fff" stroke="none" />
              </g>
            ))}
          </g>
        )}
        {has('tie') && (
          <g stroke={OUTLINE} strokeWidth="1.8" strokeLinejoin="round">
            <path d="M93 156 L107 156 L110 166 L90 166Z" fill={tieColor} />
            <path d="M91 167 L109 167 L113 216 L100 226 L87 216Z" fill={tieColor} />
            <path d="M92 190 L110 197" stroke="#fca5a5" strokeWidth="2.2" fill="none" />
          </g>
        )}
        {has('scarf') && (
          <g stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round">
            <path d="M106 160 L126 160 L130 208 L108 210Z" fill="#dc2626" />
            <path d="M110 190 H128 M110 198 H129" stroke="#fff" strokeWidth="2" opacity=".85" fill="none" />
            <path d="M109 210 v6 M114 210 v7 M120 209 v7 M126 209 v6" stroke="#dc2626" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          </g>
        )}
        {has('badge') && (
          <g stroke={OUTLINE} strokeWidth="1.4" strokeLinejoin="round">
            <path d="M92 148 L124 178" stroke="#3b82f6" strokeWidth="2.2" fill="none" />
            <rect x="116" y="178" width="17" height="21" rx="2.5" fill="#fff" />
            <circle cx="124.5" cy="186" r="3.4" fill="#c58b5f" />
            <path d="M119 195 H130" stroke="#94a3b8" strokeWidth="2" />
          </g>
        )}

        {/* ── الذراع المرفوعة بعلامة OK (يسار الشاشة) ── */}
        {sad ? (
          <g stroke={OUTLINE} strokeLinejoin="round" strokeLinecap="round">
            <path d="M62 160 L50 212" fill="none" strokeWidth="26" />
            <path d="M62 160 L50 212" fill="none" stroke={SLEEVE} strokeWidth="21" />
            <circle cx="47" cy="222" r="10" fill={SKIN} strokeWidth="2.5" />
          </g>
        ) : (
          <g className={`abu-ok ${happy ? 'is-happy' : ''}`}>
            <g stroke={OUTLINE} strokeLinejoin="round" strokeLinecap="round" fill="none">
              <path d="M64 160 L34 206 L24 178" strokeWidth="26" />
              <path d="M64 160 L34 206 L24 178" stroke={SLEEVE} strokeWidth="21" />
            </g>
            <OkHand cx={22} cy={150} />
          </g>
        )}

        {/* ── الرقبة ── */}
        <rect x="88" y="128" width="24" height="26" rx="8" fill={SKIN_SHADE} stroke={OUTLINE} strokeWidth="2.5" />
        {has('scarf') && (
          <g stroke={OUTLINE} strokeWidth="2.5" strokeLinejoin="round">
            <path d="M76 146 Q100 166 124 146 L129 164 Q100 184 71 164Z" fill="#dc2626" />
            <path d="M82 152 L79 170 M93 158 L91 176 M107 158 L109 176 M118 152 L121 170" stroke="#fff" strokeWidth="2.2" opacity=".85" fill="none" />
          </g>
        )}

        {/* ── الأذنين ── */}
        <g stroke={OUTLINE} strokeWidth="2.5">
          <ellipse cx="57" cy="94" rx="7.5" ry="12" fill={SKIN} />
          <ellipse cx="143" cy="94" rx="7.5" ry="12" fill={SKIN} />
          <path d="M55 90 q3 4 0 9" fill="none" stroke={SKIN_SHADE} strokeWidth="1.6" />
          <path d="M145 90 q-3 4 0 9" fill="none" stroke={SKIN_SHADE} strokeWidth="1.6" />
        </g>

        {/* ── الوجه ── */}
        <ellipse cx="100" cy="92" rx="43" ry="48" fill={SKIN} stroke={OUTLINE} strokeWidth="2.8" />
        {/* لمسة ضوء على الجبهة والخدود */}
        <ellipse cx="100" cy="72" rx="24" ry="10" fill={SKIN_LIGHT} opacity=".35" />

        {/* ── اللحية الكثيفة ── */}
        <path
          d="M56 100 C52 136 66 164 100 178 C134 164 148 136 144 100 C141 111 133 118 121 123 L79 123 C67 118 59 111 56 100Z"
          fill={BEARD}
        />
        {/* ملح وفلفل: شيب يزيد ناحية الذقن وحواف الخدود */}
        <g clipPath="url(#abu-beard-clip)" fill="none" strokeLinecap="round">
          <rect x="50" y="120" width="100" height="62" fill="url(#abu-gray-g)" stroke="none" />
          <g stroke={BEARD_MID} strokeWidth="2.6" opacity=".85">
            <path d="M64 116 Q66 128 72 138" />
            <path d="M136 116 Q134 128 128 138" />
            <path d="M84 134 Q90 144 98 148" />
            <path d="M116 134 Q110 144 102 148" />
          </g>
          <g stroke={GRAY} strokeWidth="2.4" opacity=".95">
            <path d="M62 134 Q66 148 76 158" />
            <path d="M70 142 Q76 154 86 164" />
            <path d="M138 134 Q134 148 124 158" />
            <path d="M130 142 Q124 154 114 164" />
            <path d="M94 154 Q98 162 100 170" />
            <path d="M106 154 Q102 162 100 170" />
            <path d="M84 158 Q90 166 96 172" />
            <path d="M116 158 Q110 166 104 172" />
          </g>
          <g stroke={GRAY_DARK} strokeWidth="1.8" opacity=".9">
            <path d="M58 124 Q62 138 70 148" />
            <path d="M142 124 Q138 138 130 148" />
            <path d="M92 146 Q96 152 100 156" />
            <path d="M108 146 Q104 152 100 156" />
          </g>
        </g>
        <path
          d="M56 100 C52 136 66 164 100 178 C134 164 148 136 144 100"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />

        {/* ── الأنف ── */}
        <g>
          <path d="M96 98 Q94 108 92 113 M104 98 Q106 108 108 113" fill="none" stroke={SKIN_SHADE} strokeWidth="1.8" strokeLinecap="round" opacity=".55" />
          <path d="M91 113 Q92 120 100 120 Q108 120 109 113 Q104 109 100 110 Q96 109 91 113Z" fill={SKIN_LIGHT} stroke={SKIN_SHADE} strokeWidth="1.6" strokeLinejoin="round" />
          <ellipse cx="95" cy="116.5" rx="2.2" ry="1.6" fill={SKIN_SHADE} opacity=".8" />
          <ellipse cx="105" cy="116.5" rx="2.2" ry="1.6" fill={SKIN_SHADE} opacity=".8" />
        </g>

        {/* ── الشارب ── */}
        <path
          d="M72 128 Q82 116 100 122 Q118 116 128 128 Q116 138 100 132 Q84 138 72 128Z"
          fill={HAIR}
          stroke={OUTLINE}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M80 126 Q88 121 96 125 M104 125 Q112 121 120 126" fill="none" stroke={BEARD_MID} strokeWidth="1.6" strokeLinecap="round" opacity=".8" />

        {/* ── الفم ── */}
        {happy ? (
          <g>
            <path d="M85 135 Q100 160 115 135 Q100 140 85 135Z" fill="#5b1f1f" stroke={OUTLINE} strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M89 136 Q100 141 111 136 L109 140 Q100 144 91 140Z" fill="#fff" />
            <path d="M92 148 Q100 154 108 148 Q100 151 92 148Z" fill="#c25b5b" />
          </g>
        ) : sad ? (
          <path d="M89 146 Q100 138 111 146" fill="none" stroke="#7a4a3c" strokeWidth="3.4" strokeLinecap="round" />
        ) : talk ? (
          <ellipse className="abu-mouth-talk" cx="100" cy="141" rx="9.5" ry="7" fill="#5b1f1f" stroke={OUTLINE} strokeWidth="2.2" />
        ) : (
          <g>
            <path d="M87 137 Q100 148 113 137" fill="none" stroke="#7a4a3c" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M93 142 Q100 146 107 142" fill="none" stroke="#b5705c" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        )}

        {/* ── الخدود ── */}
        {happy && (
          <g fill="#e07a5f" opacity=".4">
            <ellipse cx="71" cy="106" rx="7" ry="4" />
            <ellipse cx="129" cy="106" rx="7" ry="4" />
          </g>
        )}

        {/* ── العينين ── */}
        <g className="abu-blink">
          {happy ? (
            <g fill="none" stroke={OUTLINE} strokeWidth="3.4" strokeLinecap="round">
              <path d="M74 94 Q83 84 92 94" />
              <path d="M108 94 Q117 84 126 94" />
            </g>
          ) : (
            <g>
              <path d="M73 94 Q83 85 93 94 Q83 101 73 94Z" fill="#fff" stroke={OUTLINE} strokeWidth="2.3" strokeLinejoin="round" />
              <path d="M107 94 Q117 85 127 94 Q117 101 107 94Z" fill="#fff" stroke={OUTLINE} strokeWidth="2.3" strokeLinejoin="round" />
              <circle cx={sad ? 83 : 85} cy={sad ? 94.5 : 93.5} r="4.4" fill="#2a170c" />
              <circle cx={sad ? 117 : 119} cy={sad ? 94.5 : 93.5} r="4.4" fill="#2a170c" />
              <circle cx="86.5" cy="92" r="1.4" fill="#fff" />
              <circle cx="120.5" cy="92" r="1.4" fill="#fff" />
              {/* جفن علوي ثقيل: نظرة هادئة */}
              <path d="M72 93 Q83 83 94 93" fill="none" stroke={OUTLINE} strokeWidth="3.2" strokeLinecap="round" />
              <path d="M106 93 Q117 83 128 93" fill="none" stroke={OUTLINE} strokeWidth="3.2" strokeLinecap="round" />
            </g>
          )}
        </g>

        {/* ── الحواجب ── */}
        <g stroke={HAIR} strokeWidth="6" strokeLinecap="round" fill="none">
          {sad ? (
            <g>
              <path d="M72 82 L93 74" />
              <path d="M128 82 L107 74" />
            </g>
          ) : happy ? (
            <g>
              <path d="M72 78 Q83 68 94 75" />
              <path d="M128 78 Q117 68 106 75" />
            </g>
          ) : (
            <g>
              <path d="M72 80 Q83 71 94 77" />
              <path d="M128 80 Q117 71 106 77" />
            </g>
          )}
        </g>

        {/* ── نضارة (حسب الزيّ) ── */}
        {has('glasses') && (
          <g fill="rgba(186,230,253,.22)" stroke={OUTLINE} strokeWidth="2.8">
            <circle cx="83" cy="94" r="12" />
            <circle cx="117" cy="94" r="12" />
            <path d="M95 93 Q100 89 105 93" fill="none" />
            <path d="M71 92 L58 90 M129 92 L142 90" fill="none" />
          </g>
        )}
        {has('sunglasses') && (
          <g stroke={OUTLINE} strokeWidth="2.6" strokeLinejoin="round">
            <path d="M67 87 H99 Q99 108 83 108 Q67 108 67 87Z" fill="#0b0b0f" />
            <path d="M101 87 H133 Q133 108 117 108 Q101 108 101 87Z" fill="#0b0b0f" />
            <path d="M99 90 H101 M67 90 L56 88 M133 90 L144 88" fill="none" />
            <path d="M72 92 L80 92 M106 92 L114 92" stroke="#fff" strokeWidth="2" opacity=".4" fill="none" />
          </g>
        )}

        {/* ── الشعر القصير المجعّد (قمة كثيفة + جوانب مخفّفة) ── */}
        <g fill={HAIR} stroke={OUTLINE} strokeWidth="2">
          <path d="M55 90 C48 58 64 36 100 34 C136 36 152 58 145 90 C142 74 134 66 122 62 C108 59 92 59 78 62 C66 66 58 74 55 90Z" />
          {[60, 70, 81, 92, 103, 114, 125, 135, 143].map((x, i) => (
            <circle key={`r1${x}`} cx={x} cy={i % 2 ? 49 : 54} r={i === 0 || i === 8 ? 7 : 9} />
          ))}
          {[68, 80, 92, 104, 116, 128].map((x, i) => (
            <circle key={`r2${x}`} cx={x} cy={i % 2 ? 38 : 42} r="9.5" />
          ))}
          {[86, 100, 114].map((x, i) => (
            <circle key={`r3${x}`} cx={x} cy={i % 2 ? 31 : 33} r="8" />
          ))}
        </g>
        {/* لمعة على الجعدات */}
        <g fill="#4b3a2f" opacity=".55">
          <circle cx="90" cy="36" r="2.4" />
          <circle cx="112" cy="40" r="2.2" />
          <circle cx="76" cy="50" r="2" />
          <circle cx="126" cy="52" r="2" />
        </g>
        {/* السوالف: تنزل من الشعر وتتصل باللحية */}
        <g fill={HAIR} stroke="none">
          <path d="M55 88 Q53 100 56 112 Q60 104 61 92Z" />
          <path d="M145 88 Q147 100 144 112 Q140 104 139 92Z" />
        </g>

        {/* ── غطاء الرأس (حسب الزيّ) ── */}
        {(def.hat === 'hardhat' || def.hat === 'hardhatWhite') && (
          <g stroke={OUTLINE} strokeWidth="2.6" strokeLinejoin="round">
            <path d="M55 66 C53 28 77 16 100 16 C123 16 147 28 145 66 Z" fill={def.hat === 'hardhat' ? '#facc15' : '#f8fafc'} />
            <path d="M93 16 H107 V66 H93Z" fill={def.hat === 'hardhat' ? '#eab308' : '#cbd5e1'} />
            {def.hat === 'hardhatWhite' && <path d="M56 56 Q100 46 144 56 L145 63 Q100 53 55 63Z" fill="#3b82f6" />}
            <path d="M46 65 Q100 73 154 65 L152 71 Q100 80 48 71Z" fill={def.hat === 'hardhat' ? '#eab308' : '#cbd5e1'} />
            <path d="M66 44 Q78 30 90 26" stroke="#fff" strokeWidth="3" fill="none" opacity=".55" strokeLinecap="round" />
          </g>
        )}
        {def.hat === 'taqiyah' && (
          <g stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round">
            <path d="M64 64 C62 8 138 8 136 64 Q100 72 64 64Z" fill="#ffffff" />
            <path d="M70 54 Q100 62 130 54 M78 42 Q100 49 122 42 M88 30 Q100 35 112 30" stroke="#cbd5e1" strokeWidth="1.8" fill="none" />
          </g>
        )}
        {def.hat === 'cap' && (
          <g stroke={OUTLINE} strokeWidth="2.6" strokeLinejoin="round">
            <path d="M56 66 C54 24 78 14 100 14 C122 14 146 24 144 66 Z" fill="#38bdf8" />
            <circle cx="100" cy="14" r="3.2" fill="#0284c7" />
            <path d="M52 66 Q100 62 148 66 Q100 78 52 66Z" fill="#0ea5e9" />
          </g>
        )}
        {def.hat === 'beanie' && (
          <g stroke={OUTLINE} strokeWidth="2.6" strokeLinejoin="round">
            <path d="M56 66 C54 22 78 12 100 12 C122 12 146 22 144 66 Z" fill="#dc2626" />
            <path d="M72 22 V56 M86 16 V56 M100 14 V56 M114 16 V56 M128 22 V56" stroke="#b91c1c" strokeWidth="2" fill="none" />
            <rect x="52" y="56" width="96" height="14" rx="6" fill="#f8fafc" />
            <circle cx="100" cy="10" r="8" fill="#f8fafc" />
          </g>
        )}
        {def.hat === 'tarboosh' && (
          <g stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round">
            <path d="M70 64 L72 18 Q100 8 128 18 L130 64 Q100 70 70 64Z" fill="#b91c1c" />
            <path d="M100 14 Q120 6 126 28" fill="none" stroke="#111" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="126" cy="30" r="3.4" fill="#111" />
          </g>
        )}
        {def.hat === 'headset' && (
          <g stroke={OUTLINE} strokeWidth="2.2" strokeLinejoin="round">
            <path d="M56 84 C50 14 150 14 144 84" fill="none" stroke="#111827" strokeWidth="6" />
            <rect x="47" y="80" width="12" height="26" rx="5" fill="#7c3aed" />
            <rect x="141" y="80" width="12" height="26" rx="5" fill="#7c3aed" />
            <path d="M50 104 Q52 128 78 126" fill="none" stroke="#111827" strokeWidth="3" />
            <circle cx="80" cy="126" r="4" fill="#111827" />
          </g>
        )}
        {def.hat === 'courierCap' && (
          <g stroke={OUTLINE} strokeWidth="2.6" strokeLinejoin="round">
            <path d="M56 66 C54 24 78 14 100 14 C122 14 146 24 144 66 Z" fill="#f59e0b" />
            <circle cx="100" cy="38" r="7" fill="#111827" />
            <path d="M52 66 Q100 62 148 66 Q100 80 52 66Z" fill="#b45309" />
          </g>
        )}
        {def.hat === 'captain' && (
          <g stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round">
            <path d="M54 64 C52 22 148 22 146 64Z" fill="#0f172a" />
            <path d="M56 56 H144 V64 H56Z" fill="#1e293b" />
            <circle cx="100" cy="44" r="7" fill="#facc15" />
            <path d="M58 64 Q100 74 142 64 L140 70 Q100 80 60 70Z" fill="#000" />
          </g>
        )}
        {def.hat === 'crown' && (
          <g stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round">
            <path d="M62 50 L66 16 L82 32 L100 8 L118 32 L134 16 L138 50Z" fill="#fbbf24" />
            <rect x="62" y="44" width="76" height="9" fill="#d4a437" />
            <circle cx="100" cy="24" r="3.4" fill="#ef4444" stroke="none" />
            <circle cx="72" cy="32" r="2.6" fill="#60a5fa" stroke="none" />
            <circle cx="128" cy="32" r="2.6" fill="#34d399" stroke="none" />
          </g>
        )}
        {def.hat === 'safari' && (
          <g stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round">
            <path d="M64 62 C62 20 138 20 136 62Z" fill={def.hatColor ?? '#b8a26a'} />
            <path d="M64 54 H136 V62 H64Z" fill="#6b5b3a" />
            <path d="M38 64 Q100 80 162 64 Q100 54 38 64Z" fill={def.hatColor ?? '#a8935a'} />
          </g>
        )}
        {def.hat === 'knight' && (
          <g stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round">
            <path d="M56 72 C54 18 146 18 144 72 L134 72 V60 H66 V72Z" fill="#cbd5e1" />
            <path d="M92 20 V60 H108 V20Z" fill="#94a3b8" />
            <path d="M100 18 Q120 -2 140 14 Q124 14 118 26Z" fill="#dc2626" />
          </g>
        )}
        {def.hat === 'cowboy' && (
          <g stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round">
            <path d="M68 62 C66 22 134 22 132 62Z" fill="#8b5a2b" />
            <path d="M68 54 H132 V62 H68Z" fill="#3b2a1a" />
            <path d="M30 60 Q56 80 100 72 Q144 80 170 60 Q150 58 132 62 Q100 66 68 62 Q50 58 30 60Z" fill="#a0693a" />
          </g>
        )}
        {def.hat === 'pharaoh' && (
          <g stroke={OUTLINE} strokeWidth="2.2" strokeLinejoin="round">
            <path d="M56 66 C54 22 146 22 144 66Z" fill="#d4a437" />
            <path d="M52 66 L56 124 L76 118 L70 66Z M148 66 L144 124 L124 118 L130 66Z" fill="#d4a437" />
            <path d="M62 50 H138 M60 60 H140 M56 100 L72 96 M56 112 L74 108 M144 100 L128 96 M144 112 L126 108" stroke="#1d4ed8" strokeWidth="3" fill="none" />
            <path d="M100 26 q8 -8 6 -16 q-6 4 -6 10z" fill="#16a34a" />
          </g>
        )}
        {def.hat === 'topHat' && (
          <g stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round">
            <path d="M70 62 L74 -2 H126 L130 62Z" fill="#111827" />
            <path d="M72 50 H128 V40 H73Z" fill="#7c3aed" />
            <path d="M52 64 Q100 74 148 64 Q100 56 52 64Z" fill="#111827" />
          </g>
        )}
        {def.hat === 'hood' && (
          <g fill="none" strokeLinecap="round">
            <path d="M46 108 C36 18 164 18 154 108" stroke={OUTLINE} strokeWidth="18" />
            <path d="M46 108 C36 18 164 18 154 108" stroke="#f1f5f9" strokeWidth="13" />
          </g>
        )}
        {def.hat === 'headband' && (
          <g stroke={OUTLINE} strokeWidth="2.2" strokeLinejoin="round">
            <path d="M54 62 Q100 52 146 62 V70 Q100 60 54 70Z" fill="#dc2626" />
            <path d="M146 64 L166 58 L160 72 L168 80 L148 72Z" fill="#dc2626" />
            <path d="M92 58 H108 V66 H92Z" fill="#f1f5f9" />
          </g>
        )}
        {def.hat === 'mask' && (
          <g stroke={OUTLINE} strokeWidth="3" strokeLinejoin="round">
            <path d="M60 80 H140 V104 Q140 114 130 114 H112 L100 108 L88 114 H70 Q60 114 60 104Z" fill="rgba(56,189,248,.35)" />
            <path d="M54 92 H60 M140 92 H146" stroke="#0f172a" strokeWidth="6" />
            <path d="M148 98 V22 Q148 12 158 12" fill="none" stroke="#f59e0b" strokeWidth="6" strokeLinecap="round" />
          </g>
        )}
        {def.hat === 'helmet' && (
          <g>
            <circle cx="100" cy="84" r="68" fill="rgba(186,230,253,.16)" stroke="#e5e7eb" strokeWidth="7" />
            <path d="M52 52 Q70 28 100 22" fill="none" stroke="#fff" strokeWidth="5" opacity=".55" strokeLinecap="round" />
          </g>
        )}
        {def.hat === 'bone' && (
          <g stroke={OUTLINE} strokeWidth="2.2" strokeLinejoin="round">
            <path d="M56 60 Q100 50 144 60 V68 Q100 58 56 68Z" fill="#8a5a2b" />
            <path d="M88 52 h24 a4 4 0 1 1 0 8 h-24 a4 4 0 1 1 0 -8z" fill="#f8fafc" />
          </g>
        )}
        {def.hat === 'turban' && (
          <g stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round">
            <path d="M54 66 C50 22 150 22 146 66 Q100 76 54 66Z" fill="#f8fafc" />
            <path d="M58 56 Q100 40 142 56 M62 44 Q100 30 138 44 M56 66 Q100 76 144 66" fill="none" stroke="#cbd5e1" strokeWidth="2" />
            <circle cx="100" cy="50" r="7" fill="#dc2626" />
            <path d="M100 42 q10 -16 20 -18 q-6 10 -8 18" fill="#16a34a" />
          </g>
        )}
        {def.hat === 'pirate' && (
          <g stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round">
            <path d="M36 62 Q100 4 164 62 Q100 74 36 62Z" fill="#111827" />
            <path d="M42 60 Q100 10 158 60" fill="none" stroke="#fbbf24" strokeWidth="2" />
            <circle cx="100" cy="42" r="6.4" fill="#f8fafc" /><path d="M96 48 h8 M97 40 h1 M102 40 h1" stroke="#111" strokeWidth="1.6" />
            <path d="M68 88 H132" stroke="#111" strokeWidth="2.4" /><path d="M64 80 h26 q4 10 -4 16 h-18 q-8 -6 -4 -16z" fill="#111" />
          </g>
        )}
        {def.hat === 'jingasa' && (
          <g stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round">
            <path d="M28 66 L100 10 L172 66 Q100 78 28 66Z" fill="#d6b36a" />
            <path d="M60 52 Q100 62 140 52 M44 60 Q100 72 156 60" fill="none" stroke="#a8803a" strokeWidth="2" />
            <path d="M80 70 Q100 78 120 70" fill="none" stroke="#7c2d12" strokeWidth="3" />
          </g>
        )}
        {def.hat === 'wizard' && (
          <g stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round">
            <path d="M44 66 Q100 78 156 66 L132 60 Q112 20 126 -6 Q96 8 72 60Z" fill="#4338ca" />
            <path d="M44 66 Q100 78 156 66 Q100 56 44 66Z" fill="#312e81" />
            <circle cx="104" cy="30" r="2.4" fill="#fde047" stroke="none" /><circle cx="92" cy="46" r="2" fill="#fde047" stroke="none" /><circle cx="116" cy="44" r="1.8" fill="#fde047" stroke="none" />
          </g>
        )}
        {def.hat === 'boater' && (
          <g stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round">
            <path d="M68 62 C66 36 134 36 132 62Z" fill="#e8d28f" />
            <path d="M68 54 H132 V62 H68Z" fill="#dc2626" />
            <path d="M40 64 Q100 78 160 64 Q100 58 40 64Z" fill="#d9c07a" />
          </g>
        )}
        {def.hat === 'laurel' && (
          <g stroke={OUTLINE} strokeWidth="1.4" strokeLinejoin="round" fill="#16a34a">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <g key={i}>
                <ellipse cx={58 + i * 3} cy={62 - i * 9} rx="7" ry="3.4" transform={`rotate(${-60 + i * 8} ${58 + i * 3} ${62 - i * 9})`} fill="#f5c542" />
                <ellipse cx={142 - i * 3} cy={62 - i * 9} rx="7" ry="3.4" transform={`rotate(${60 - i * 8} ${142 - i * 3} ${62 - i * 9})`} fill="#f5c542" />
              </g>
            ))}
            <path d="M100 18 l3 7 h7 l-5.6 4.4 2 7 l-6.4 -4.2 l-6.4 4.2 l2 -7 l-5.6 -4.4 h7z" fill="#fde047" />
          </g>
        )}
        {def.hat === 'party' && (
          <g stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round">
            <path d="M72 48 L124 46 L100 -4Z" fill="#a855f7" />
            <path d="M80 40 L106 38 M87 28 L102 27" stroke="#fde047" strokeWidth="3" fill="none" strokeLinecap="round" />
            <circle cx="100" cy="-4" r="5.4" fill="#fde047" />
          </g>
        )}
      </g>
    </svg>
  );
}
