// ============================================================
// خلفية الهيرو (مكتب ليلي بنفسجي): رفوف كتب + مصباح + نافذة بقمر ومسجد
// SVG فقط بدون صور خارجية — مكوّن سيرفر، ومخفي عن قارئات الشاشة.
// يُعرض من الصفحة الرئيسية فقط عندما يفعّله المدير من «محتوى الموقع».
// ============================================================

import type { ReactNode } from 'react';

const BOOK_COLORS = ['#7c5cd6', '#e8a6bd', '#eec968', '#4b3a99', '#c9bfe6', '#b2477a', '#5d4bb5', '#d98b4a'];

// أرفف الكتب (مواضع ثابتة بدون عشوائية لتفادي اختلاف الـ hydration)
function Shelf({ x, y, w, seed }: { x: number; y: number; w: number; seed: number }) {
  const books: ReactNode[] = [];
  let cx = x + 8;
  let i = seed;
  while (cx < x + w - 14) {
    const bw = 12 + ((i * 7) % 11);
    const bh = 54 + ((i * 13) % 34);
    const lean = i % 9 === 0 ? -6 : 0;
    books.push(
      <rect
        key={`${seed}-${i}`}
        x={cx}
        y={y - bh}
        width={bw}
        height={bh}
        rx={2}
        fill={BOOK_COLORS[i % BOOK_COLORS.length]}
        transform={lean ? `rotate(${lean} ${cx + bw} ${y})` : undefined}
        opacity={0.92}
      />
    );
    cx += bw + 2;
    i += 3;
  }
  return (
    <g>
      {books}
      {/* لوح الرف + شريط إضاءة دافئ تحته */}
      <rect x={x} y={y} width={w} height={9} rx={3} fill="#2a1d57" />
      <rect x={x} y={y + 9} width={w} height={5} fill="url(#hb-strip)" />
      <rect x={x} y={y + 14} width={w} height={46} fill="url(#hb-strip-glow)" />
    </g>
  );
}

export function HeroBackdrop() {
  return (
    <div className="hero-scene" aria-hidden="true">
      <svg
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        className="hero-scene-svg"
        focusable="false"
      >
        <defs>
          <linearGradient id="hb-wall" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#1b1245" />
            <stop offset="0.55" stopColor="#241659" />
            <stop offset="1" stopColor="#120b30" />
          </linearGradient>
          <linearGradient id="hb-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#201a63" />
            <stop offset="1" stopColor="#4a2f86" />
          </linearGradient>
          <linearGradient id="hb-desk" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#5a3d3a" />
            <stop offset="0.12" stopColor="#3a2630" />
            <stop offset="1" stopColor="#170f2b" />
          </linearGradient>
          <linearGradient id="hb-strip" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#ffb347" />
            <stop offset="1" stopColor="#ffd27a" />
          </linearGradient>
          <linearGradient id="hb-strip-glow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffb347" stopOpacity="0.35" />
            <stop offset="1" stopColor="#ffb347" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="hb-lamp-glow" cx="0.5" cy="0.15" r="0.75">
            <stop offset="0" stopColor="#ffd9a0" stopOpacity="0.85" />
            <stop offset="0.35" stopColor="#ffb86b" stopOpacity="0.28" />
            <stop offset="1" stopColor="#ffb86b" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="hb-moon-glow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#fff7d6" stopOpacity="0.55" />
            <stop offset="1" stopColor="#fff7d6" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="hb-vignette" cx="0.5" cy="0.45" r="0.8">
            <stop offset="0.55" stopColor="#0a0620" stopOpacity="0" />
            <stop offset="1" stopColor="#0a0620" stopOpacity="0.7" />
          </radialGradient>
        </defs>

        {/* الجدار */}
        <rect width="1600" height="900" fill="url(#hb-wall)" />

        {/* ───── النافذة (يمين): سماء ليلية + قمر + مسجد ───── */}
        <g>
          <rect x="1010" y="60" width="520" height="640" rx="10" fill="url(#hb-sky)" />
          <circle cx="1390" cy="170" r="110" fill="url(#hb-moon-glow)" />
          <circle cx="1390" cy="170" r="38" fill="#fff4cf" />
          <circle cx="1402" cy="162" r="34" fill="#f1e2b0" opacity="0.5" />
          {/* نجوم */}
          <g className="hero-stars" fill="#ffffff">
            <circle cx="1100" cy="130" r="2.2" />
            <circle cx="1210" cy="210" r="1.8" />
            <circle cx="1290" cy="110" r="2" />
            <circle cx="1480" cy="260" r="1.8" />
            <circle cx="1150" cy="300" r="1.6" />
            <circle cx="1330" cy="280" r="2.2" />
          </g>
          {/* المسجد: قبة + مئذنتان */}
          <g fill="#2a1a66" opacity="0.95">
            <rect x="1230" y="470" width="190" height="230" />
            <path d="M1245 470a80 80 0 0 1 160 0Z" />
            <rect x="1321" y="372" width="8" height="26" />
            <circle cx="1325" cy="366" r="7" />
            <rect x="1455" y="360" width="26" height="340" />
            <path d="M1450 360l18-46 18 46Z" />
            <rect x="1090" y="440" width="22" height="260" />
            <path d="M1086 440l15-40 15 40Z" />
          </g>
          {/* إضاءة نوافذ المسجد */}
          <g fill="#ffc86b" opacity="0.8">
            <rect x="1268" y="560" width="10" height="26" rx="5" />
            <rect x="1320" y="560" width="10" height="26" rx="5" />
            <rect x="1372" y="560" width="10" height="26" rx="5" />
            <rect x="1462" y="450" width="8" height="18" rx="4" />
          </g>
          {/* رمز الكود </> مضيء على الزجاج */}
          <g
            className="hero-code"
            fill="none"
            stroke="#9b7bff"
            strokeWidth="14"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.5"
          >
            <path d="M1170 300l-52 50 52 50" />
            <path d="M1252 285l-34 130" />
            <path d="M1300 300l52 50-52 50" />
          </g>
          {/* إطار النافذة وقواطعها */}
          <g fill="none" stroke="#150d38" strokeWidth="12">
            <rect x="1010" y="60" width="520" height="640" rx="10" />
            <path d="M1270 60v640M1010 330h520" />
          </g>
        </g>

        {/* ───── الرفوف (يسار) ───── */}
        <g>
          <rect x="30" y="60" width="520" height="560" fill="#1a1040" opacity="0.55" />
          <Shelf x={40} y={190} w={500} seed={1} />
          <Shelf x={40} y={330} w={500} seed={4} />
          <Shelf x={40} y={470} w={500} seed={7} />
          {/* كرة أرضية على الرف الأعلى */}
          <g>
            <circle cx="150" cy="130" r="42" fill="#c98c3a" />
            <path d="M108 130h84M150 88v84" stroke="#7a4a18" strokeWidth="3" fill="none" />
            <ellipse cx="150" cy="130" rx="20" ry="42" fill="none" stroke="#7a4a18" strokeWidth="3" />
            <rect x="143" y="172" width="14" height="16" fill="#3a2a55" />
          </g>
          {/* إطار صغير على الرف */}
          <rect x="400" y="236" width="96" height="84" rx="4" fill="#2b2160" stroke="#8d77e0" strokeWidth="4" />
          <path d="M432 256l34 22-34 22Z" fill="#eec968" />
        </g>

        {/* ───── المصباح المعلّق ───── */}
        <g>
          <ellipse cx="800" cy="260" rx="360" ry="330" fill="url(#hb-lamp-glow)" />
          <rect x="797" y="0" width="6" height="150" fill="#0d0820" />
          <path d="M730 215c0-48 32-72 70-72s70 24 70 72Z" fill="#0f0a26" />
          <ellipse cx="800" cy="216" rx="70" ry="9" fill="#ffd9a0" />
        </g>

        {/* ───── المكتب ───── */}
        <g>
          <rect x="0" y="700" width="1600" height="200" fill="url(#hb-desk)" />
          <rect x="0" y="700" width="1600" height="6" fill="#7a5348" opacity="0.7" />
          {/* لابتوب */}
          <g>
            <path d="M1040 700l50-150h330l30 150Z" fill="#0f0b24" />
            <path d="M1050 700l44-136h316l26 136Z" fill="#1d1545" opacity="0.8" />
          </g>
          {/* حامل أقلام */}
          <g>
            <rect x="800" y="610" width="90" height="100" rx="12" fill="#1c1442" stroke="#6a58aa" strokeWidth="3" />
            <g stroke="#0d0820" strokeWidth="6" strokeLinecap="round">
              <path d="M820 610l-12-62" />
              <path d="M840 610l4-70" />
              <path d="M860 610l16-58" />
            </g>
            <path d="M834 640l-6 6M856 668l8 4" stroke="#9b7bff" strokeWidth="3" />
          </g>
          {/* نبتة */}
          <g>
            <rect x="60" y="640" width="70" height="62" rx="8" fill="#3a2a66" />
            <path d="M95 640c-30-40-20-90 0-110 20 20 30 70 0 110Z" fill="#2f7a55" />
            <path d="M95 640c-44-18-62-52-56-86 38 8 62 40 56 86Z" fill="#3b9a68" />
            <path d="M95 640c44-18 62-52 56-86-38 8-62 40-56 86Z" fill="#2a6f4b" />
          </g>
        </g>

        {/* تعتيم حواف + تعتيم يمين خلف النص لوضوح القراءة */}
        <rect width="1600" height="900" fill="url(#hb-vignette)" />
      </svg>
      <div className="hero-scene-shade" />
    </div>
  );
}
