'use client';

// ============================================================
// خلفيات المحل — كل مرحلة (1-100) لها محل/مكان بشكل مختلف: حيطة + ديكور + أرضية.
// 11-20 («السنة والسوق»): رمضان، مخزن الاستلام، العيد، ورشة التصنيع، الصيف، غلاء الدولار، المدارس، الشتا، خط الإنتاج، رأس السنة.
// الحيطة SVG (viewBox 160×60 مع slice) تغطي أعلى 58% من المسرح، والأرضية CSS تحتها.
// لإضافة/تعديل خلفية: عدّل الدالة المناسبة في SCENES أو عنصر FLOORS.
// ============================================================

import React from 'react';

const W = 160;
const H = 60;

/** لافتة/إطار بسيط */
const Frame = ({ x, y, w, h, fill = '#fff', stroke = '#5a3418' }: { x: number; y: number; w: number; h: number; fill?: string; stroke?: string }) => (
  <rect x={x} y={y} width={w} height={h} rx="1" fill={fill} stroke={stroke} strokeWidth="1.2" />
);

function Window({ x, y, w, h, sky, children }: { x: number; y: number; w: number; h: number; sky: [string, string]; children?: React.ReactNode }) {
  const id = `win-${x}-${y}`;
  return (
    <g>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} />
          <stop offset="1" stopColor={sky[1]} />
        </linearGradient>
        <clipPath id={`${id}-c`}>
          <rect x={x} y={y} width={w} height={h} />
        </clipPath>
      </defs>
      <rect x={x - 2} y={y - 2} width={w + 4} height={h + 4} rx="1.5" fill="#4a2c14" />
      <g clipPath={`url(#${id}-c)`}>
        <rect x={x} y={y} width={w} height={h} fill={`url(#${id})`} />
        {children}
      </g>
      <path d={`M${x + w / 2} ${y} V${y + h} M${x} ${y + h / 2} H${x + w}`} stroke="#4a2c14" strokeWidth="1.2" />
      <path d={`M${x + 2} ${y + 2} l6 0 l-6 8z`} fill="#fff" opacity=".25" />
    </g>
  );
}

const Mannequin = ({ x, color }: { x: number; color: string }) => (
  <g>
    <rect x={x - 0.6} y="44" width="1.2" height="12" fill="#444" />
    <ellipse cx={x} cy="57.5" rx="4" ry="1" fill="#222" opacity=".5" />
    <circle cx={x} cy="28" r="2.6" fill="#e5d3bd" />
    <path d={`M${x - 6} 33 Q${x} 30 ${x + 6} 33 L${x + 5} 46 Q${x} 48 ${x - 5} 46Z`} fill={color} stroke="#0003" strokeWidth=".5" />
  </g>
);

const SCENES: Record<number, () => React.ReactNode> = {
  // 1 — أول يوم: محل صباحي مشمس بشباك كبير على الشارع
  1: () => (
    <>
      <defs>
        <linearGradient id="s1w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff1d6" /><stop offset="1" stopColor="#f6cf98" /></linearGradient>
      </defs>
      <rect width={W} height={H} fill="url(#s1w)" />
      <Window x={96} y={8} w={46} h={34} sky={['#9ad8ff', '#ffe9b8']}>
        <circle cx="106" cy="18" r="5" fill="#ffd84d" />
        <path d="M96 42 V30 h6 v-6 h8 v10 h6 v-8 h10 v14 h8 v-12 h8 V42Z" fill="#8aa0b8" opacity=".85" />
        <path d="M96 42 V36 h10 v-4 h8 v8 h14 v-6 h14 v8Z" fill="#6b84a0" />
      </Window>
      <Frame x={20} y={12} w={18} h={24} fill="#fff7e6" />
      <path d="M24 30 l5 -8 l5 8z" fill="#f97316" /><circle cx="29" cy="19" r="2.4" fill="#fbbf24" />
      <rect x="62" y="40" width="3" height="14" fill="#6b3f1d" /><circle cx="63.5" cy="36" r="7" fill="#4caf50" /><circle cx="59" cy="39" r="4.5" fill="#66bb6a" />
      <rect x="2" y="49" width="14" height="9" rx="1" fill="#a86a38" />
    </>
  ),
  // 2 — الزباين بتزيد: حيطة طوب + رفوف ملابس مطوية
  2: () => (
    <>
      <rect width={W} height={H} fill="#b5543a" />
      {Array.from({ length: 10 }).map((_, r) => (
        <g key={r} stroke="#8a3a26" strokeWidth=".6" opacity=".7">
          <path d={`M0 ${r * 6} H${W}`} />
          {Array.from({ length: 14 }).map((_, c) => <path key={c} d={`M${c * 12 + (r % 2 ? 6 : 0)} ${r * 6} v6`} />)}
        </g>
      ))}
      {[18, 38].map((y) => (
        <g key={y}>
          <rect x="8" y={y} width="62" height="2.4" fill="#5a3418" />
          {['#f97316', '#fff', '#6366f1', '#10b981', '#e5e7eb', '#f43f5e', '#0ea5e9'].map((c, i) => (
            <rect key={i} x={10 + i * 8.4} y={y - 6} width="7.4" height="6" rx=".8" fill={c} stroke="#0003" strokeWidth=".4" />
          ))}
        </g>
      ))}
      <rect x="96" y="14" width="40" height="28" rx="2" fill="#1f2937" stroke="#5a3418" strokeWidth="1.5" />
      <text x="116" y="26" textAnchor="middle" fontSize="7" fontWeight="900" fill="#fbbf24">NEW</text>
      <text x="116" y="36" textAnchor="middle" fontSize="5" fontWeight="800" fill="#fff">ARRIVALS</text>
      <path d="M142 0 v10 M150 0 v8" stroke="#222" strokeWidth=".6" /><circle cx="142" cy="11" r="2" fill="#fde68a" /><circle cx="150" cy="9" r="2" fill="#fde68a" />
    </>
  ),
  // 3 — أول اعتراض: حيطة تركواز + مانيكانات ومراية
  3: () => (
    <>
      <defs><linearGradient id="s3w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1b8a8f" /><stop offset="1" stopColor="#4fc3c8" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s3w)" />
      <rect y="46" width={W} height="14" fill="#0f6e73" opacity=".5" />
      <ellipse cx="80" cy="26" rx="13" ry="17" fill="#e8f6ff" stroke="#c9a15a" strokeWidth="2.2" />
      <path d="M72 14 q6 -3 10 2" stroke="#fff" strokeWidth="1.6" fill="none" opacity=".8" />
      <Mannequin x={30} color="#f97316" />
      <Mannequin x={50} color="#6366f1" />
      <Mannequin x={112} color="#10b981" />
      <Mannequin x={132} color="#e11d48" />
    </>
  ),
  // 4 — ساعة الذروة: ستايل صناعي، مواسير وإضاءة معلّقة وساعة كبيرة
  4: () => (
    <>
      <rect width={W} height={H} fill="#5b6572" />
      <rect y="0" width={W} height="9" fill="#3a424d" />
      <path d="M0 4 H160 M0 7 H160" stroke="#9aa5b1" strokeWidth="1.6" />
      {[30, 80, 130].map((x) => (
        <g key={x}><path d={`M${x} 7 v9`} stroke="#222" strokeWidth=".6" /><path d={`M${x - 5} 22 l2 -6 h6 l2 6z`} fill="#222" /><ellipse cx={x} cy="23" rx="6" ry="2" fill="#fde68a" opacity=".85" /></g>
      ))}
      <circle cx="80" cy="36" r="11" fill="#f8fafc" stroke="#111" strokeWidth="2" />
      <path d="M80 36 V28 M80 36 L86 39" stroke="#111" strokeWidth="1.6" strokeLinecap="round" />
      {Array.from({ length: 12 }).map((_, i) => <circle key={i} cx={80 + 8.6 * Math.sin((i * Math.PI) / 6)} cy={36 - 8.6 * Math.cos((i * Math.PI) / 6)} r=".6" fill="#111" />)}
      <rect x="8" y="26" width="34" height="22" fill="#444c57" stroke="#222" strokeWidth="1" />
      <path d="M8 34 H42 M8 41 H42 M25 26 V48" stroke="#222" strokeWidth=".6" />
      <rect x="118" y="24" width="34" height="24" fill="#fbbf24" stroke="#222" strokeWidth="1" />
      <text x="135" y="39" textAnchor="middle" fontSize="7" fontWeight="900" fill="#111">RUSH!</text>
    </>
  ),
  // 5 — VIP: ستائر حمراء وثريا وإطارات ذهبية
  5: () => (
    <>
      <defs><linearGradient id="s5w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a1f4a" /><stop offset="1" stopColor="#2d2b6e" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s5w)" />
      <path d="M0 0 h26 q-4 20 -2 60 h-24z" fill="#9b1c2c" /><path d="M160 0 h-26 q4 20 2 60 h24z" fill="#9b1c2c" />
      <path d="M8 0 q2 30 0 60 M16 0 q2 30 0 60 M152 0 q-2 30 0 60 M144 0 q-2 30 0 60" stroke="#6d1220" strokeWidth="1" fill="none" />
      <path d="M80 0 v8" stroke="#d4a437" strokeWidth=".8" />
      <g fill="#fde68a" stroke="#d4a437" strokeWidth=".8">
        <path d="M68 12 h24 l-3 6 h-18z" /><path d="M72 18 v6 M80 18 v8 M88 18 v6" fill="none" />
        <circle cx="72" cy="25" r="1.6" /><circle cx="80" cy="27" r="1.8" /><circle cx="88" cy="25" r="1.6" />
      </g>
      <rect x="40" y="16" width="20" height="26" fill="#0f172a" stroke="#d4a437" strokeWidth="2" />
      <text x="50" y="32" textAnchor="middle" fontSize="12" fill="#d4a437">👑</text>
      <rect x="100" y="16" width="20" height="26" fill="#0f172a" stroke="#d4a437" strokeWidth="2" />
      <text x="110" y="32" textAnchor="middle" fontSize="6" fontWeight="900" fill="#d4a437">VIP</text>
    </>
  ),
  // 6 — تشكيلة جديدة: حيطة بيضاء مينيمال + شبكة أحذية
  6: () => (
    <>
      <rect width={W} height={H} fill="#f1f5f9" />
      <rect y="0" width={W} height="4" fill="#cbd5e1" />
      <rect x="14" y="12" width="64" height="34" fill="#fff" stroke="#94a3b8" strokeWidth="1" />
      {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => (
        <g key={`${r}${c}`} transform={`translate(${17 + c * 15.5} ${15 + r * 10.4})`}>
          <rect width="13" height="8.6" fill="#e2e8f0" />
          <path d="M1.5 7 q0 -4 4 -4 h2 q1 3 4 3.5 q1.6 .4 1.6 1.6 v.9z" fill={['#e11d48', '#2563eb', '#16a34a', '#f59e0b'][(r + c) % 4]} stroke="#0003" strokeWidth=".3" />
        </g>
      )))}
      <text x="110" y="20" textAnchor="middle" fontSize="9" fontWeight="900" fill="#0f172a">NEW</text>
      <text x="110" y="31" textAnchor="middle" fontSize="5.6" fontWeight="800" fill="#e11d48">COLLECTION</text>
      <rect x="96" y="36" width="28" height="1.2" fill="#0f172a" />
      <rect x="132" y="14" width="18" height="30" fill="#fff" stroke="#94a3b8" /><path d="M141 14 V44 M132 29 H150" stroke="#94a3b8" strokeWidth=".6" />
    </>
  ),
  // 7 — عميل صعب: بنفسجي غامق + نيون + لوحات
  7: () => (
    <>
      <defs><linearGradient id="s7w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a0f4a" /><stop offset="1" stopColor="#5b2a86" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s7w)" />
      <rect x="14" y="10" width="26" height="20" fill="#14082a" stroke="#c084fc" strokeWidth="1.4" />
      <path d="M18 26 l6 -8 l5 5 l4 -6 l3 9z" fill="#c084fc" opacity=".7" />
      <rect x="46" y="14" width="16" height="22" fill="#14082a" stroke="#f472b6" strokeWidth="1.4" />
      <circle cx="54" cy="25" r="5" fill="none" stroke="#f472b6" strokeWidth="1.2" />
      <rect x="98" y="12" width="48" height="20" rx="3" fill="#14082a" stroke="#22d3ee" strokeWidth="1.4" />
      <text x="122" y="26" textAnchor="middle" fontSize="10" fontWeight="900" fill="#22d3ee" style={{ filter: 'drop-shadow(0 0 2px #22d3ee)' }}>OPEN</text>
      <path d="M72 4 q10 14 20 0" stroke="#f472b6" strokeWidth="1.2" fill="none" />
      <circle cx="72" cy="4" r="1" fill="#f472b6" /><circle cx="92" cy="4" r="1" fill="#f472b6" /><circle cx="82" cy="12" r="1.3" fill="#fde68a" />
    </>
  ),
  // 8 — الليلة الكبيرة: شباك على مدينة بالليل + نجوم + أضواء
  8: () => (
    <>
      <rect width={W} height={H} fill="#12102f" />
      <Window x={18} y={8} w={60} h={36} sky={['#0b1030', '#3a2a6a']}>
        {Array.from({ length: 16 }).map((_, i) => <circle key={i} cx={20 + ((i * 37) % 56)} cy={10 + ((i * 17) % 18)} r=".5" fill="#fff" />)}
        <circle cx="68" cy="16" r="4" fill="#f1f5f9" />
        <path d="M18 44 V32 h6 v-8 h7 v10 h5 v-14 h8 v16 h6 v-6 h8 v10Z" fill="#0a0d24" />
        {[24, 33, 45, 60, 68].map((x, i) => <rect key={i} x={x} y={30 + (i % 2) * 5} width="1.6" height="1.6" fill="#fde68a" />)}
      </Window>
      <Window x={90} y={8} w={50} h={36} sky={['#0b1030', '#3a2a6a']}>
        <path d="M90 44 V30 h8 v-6 h9 v12 h6 v-9 h10 v10 h8 v7Z" fill="#0a0d24" />
        {[96, 108, 120, 130].map((x, i) => <rect key={i} x={x} y={32 + (i % 2) * 4} width="1.6" height="1.6" fill="#fde68a" />)}
      </Window>
      <path d="M0 4 q20 8 40 0 t40 0 t40 0 t40 0" stroke="#fbbf24" strokeWidth=".7" fill="none" />
      {Array.from({ length: 12 }).map((_, i) => <circle key={i} cx={6 + i * 13.5} cy={i % 2 ? 7 : 6} r="1.3" fill={['#fbbf24', '#f472b6', '#60a5fa', '#34d399'][i % 4]} />)}
    </>
  ),
  // 9 — موسم العروض: أحمر + بنرات SALE وبالونات
  9: () => (
    <>
      <defs><linearGradient id="s9w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#9f1239" /><stop offset="1" stopColor="#e11d48" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s9w)" />
      <path d="M0 3 q20 9 40 0 t40 0 t40 0 t40 0" stroke="#fff" strokeWidth=".6" fill="none" />
      {Array.from({ length: 16 }).map((_, i) => <path key={i} d={`M${i * 10 + 3} ${i % 2 ? 6.6 : 5.6} l4 0 l-2 6z`} fill={i % 2 ? '#fff' : '#fde68a'} />)}
      <rect x="44" y="18" width="72" height="22" rx="3" fill="#fff" stroke="#fde68a" strokeWidth="2" />
      <text x="80" y="35" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#e11d48">SALE 70%</text>
      {[[14, '#fbbf24'], [26, '#60a5fa'], [134, '#34d399'], [148, '#f472b6']].map(([x, c], i) => (
        <g key={i}><ellipse cx={x as number} cy={22 + (i % 2) * 6} rx="5" ry="6.4" fill={c as string} /><path d={`M${x} ${28.4 + (i % 2) * 6} q-2 8 1 16`} stroke="#fff" strokeWidth=".5" fill="none" /></g>
      ))}
    </>
  ),
  // 10 — الجمعة البيضاء: أسود وذهبي + نيون BLACK FRIDAY + كشافات
  10: () => (
    <>
      <defs>
        <linearGradient id="s10w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#050505" /><stop offset="1" stopColor="#1c1917" /></linearGradient>
        <radialGradient id="s10l" cx=".5" cy="0" r="1"><stop offset="0" stopColor="#fde68a" stopOpacity=".55" /><stop offset="1" stopColor="#fde68a" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width={W} height={H} fill="url(#s10w)" />
      {[24, 80, 136].map((x) => (
        <g key={x}><path d={`M${x - 3} 0 h6 l16 52 h-38z`} fill="url(#s10l)" /><rect x={x - 4} y="0" width="8" height="4" fill="#444" /></g>
      ))}
      <rect x="30" y="14" width="100" height="26" rx="3" fill="none" stroke="#fbbf24" strokeWidth="1.6" />
      <text x="80" y="29" textAnchor="middle" fontSize="11" fontWeight="900" fill="#fff" style={{ filter: 'drop-shadow(0 0 2px #fff)' }}>BLACK FRIDAY</text>
      <text x="80" y="37.5" textAnchor="middle" fontSize="4.4" fontWeight="800" fill="#fbbf24" letterSpacing=".8">THE BIGGEST SALE OF THE YEAR</text>
      {[10, 150].map((x) => <text key={x} x={x} y="22" textAnchor="middle" fontSize="12" fill="#fbbf24">★</text>)}
      {[6, 154].map((x) => <text key={x} x={x} y="40" textAnchor="middle" fontSize="8" fill="#fde68a">✦</text>)}
    </>
  ),

  // 11 — رمضان: ليل أزرق + هلال + فوانيس معلّقة + لافتة «رمضان كريم»
  11: () => (
    <>
      <defs><linearGradient id="s11w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#071a33" /><stop offset="1" stopColor="#145a86" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s11w)" />
      {Array.from({ length: 16 }).map((_, i) => <circle key={i} cx={(i * 53) % 158 + 3} cy={4 + ((i * 29) % 40)} r={i % 3 ? 0.5 : 0.8} fill="#fff" opacity=".8" />)}
      <circle cx="132" cy="16" r="9" fill="#fde68a" />
      <circle cx="136" cy="13" r="8" fill="#0a2a4a" />
      {[12, 32, 52, 72, 92].map((x, i) => {
        const len = i % 2 ? 14 : 8;
        const c = ['#f97316', '#fbbf24', '#ef4444', '#22c55e', '#f59e0b'][i];
        return (
          <g key={x}>
            <path d={`M${x} 0 V${len}`} stroke="#d4a437" strokeWidth=".6" />
            <rect x={x - 2.2} y={len} width="4.4" height="2" fill="#b8892b" />
            <path d={`M${x - 3.6} ${len + 2} h7.2 l1.4 8 q0 4 -5 4 q-5 0 -5 -4z`} fill={c} stroke="#7a4a10" strokeWidth=".5" />
            <circle cx={x} cy={len + 9} r="2.2" fill="#fff7c2" opacity=".9" />
            <path d={`M${x - 1.5} ${len + 16} l1.5 4 l1.5 -4`} fill="#b8892b" />
          </g>
        );
      })}
      <rect x="102" y="28" width="46" height="22" rx="3" fill="#0b2a47" stroke="#d4a437" strokeWidth="1.4" />
      <text x="125" y="42.6" textAnchor="middle" fontSize="7.4" fontWeight="900" fill="#fde68a">رمضان كريم</text>
      <path d="M4 56 q10 -10 20 0 M28 56 q10 -10 20 0" stroke="#d4a437" strokeWidth=".8" fill="none" opacity=".7" />
    </>
  ),
  // 12 — استلام الشحنة: مخزن + باب تحميل مفتوح + عربية + كراتين + شريط تحذير
  12: () => (
    <>
      <rect width={W} height={H} fill="#7b8491" />
      <path d="M0 14 H160 M0 30 H160 M0 46 H160" stroke="#6a727e" strokeWidth=".6" />
      <rect x="10" y="6" width="74" height="46" fill="#2f3640" stroke="#1f2430" strokeWidth="1.4" />
      <rect x="10" y="6" width="74" height="9" fill="#9aa3ae" stroke="#1f2430" strokeWidth="1" />
      {[0, 1, 2].map((i) => <path key={i} d={`M10 ${8.5 + i * 2.6} H84`} stroke="#6b7480" strokeWidth=".6" />)}
      <rect x="18" y="20" width="58" height="32" rx="1.5" fill="#e5e7eb" stroke="#1f2430" strokeWidth="1.2" />
      <rect x="22" y="36" width="14" height="14" fill="#c8914f" stroke="#7a4a1d" strokeWidth=".7" /><path d="M22 41 H36" stroke="#e9c48a" strokeWidth="1" />
      <rect x="38" y="40" width="14" height="10" fill="#d8a45f" stroke="#7a4a1d" strokeWidth=".7" />
      <rect x="54" y="32" width="18" height="18" fill="#c8914f" stroke="#7a4a1d" strokeWidth=".7" /><path d="M54 40 H72" stroke="#e9c48a" strokeWidth="1" />
      <rect x="96" y="10" width="46" height="13" rx="2" fill="#facc15" stroke="#111" strokeWidth="1.2" />
      <text x="119" y="19.6" textAnchor="middle" fontSize="7" fontWeight="900" fill="#111">RECEIVING</text>
      <rect x="100" y="30" width="16" height="22" fill="#c8914f" stroke="#7a4a1d" strokeWidth=".8" /><path d="M100 36 H116" stroke="#e9c48a" strokeWidth="1.2" />
      <rect x="118" y="38" width="20" height="14" fill="#d8a45f" stroke="#7a4a1d" strokeWidth=".8" />
      <rect x="104" y="20" width="14" height="10" fill="#d8a45f" stroke="#7a4a1d" strokeWidth=".8" />
      <rect x="140" y="26" width="14" height="26" fill="#3b82f6" stroke="#111" strokeWidth=".8" opacity=".9" />
      {Array.from({ length: 22 }).map((_, i) => <path key={i} d={`M${i * 7.3} 52 l4 0 l3.6 8 l-4 0z`} fill={i % 2 ? '#facc15' : '#111'} />)}
    </>
  ),
  // 13 — العيد: حيطة بنفسجي→وردي + زينة + بالونات + هدايا + لافتة «عيد سعيد»
  13: () => (
    <>
      <defs><linearGradient id="s13w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6d28d9" /><stop offset="1" stopColor="#f472b6" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s13w)" />
      <path d="M0 3 q20 9 40 0 t40 0 t40 0 t40 0" stroke="#fff" strokeWidth=".6" fill="none" />
      {Array.from({ length: 16 }).map((_, i) => <path key={i} d={`M${i * 10 + 3} ${i % 2 ? 6.6 : 5.6} l4 0 l-2 6z`} fill={['#fde047', '#34d399', '#60a5fa', '#fff'][i % 4]} />)}
      <rect x="44" y="18" width="72" height="24" rx="4" fill="#fff" stroke="#fde047" strokeWidth="2" />
      <text x="80" y="35" textAnchor="middle" fontSize="12" fontWeight="900" fill="#7c3aed">عيد سعيد</text>
      {[[14, '#fbbf24'], [26, '#34d399'], [134, '#60a5fa'], [148, '#fde047']].map(([x, c], i) => (
        <g key={i}><ellipse cx={x as number} cy={24 + (i % 2) * 6} rx="5" ry="6.4" fill={c as string} /><path d={`M${x} ${30.4 + (i % 2) * 6} q-2 8 1 16`} stroke="#fff" strokeWidth=".5" fill="none" /></g>
      ))}
      <rect x="6" y="44" width="14" height="12" fill="#fde047" stroke="#b45309" strokeWidth=".7" /><path d="M13 44 V56 M6 50 H20" stroke="#dc2626" strokeWidth="1.6" />
      <rect x="140" y="46" width="12" height="10" fill="#34d399" stroke="#047857" strokeWidth=".7" /><path d="M146 46 V56 M140 51 H152" stroke="#fff" strokeWidth="1.4" />
    </>
  ),
  // 14 — تخصيص المصنع: ورشة خياطة وطباعة + لوحة ألوان + ماكينة + بكر خيط
  14: () => (
    <>
      <rect width={W} height={H} fill="#d9d2c3" />
      <rect y="0" width={W} height="5" fill="#8b8576" />
      <rect x="10" y="12" width="48" height="34" rx="1.5" fill="#fff" stroke="#6b6558" strokeWidth="1.2" />
      {['#1f2937', '#1e3a8a', '#f1f5f9', '#dc2626', '#16a34a', '#94a3b8'].map((c, i) => (
        <rect key={c} x={14 + (i % 3) * 14} y={16 + Math.floor(i / 3) * 14} width="11" height="11" rx="1" fill={c} stroke="#0003" strokeWidth=".5" />
      ))}
      <text x="34" y="10" textAnchor="middle" fontSize="4.4" fontWeight="900" fill="#6b6558">COLORS</text>
      <rect x="66" y="10" width="40" height="3" fill="#6b6558" />
      {['#dc2626', '#2563eb', '#16a34a', '#f59e0b', '#7c3aed', '#0ea5e9', '#111827'].map((c, i) => (
        <g key={c}><rect x={68 + i * 5.4} y="3" width="3.6" height="7" rx=".8" fill={c} stroke="#0003" strokeWidth=".3" /></g>
      ))}
      <rect x="116" y="8" width="36" height="12" rx="2" fill="#1e3a8a" stroke="#0f1f4a" strokeWidth="1" />
      <text x="134" y="16.6" textAnchor="middle" fontSize="6" fontWeight="900" fill="#fde68a">PRINT</text>
      <rect x="64" y="40" width="50" height="3" fill="#7a5a3a" /><rect x="68" y="43" width="3" height="15" fill="#7a5a3a" /><rect x="107" y="43" width="3" height="15" fill="#7a5a3a" />
      <path d="M72 40 V28 h14 q4 0 4 4 v8z" fill="#475569" stroke="#1f2937" strokeWidth=".8" /><circle cx="94" cy="30" r="4" fill="#94a3b8" stroke="#1f2937" strokeWidth=".8" /><path d="M78 28 V22 h8 v6" fill="#64748b" stroke="#1f2937" strokeWidth=".8" />
      <rect x="120" y="26" width="30" height="22" fill="#64748b" stroke="#1f2937" strokeWidth="1" /><rect x="124" y="30" width="22" height="9" fill="#cbd5e1" /><path d="M124 44 H146" stroke="#1f2937" strokeWidth="1.2" />
    </>
  ),
  // 15 — الصيف: سما زرقا + شمس كبيرة + نخلة + لافتة SUMMER SALE
  15: () => (
    <>
      <defs><linearGradient id="s15w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#38bdf8" /><stop offset="1" stopColor="#bae6fd" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s15w)" />
      <circle cx="126" cy="16" r="9" fill="#fde047" />
      {Array.from({ length: 12 }).map((_, i) => <path key={i} d={`M126 16 l${Math.cos((i * Math.PI) / 6) * 16} ${Math.sin((i * Math.PI) / 6) * 16}`} stroke="#fde047" strokeWidth="1.2" opacity=".7" />)}
      <path d="M0 48 q20 -6 40 0 t40 0 t40 0 t40 0 V60 H0Z" fill="#0ea5e9" opacity=".6" />
      <path d="M26 56 q4 -22 -2 -34" stroke="#8a5a2b" strokeWidth="3" fill="none" strokeLinecap="round" />
      {[[-12, -2], [-8, -9], [0, -11], [9, -8], [13, -1]].map(([dx, dy], i) => <path key={i} d={`M24 22 q${(dx as number) / 2} ${(dy as number) - 6} ${dx} ${dy}`} stroke="#16a34a" strokeWidth="3.4" fill="none" strokeLinecap="round" />)}
      <rect x="52" y="18" width="62" height="22" rx="3" fill="#fff" stroke="#f97316" strokeWidth="2" />
      <text x="83" y="26.6" textAnchor="middle" fontSize="6.6" fontWeight="900" fill="#f97316">SUMMER</text>
      <text x="83" y="36" textAnchor="middle" fontSize="7.6" fontWeight="900" fill="#0284c7">SALE</text>
      <path d="M140 56 V30 q-12 0 -14 12z" fill="#ef4444" stroke="#7f1d1d" strokeWidth=".6" />
      <path d="M140 30 q12 0 14 12z" fill="#fff" stroke="#7f1d1d" strokeWidth=".6" />
    </>
  ),
  // 16 — غلاء الدولار: لوحة بورصة بخط صاعد + علامة $ + تاجات أسعار مشطوبة
  16: () => (
    <>
      <rect width={W} height={H} fill="#12382b" />
      <rect x="14" y="8" width="78" height="42" rx="2" fill="#0a2018" stroke="#86efac" strokeWidth="1.4" />
      <path d="M20 14 H86 M20 24 H86 M20 34 H86 M20 44 H86" stroke="#1f6f50" strokeWidth=".5" />
      <path d="M20 44 L32 38 L42 41 L54 28 L66 31 L82 14" fill="none" stroke="#f87171" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M82 14 l-7 .6 l4 5z" fill="#f87171" />
      <text x="22" y="20" fontSize="6" fontWeight="900" fill="#86efac">USD ▲</text>
      {[[104, 53], [114, 55], [124, 53], [136, 55]].map(([x, y], i) => (
        <g key={i}><circle cx={x} cy={y} r="4" fill="#fbbf24" stroke="#92400e" strokeWidth=".7" /><text x={x} y={(y as number) + 1.8} textAnchor="middle" fontSize="5" fontWeight="900" fill="#92400e">$</text></g>
      ))}
      {[[102, 38], [132, 40]].map(([x, y], i) => (
        <g key={i}>
          <path d={`M${x} 4 V${y - 24}`} stroke="#ccc" strokeWidth=".5" />
          <path d={`M${x - 9} ${y - 24} h18 l3 6 v14 h-24 v-14z`} fill="#fff" stroke="#111" strokeWidth=".7" />
          <text x={x} y={y - 12} textAnchor="middle" fontSize="5" fill="#9ca3af" textDecoration="line-through">{i ? '800' : '1200'}</text>
          <text x={x} y={y - 5} textAnchor="middle" fontSize="6.4" fontWeight="900" fill="#dc2626">{i ? '950' : '1500'}</text>
        </g>
      ))}
    </>
  ),
  // 17 — العودة للمدارس: سبورة خضرا + طباشير + أقلام + شنط
  17: () => (
    <>
      <rect width={W} height={H} fill="#e8dcc0" />
      <rect x="14" y="6" width="104" height="44" rx="2" fill="#7a5a3a" />
      <rect x="18" y="10" width="96" height="36" fill="#1f5f3f" />
      <text x="66" y="25" textAnchor="middle" fontSize="9" fontWeight="900" fill="#f8fafc">BACK TO SCHOOL</text>
      <text x="66" y="37" textAnchor="middle" fontSize="7" fontWeight="800" fill="#fde68a">ABC  123  +  =</text>
      <path d="M24 42 q6 -4 12 0 M96 42 q5 -4 10 0" stroke="#f8fafc" strokeWidth=".8" fill="none" opacity=".8" />
      <rect x="22" y="46" width="12" height="2.4" fill="#f8fafc" /><rect x="38" y="46" width="8" height="2.4" fill="#fde68a" />
      {['#ef4444', '#3b82f6', '#22c55e', '#f59e0b'].map((c, i) => (
        <g key={c}><rect x={128 + i * 6} y="14" width="4" height="26" fill={c} stroke="#0003" strokeWidth=".4" /><path d={`M${128 + i * 6} 14 l2 -5 l2 5z`} fill="#f1d3a1" /></g>
      ))}
      <rect x="126" y="44" width="30" height="3" fill="#7a5a3a" />
    </>
  ),
  // 18 — الشتا: شباك بيلج + رجل تلج + إضاءة زينة + حيطة زرقا باردة
  18: () => (
    <>
      <defs><linearGradient id="s18w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#25476e" /><stop offset="1" stopColor="#7aa8d6" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s18w)" />
      <Window x={14} y={10} w={56} h={36} sky={['#9db8d6', '#e6f0fa']}>
        {Array.from({ length: 22 }).map((_, i) => <circle key={i} cx={16 + ((i * 29) % 52)} cy={12 + ((i * 17) % 32)} r={i % 3 ? 0.7 : 1.1} fill="#fff" />)}
        <circle cx="52" cy="38" r="5" fill="#fff" stroke="#cbd5e1" strokeWidth=".4" /><circle cx="52" cy="31" r="3.4" fill="#fff" stroke="#cbd5e1" strokeWidth=".4" /><path d="M52 31 l4 1" stroke="#f97316" strokeWidth="1" />
        <path d="M14 46 V42 q20 -6 56 0 V46Z" fill="#fff" />
      </Window>
      <path d="M0 4 q20 8 40 0 t40 0 t40 0 t40 0" stroke="#d1d5db" strokeWidth=".6" fill="none" />
      {Array.from({ length: 12 }).map((_, i) => <circle key={i} cx={6 + i * 13.5} cy={i % 2 ? 7 : 6} r="1.3" fill={['#fbbf24', '#f87171', '#60a5fa', '#34d399'][i % 4]} />)}
      <path d="M118 52 L130 18 L142 52Z" fill="#166534" stroke="#0b3d20" strokeWidth=".8" /><path d="M121 40 L130 14 L139 40Z" fill="#15803d" />
      {[[126, 36], [134, 30], [130, 44], [137, 46]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.3" fill={['#fbbf24', '#ef4444', '#60a5fa', '#fde68a'][i]} />)}
      <path d="M130 12 l1 2.4 l2.6 .2 l-2 1.8 l.6 2.6 l-2.2 -1.4 l-2.2 1.4 l.6 -2.6 l-2 -1.8 l2.6 -.2z" fill="#fde047" />
    </>
  ),
  // 19 — خط الإنتاج: سير ناقل + ذراع روبوت + كشافات + لافتة QUALITY CONTROL
  19: () => (
    <>
      <rect width={W} height={H} fill="#4b5563" />
      <rect y="0" width={W} height="7" fill="#2b323c" />
      {[30, 80, 130].map((x) => <g key={x}><path d={`M${x} 7 v6`} stroke="#111" strokeWidth=".6" /><path d={`M${x - 6} 19 l2 -6 h8 l2 6z`} fill="#111" /><ellipse cx={x} cy="20" rx="6" ry="1.8" fill="#fde68a" opacity=".85" /></g>)}
      <rect x="38" y="24" width="84" height="12" rx="2" fill="#0f172a" stroke="#fbbf24" strokeWidth="1.2" />
      <text x="80" y="32.8" textAnchor="middle" fontSize="5.6" fontWeight="900" fill="#fbbf24">QUALITY CONTROL</text>
      <rect x="0" y="44" width={W} height="9" fill="#1f2530" stroke="#0b0f16" strokeWidth=".8" />
      {Array.from({ length: 20 }).map((_, i) => <circle key={i} cx={4 + i * 8} cy="48.5" r="2.4" fill="#6b7280" stroke="#0b0f16" strokeWidth=".5" />)}
      {[10, 52, 96, 136].map((x, i) => <g key={x}><rect x={x} y="34" width="14" height="10" fill={i % 2 ? '#d8a45f' : '#c8914f'} stroke="#7a4a1d" strokeWidth=".7" /><path d={`M${x} 38 H${x + 14}`} stroke="#e9c48a" strokeWidth="1" /></g>)}
      <path d="M20 8 V22 L34 30" stroke="#f59e0b" strokeWidth="3.4" fill="none" strokeLinejoin="round" /><circle cx="20" cy="22" r="3" fill="#f59e0b" stroke="#111" strokeWidth=".8" /><circle cx="34" cy="30" r="2.2" fill="#fbbf24" stroke="#111" strokeWidth=".8" />
      <path d="M124 8 V22 L112 30" stroke="#f59e0b" strokeWidth="3.4" fill="none" strokeLinejoin="round" /><circle cx="124" cy="22" r="3" fill="#f59e0b" stroke="#111" strokeWidth=".8" /><circle cx="112" cy="30" r="2.2" fill="#fbbf24" stroke="#111" strokeWidth=".8" />
    </>
  ),
  // 20 — رأس السنة: ليل + ألعاب نارية + ساعة 12 + «HAPPY NEW YEAR»
  20: () => (
    <>
      <defs><linearGradient id="s20w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#07061a" /><stop offset="1" stopColor="#2a2570" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s20w)" />
      {[[30, 18, '#fbbf24'], [78, 12, '#f472b6'], [128, 20, '#60a5fa']].map(([x, y, c], i) => (
        <g key={i} stroke={c as string} strokeWidth="1" strokeLinecap="round">
          {Array.from({ length: 12 }).map((_, k) => <path key={k} d={`M${x} ${y} m${Math.cos((k * Math.PI) / 6) * 4} ${Math.sin((k * Math.PI) / 6) * 4} l${Math.cos((k * Math.PI) / 6) * 8} ${Math.sin((k * Math.PI) / 6) * 8}`} />)}
          <circle cx={x as number} cy={y as number} r="1.4" fill={c as string} stroke="none" />
        </g>
      ))}
      <rect x="40" y="30" width="80" height="16" rx="3" fill="none" stroke="#fbbf24" strokeWidth="1.4" />
      <text x="80" y="41.6" textAnchor="middle" fontSize="8" fontWeight="900" fill="#fde68a" style={{ filter: 'drop-shadow(0 0 2px #fbbf24)' }}>HAPPY NEW YEAR</text>
      <circle cx="144" cy="40" r="8.5" fill="#f8fafc" stroke="#fbbf24" strokeWidth="1.6" />
      <path d="M144 40 V33.4" stroke="#111" strokeWidth="1.4" strokeLinecap="round" />
      {Array.from({ length: 12 }).map((_, i) => <circle key={i} cx={144 + 6.8 * Math.sin((i * Math.PI) / 6)} cy={40 - 6.8 * Math.cos((i * Math.PI) / 6)} r=".5" fill="#111" />)}
      {Array.from({ length: 26 }).map((_, i) => <rect key={i} x={(i * 37) % 156 + 2} y={(i * 23) % 56 + 1} width="1.6" height="1.6" fill={['#fbbf24', '#f472b6', '#60a5fa', '#34d399'][i % 4]} transform={`rotate(${i * 30} ${(i * 37) % 156 + 2} ${(i * 23) % 56 + 1})`} />)}
      <text x="14" y="54" fontSize="9" fill="#fbbf24">★</text><text x="148" y="12" fontSize="7" fill="#fde68a">✦</text>
    </>
  ),

  // 41 — متجر إلكتروني: شاشة كبيرة + عربة + وايفاي + طرود
  41: () => (
    <>
      <defs><linearGradient id="s41w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b1233" /><stop offset="1" stopColor="#1d2f7a" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s41w)" />
      <path d="M0 14 H160 M0 30 H160 M0 46 H160 M40 0 V60 M80 0 V60 M120 0 V60" stroke="#3b82f6" strokeWidth=".25" opacity=".4" />
      <rect x="26" y="8" width="70" height="40" rx="2" fill="#0a0f24" stroke="#60a5fa" strokeWidth="1.6" />
      <rect x="30" y="12" width="62" height="6" fill="#1d4ed8" /><text x="61" y="16.6" textAnchor="middle" fontSize="4" fontWeight="900" fill="#fff">ONLINE STORE</text>
      {[0, 1, 2].map((i) => <rect key={i} x={32 + i * 20} y="22" width="16" height="14" rx="1" fill={['#f97316', '#6366f1', '#10b981'][i]} opacity=".85" />)}
      <rect x="32" y="39" width="22" height="5" rx="1" fill="#22c55e" /><text x="43" y="43" textAnchor="middle" fontSize="2.8" fontWeight="900" fill="#052e16">ADD TO CART</text>
      <rect x="40" y="48" width="42" height="3" fill="#475569" />
      <rect x="112" y="14" width="18" height="32" rx="3" fill="#0a0f24" stroke="#a78bfa" strokeWidth="1.2" /><circle cx="121" cy="40" r="2" fill="#a78bfa" />
      {[0, 1, 2].map((i) => <path key={i} d={`M${138 - i * 3} ${14 + i * 0} a${6 + i * 5} ${6 + i * 5} 0 0 1 ${12 + i * 10} 0`} fill="none" stroke="#38bdf8" strokeWidth="1" opacity=".8" transform={`translate(${-i * 2} ${i * 4})`} />)}
      <rect x="136" y="38" width="14" height="12" fill="#c8914f" stroke="#7a4a1d" strokeWidth=".7" /><path d="M136 43 H150" stroke="#e9c48a" strokeWidth="1" />
    </>
  ),
  // 42 — خان الخليلي: أقواس + سجاد + فوانيس نحاس
  42: () => (
    <>
      <rect width={W} height={H} fill="#c98a4b" />
      {[10, 62, 114].map((x) => <g key={x}><path d={`M${x} 56 V22 q0 -16 18 -16 q18 0 18 16 V56Z`} fill="#8a4a24" stroke="#4a2410" strokeWidth="1" /><path d={`M${x + 5} 56 V24 q0 -11 13 -11 q13 0 13 11 V56Z`} fill="#e9b872" /></g>)}
      {[[28, '#b91c1c'], [80, '#1d4ed8'], [132, '#15803d']].map(([x, c], i) => (
        <g key={i}><rect x={(x as number) - 9} y="18" width="18" height="26" fill={c as string} stroke="#0003" strokeWidth=".5" />{[0, 1, 2, 3].map((k) => <path key={k} d={`M${(x as number) - 9} ${22 + k * 6} h18`} stroke="#fde68a" strokeWidth="1.2" />)}</g>
      ))}
      {[46, 98].map((x) => <g key={x}><path d={`M${x} 0 V12`} stroke="#6b3f1d" strokeWidth=".6" /><path d={`M${x - 4} 12 h8 l2 8 h-12z`} fill="#d4a437" stroke="#7a4a10" strokeWidth=".6" /><circle cx={x} cy="16" r="2" fill="#fff7c2" /></g>)}
      <ellipse cx="80" cy="53" rx="6" ry="4" fill="#b87333" stroke="#6b3f1d" strokeWidth=".8" /><ellipse cx="146" cy="53" rx="5" ry="4" fill="#b87333" stroke="#6b3f1d" strokeWidth=".8" />
    </>
  ),
  // 43 — المول: واجهات زجاج + سقف زجاجي + سلم متحرك
  43: () => (
    <>
      <rect width={W} height={H} fill="#e6eaf2" />
      <path d="M0 0 H160 V10 H0Z" fill="#b9d6f2" />
      {Array.from({ length: 8 }).map((_, i) => <path key={i} d={`M${i * 20} 0 L${i * 20 + 10} 10`} stroke="#fff" strokeWidth="1" />)}
      {[8, 56, 104].map((x, i) => <g key={x}><rect x={x} y="16" width="44" height="34" fill="#cfe6ff" stroke="#6b7a90" strokeWidth="1.2" /><rect x={x} y="12" width="44" height="5" fill={['#e11d48', '#2563eb', '#16a34a'][i]} /><text x={x + 22} y="16" textAnchor="middle" fontSize="3.6" fontWeight="900" fill="#fff">{['FASHION', 'SPORT', 'KIDS'][i]}</text><circle cx={x + 14} cy="30" r="2.4" fill="#e5d3bd" /><path d={`M${x + 9} 34 h10 l-1 12 h-8z`} fill={['#f97316', '#6366f1', '#10b981'][i]} /><circle cx={x + 32} cy="30" r="2.4" fill="#e5d3bd" /><path d={`M${x + 27} 34 h10 l-1 12 h-8z`} fill="#f43f5e" /></g>)}
      <path d="M150 52 L160 38" stroke="#64748b" strokeWidth="2" />
    </>
  ),
  // 44 — مصنع النسيج: نول + بكر + لفّات قماش
  44: () => (
    <>
      <rect width={W} height={H} fill="#d8c3a0" />
      <rect x="10" y="6" width="68" height="46" fill="#7a5a3a" stroke="#4a2c14" strokeWidth="1.4" />
      {Array.from({ length: 24 }).map((_, i) => <path key={i} d={`M${14 + i * 2.7} 10 V48`} stroke={['#f8fafc', '#dc2626', '#1e3a8a'][i % 3]} strokeWidth=".9" />)}
      <rect x="12" y="30" width="64" height="4" fill="#4a2c14" opacity=".8" />
      {['#dc2626', '#2563eb', '#16a34a', '#f59e0b', '#7c3aed'].map((c, i) => <g key={c}><rect x={88 + i * 13} y={22 + (i % 2) * 6} width="10" height="22" rx="2" fill={c} stroke="#0004" strokeWidth=".6" /><ellipse cx={93 + i * 13} cy={22 + (i % 2) * 6} rx="5" ry="1.8" fill="#fff" opacity=".6" /></g>)}
      <circle cx="140" cy="12" r="6" fill="#e2e8f0" stroke="#475569" strokeWidth="1" /><path d="M140 12 m-6 0 a6 6 0 1 1 12 0" stroke="#dc2626" strokeWidth="1.4" fill="none" />
      <rect x="86" y="46" width="70" height="3" fill="#6b4a2a" />
    </>
  ),
  // 45 — الأهرامات: غروب + أهرامات + نخل + جمل
  45: () => (
    <>
      <defs><linearGradient id="s45w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f59e0b" /><stop offset="1" stopColor="#fde68a" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s45w)" />
      <circle cx="120" cy="22" r="10" fill="#fff3b0" />
      <path d="M20 56 L62 12 L104 56Z" fill="#c9954a" stroke="#8a5a1e" strokeWidth="1" /><path d="M62 12 L104 56 L72 56Z" fill="#a8742e" />
      <path d="M84 56 L108 30 L132 56Z" fill="#d3a15c" stroke="#8a5a1e" strokeWidth="1" /><path d="M0 56 Q40 50 80 56 T160 56 V60 H0Z" fill="#e8c27a" />
      <path d="M8 56 V30" stroke="#6b3f1d" strokeWidth="2" />{[-8, 0, 8].map((d) => <path key={d} d={`M8 30 q${d} -8 ${d * 1.6} -2`} stroke="#15803d" strokeWidth="2.4" fill="none" strokeLinecap="round" />)}
      <path d="M140 56 v-8 q-2 -6 2 -8 l2 -4 q2 4 4 4 l2 8 v8" fill="#a8742e" stroke="#4a2c14" strokeWidth=".8" />
    </>
  ),
  // 46 — مركز الشحن: سير طرود + خريطة مسارات + عربية وطيارة
  46: () => (
    <>
      <rect width={W} height={H} fill="#46566b" />
      <rect x="10" y="6" width="64" height="38" rx="2" fill="#0f2038" stroke="#38bdf8" strokeWidth="1.2" />
      <path d="M16 36 Q30 14 44 28 T68 12" stroke="#fbbf24" strokeWidth="1.2" fill="none" strokeDasharray="2 1.6" />
      {[[16, 36], [44, 28], [68, 12]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2" fill="#ef4444" />)}
      <rect x="84" y="8" width="52" height="12" rx="2" fill="#facc15" stroke="#111" strokeWidth="1" /><text x="110" y="16.6" textAnchor="middle" fontSize="6" fontWeight="900" fill="#111">DISPATCH</text>
      <path d="M96 30 h18 v8 h-18z M114 32 h6 l3 3 v3 h-9z" fill="#f8fafc" stroke="#111" strokeWidth=".8" /><circle cx="101" cy="40" r="2" fill="#111" /><circle cx="118" cy="40" r="2" fill="#111" />
      <path d="M136 34 l14 -2 l-4 4 l6 6 l-3 1 l-6 -4 l-4 3 z" fill="#e2e8f0" stroke="#111" strokeWidth=".6" />
      <rect x="0" y="46" width={W} height="8" fill="#1f2530" />{Array.from({ length: 6 }).map((_, i) => <rect key={i} x={6 + i * 26} y="39" width="12" height="9" fill="#c8914f" stroke="#7a4a1d" strokeWidth=".6" />)}
    </>
  ),
  // 47 — المطار: شباك كبير + طيارة + لوحة المغادرة
  47: () => (
    <>
      <rect width={W} height={H} fill="#d7e3f4" />
      <Window x={10} y={8} w={80} h={38} sky={['#7ec8ff', '#e6f6ff']}>
        <path d="M30 24 l30 -4 l10 -6 l-2 8 l14 2 l-14 4 l2 8 l-10 -6 l-30 -2z" fill="#fff" stroke="#64748b" strokeWidth=".6" />
        <path d="M10 46 V40 h80 v6Z" fill="#9aa3ae" />
      </Window>
      <rect x="100" y="8" width="52" height="30" rx="1.5" fill="#0b1224" stroke="#475569" strokeWidth="1" /><text x="126" y="15" textAnchor="middle" fontSize="4.4" fontWeight="900" fill="#fbbf24">DEPARTURES</text>
      {[0, 1, 2, 3].map((i) => <g key={i}><rect x="104" y={18 + i * 5} width="12" height="2.4" fill="#e2e8f0" /><rect x="120" y={18 + i * 5} width="14" height="2.4" fill="#86efac" /><rect x="138" y={18 + i * 5} width="8" height="2.4" fill={i % 2 ? '#fbbf24' : '#86efac'} /></g>)}
      <rect x="104" y="44" width="14" height="10" rx="2" fill="#7c3aed" stroke="#111" strokeWidth=".6" /><rect x="124" y="42" width="12" height="12" rx="2" fill="#0ea5e9" stroke="#111" strokeWidth=".6" />
    </>
  ),
  // 48 — جرد المخزن: رفوف عالية + كراتين + لوحة جرد
  48: () => (
    <>
      <rect width={W} height={H} fill="#5f6b7a" />
      {[8, 60, 112].map((x) => <g key={x}><rect x={x} y="4" width="3" height="52" fill="#f59e0b" /><rect x={x + 40} y="4" width="3" height="52" fill="#f59e0b" />{[16, 32, 48].map((y) => <g key={y}><rect x={x} y={y} width="43" height="2.4" fill="#2563eb" />{[0, 1, 2].map((k) => <rect key={k} x={x + 3 + k * 13} y={y - 9} width="11" height="9" fill={k % 2 ? '#d8a45f' : '#c8914f'} stroke="#7a4a1d" strokeWidth=".5" />)}</g>)}</g>)}
      <rect x="48" y="8" width="22" height="8" rx="1" fill="#0f172a" stroke="#fbbf24" strokeWidth=".8" /><text x="59" y="14" textAnchor="middle" fontSize="4.4" fontWeight="900" fill="#fbbf24">STOCK</text>
    </>
  ),
  // 49 — حقل القطن: سما + صفوف قطن + مخزن
  49: () => (
    <>
      <defs><linearGradient id="s49w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7dd3fc" /><stop offset="1" stopColor="#e0f2fe" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s49w)" />
      <circle cx="132" cy="14" r="7" fill="#fde047" />
      <path d="M0 34 Q40 26 80 34 T160 32 V60 H0Z" fill="#86a65a" />
      {[0, 1, 2].map((r) => <g key={r}>{Array.from({ length: 14 }).map((_, i) => <circle key={i} cx={4 + i * 11.5 + (r % 2) * 5} cy={40 + r * 6} r={2 + r * .5} fill="#fff" stroke="#cbd5e1" strokeWidth=".4" />)}</g>)}
      <rect x="18" y="14" width="30" height="20" fill="#b45309" stroke="#5a2a06" strokeWidth="1" /><path d="M14 14 L33 4 L52 14Z" fill="#7c2d12" /><rect x="29" y="22" width="8" height="12" fill="#3b1a06" />
    </>
  ),
  // 50 — استوديو التصوير: كشافات + خلفية ورق + كاميرا
  50: () => (
    <>
      <rect width={W} height={H} fill="#16151c" />
      <rect x="44" y="4" width="72" height="42" fill="#e5e7eb" /><rect x="44" y="40" width="72" height="8" fill="#cbd5e1" />
      {[14, 138].map((x) => <g key={x}><rect x={x - 8} y="10" width="16" height="22" rx="1.5" fill="#f8fafc" stroke="#475569" strokeWidth="1" /><rect x={x - 6} y="12" width="12" height="18" fill="#fde68a" /><path d={`M${x} 32 V54`} stroke="#475569" strokeWidth="1.4" /></g>)}
      <rect x="120" y="36" width="14" height="10" rx="1.5" fill="#1f2937" stroke="#9ca3af" strokeWidth=".8" /><circle cx="127" cy="41" r="3.4" fill="#0ea5e9" stroke="#e5e7eb" strokeWidth=".8" /><path d="M127 46 L120 56 M127 46 L134 56" stroke="#9ca3af" strokeWidth="1" />
      <text x="80" y="26" textAnchor="middle" fontSize="8" fontWeight="900" fill="#475569">STUDIO</text><circle cx="80" cy="34" r="1.4" fill="#ef4444" />
    </>
  ),
  // 51 — بث مباشر: تليفون LIVE + حلقة إضاءة + قلوب
  51: () => (
    <>
      <defs><linearGradient id="s51w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4c1d95" /><stop offset="1" stopColor="#be185d" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s51w)" />
      <circle cx="40" cy="28" r="18" fill="none" stroke="#fff" strokeWidth="3" opacity=".9" /><circle cx="40" cy="28" r="10" fill="#1f1235" />
      <rect x="64" y="4" width="32" height="52" rx="4" fill="#0f0a1f" stroke="#e5e7eb" strokeWidth="1.4" /><rect x="68" y="9" width="24" height="12" rx="1" fill="#7c3aed" /><rect x="68" y="23" width="24" height="12" rx="1" fill="#f97316" opacity=".85" />
      <rect x="68" y="10" width="11" height="5" rx="2" fill="#ef4444" /><text x="73.5" y="14" textAnchor="middle" fontSize="3.6" fontWeight="900" fill="#fff">LIVE</text>
      {[[108, 18], [124, 30], [140, 14], [132, 44]].map(([x, y], i) => <text key={i} x={x} y={y} fontSize={8 + (i % 2) * 3} fill={['#fb7185', '#fde047', '#f9a8d4', '#fb7185'][i]}>♥</text>)}
      {[0, 1, 2].map((i) => <rect key={i} x="104" y={34 + i * 6} width={26 - i * 4} height="4" rx="2" fill="#fff" opacity=".7" />)}
    </>
  ),
  // 52 — عرض الأزياء: كشافات + ممشى + لافتة
  52: () => (
    <>
      <rect width={W} height={H} fill="#0b0b12" />
      {[22, 56, 104, 138].map((x, i) => <path key={x} d={`M${x} 0 L${x - 12 + i * 3} 50 H${x + 14 - i * 3}Z`} fill="#fde68a" opacity=".16" />)}
      <rect x="40" y="8" width="80" height="14" rx="2" fill="none" stroke="#f472b6" strokeWidth="1.4" /><text x="80" y="18.4" textAnchor="middle" fontSize="7" fontWeight="900" fill="#f9a8d4" style={{ filter: 'drop-shadow(0 0 2px #f472b6)' }}>FASHION SHOW</text>
      <path d="M62 60 L72 30 H88 L98 60Z" fill="#e5e7eb" stroke="#94a3b8" strokeWidth=".8" />
      {Array.from({ length: 6 }).map((_, i) => <circle key={i} cx={74 + i * 2.4} cy={56 - i * 4.4} r=".8" fill="#fde047" />)}
      {[[14, '#e11d48'], [30, '#7c3aed'], [130, '#0ea5e9'], [146, '#f59e0b']].map(([x, c], i) => <g key={i}><circle cx={x as number} cy="34" r="2.6" fill="#e5d3bd" /><path d={`M${(x as number) - 6} 40 h12 l-1 14 h-10z`} fill={c as string} /></g>)}
    </>
  ),
  // 53 — ميناء الحاويات: حاويات ملونة + رافعة + بحر
  53: () => (
    <>
      <defs><linearGradient id="s53w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8ec5f0" /><stop offset="1" stopColor="#d6ecff" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s53w)" />
      <path d="M0 40 q20 -4 40 0 t40 0 t40 0 t40 0 V60 H0Z" fill="#1d6fa5" />
      {[[10, '#dc2626'], [34, '#2563eb'], [58, '#f59e0b'], [22, '#16a34a'], [46, '#7c3aed']].map(([x, c], i) => <g key={i}><rect x={x as number} y={i > 2 ? 28 : 36} width="22" height="9" fill={c as string} stroke="#0006" strokeWidth=".6" />{[0, 1, 2, 3].map((k) => <path key={k} d={`M${(x as number) + 4 + k * 5} ${i > 2 ? 28 : 36} v9`} stroke="#0003" strokeWidth=".5" />)}</g>)}
      <path d="M100 56 V10 H150 M100 10 L90 20 M150 10 V24" stroke="#f59e0b" strokeWidth="3" fill="none" /><rect x="144" y="24" width="14" height="8" fill="#dc2626" stroke="#7f1d1d" strokeWidth=".6" />
    </>
  ),
  // 54 — المعرض الدولي: أعلام + أكشاك + كرة أرضية
  54: () => (
    <>
      <rect width={W} height={H} fill="#f3f5f9" />
      {Array.from({ length: 10 }).map((_, i) => <g key={i}><path d={`M${i * 16 + 4} 0 V12`} stroke="#94a3b8" strokeWidth=".4" /><rect x={i * 16 + 4} y="2" width="9" height="6" fill={['#dc2626', '#2563eb', '#16a34a', '#f59e0b', '#7c3aed'][i % 5]} /></g>)}
      <circle cx="80" cy="30" r="14" fill="#38bdf8" stroke="#0369a1" strokeWidth="1.4" /><path d="M72 24 q6 -4 8 2 q-2 6 -6 6 z M84 32 q6 0 6 6 q-5 2 -8 -2z" fill="#16a34a" />
      <text x="80" y="52" textAnchor="middle" fontSize="7" fontWeight="900" fill="#0f172a">EXPO</text>
      {[10, 112].map((x, i) => <g key={x}><rect x={x} y="28" width="38" height="24" fill={['#e0e7ff', '#fce7f3'][i]} stroke="#64748b" strokeWidth="1" /><rect x={x} y="24" width="38" height="6" fill={['#4f46e5', '#db2777'][i]} /><rect x={x + 4} y="36" width="12" height="10" fill="#fff" stroke="#94a3b8" strokeWidth=".6" /></g>)}
    </>
  ),
  // 55 — الواحة: كثبان + نخيل + خيمة + نجوم الغروب
  55: () => (
    <>
      <defs><linearGradient id="s55w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7c2d12" /><stop offset="1" stopColor="#fdba74" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s55w)" />
      <circle cx="40" cy="30" r="12" fill="#fde68a" opacity=".9" />
      <path d="M0 44 Q30 28 60 44 T120 40 T160 44 V60 H0Z" fill="#e0a458" /><path d="M0 52 Q40 42 80 52 T160 50 V60 H0Z" fill="#c98a3a" />
      <path d="M112 44 L128 22 L144 44Z" fill="#7c2d12" stroke="#3b1406" strokeWidth="1" /><path d="M128 22 V44" stroke="#3b1406" strokeWidth=".8" /><path d="M122 44 L128 34 L134 44Z" fill="#1c0a04" />
      <ellipse cx="86" cy="50" rx="10" ry="3" fill="#38bdf8" /><path d="M92 50 V30" stroke="#6b3f1d" strokeWidth="2" />{[-8, 0, 8].map((d) => <path key={d} d={`M92 30 q${d} -8 ${d * 1.6} -2`} stroke="#15803d" strokeWidth="2.4" fill="none" strokeLinecap="round" />)}
    </>
  ),
  // 56 — المصنع الذكي: شاشات بيانات + أذرع روبوت + إضاءة تركواز
  56: () => (
    <>
      <rect width={W} height={H} fill="#0b2a33" />
      {[12, 60, 108].map((x, i) => <g key={x}><rect x={x} y="8" width="40" height="22" rx="1.5" fill="#06161b" stroke="#2dd4bf" strokeWidth="1" /><path d={`M${x + 4} 26 L${x + 12} ${20 - i} L${x + 20} 22 L${x + 28} ${14 + i} L${x + 36} 12`} fill="none" stroke="#2dd4bf" strokeWidth="1.2" /></g>)}
      <rect x="44" y="34" width="72" height="8" rx="1.5" fill="#0f172a" stroke="#2dd4bf" strokeWidth=".8" /><text x="80" y="40.4" textAnchor="middle" fontSize="5.2" fontWeight="900" fill="#5eead4">SMART FACTORY</text>
      {[20, 138].map((x) => <g key={x}><path d={`M${x} 56 V46 L${x + 10} 38`} stroke="#94a3b8" strokeWidth="3.4" fill="none" strokeLinejoin="round" /><circle cx={x} cy="46" r="3" fill="#2dd4bf" stroke="#0f172a" strokeWidth=".8" /></g>)}
      <rect y="52" width={W} height="6" fill="#134e4a" />
    </>
  ),
  // 57 — مدينة المستقبل: ناطحات نيون + عربية طايرة
  57: () => (
    <>
      <defs><linearGradient id="s57w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a0b3a" /><stop offset="1" stopColor="#c026d3" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s57w)" />
      {[[8, 30], [24, 22], [42, 34], [64, 16], [86, 28], [106, 20], [126, 32], [144, 24]].map(([x, h], i) => <g key={i}><rect x={x} y={60 - (h as number) - 6} width="14" height={(h as number) + 6} fill="#0d0524" stroke={['#22d3ee', '#f472b6', '#a78bfa'][i % 3]} strokeWidth=".8" />{[0, 1, 2].map((k) => <rect key={k} x={(x as number) + 3} y={60 - (h as number) - 2 + k * 8} width="2" height="2" fill="#fde68a" />)}</g>)}
      <path d="M96 12 h16 q4 0 6 4 h-26 q0 -4 4 -4z" fill="#22d3ee" stroke="#0e7490" strokeWidth=".8" /><circle cx="101" cy="17" r="1.6" fill="#0e7490" /><circle cx="113" cy="17" r="1.6" fill="#0e7490" /><path d="M92 20 h30" stroke="#22d3ee" strokeWidth=".6" opacity=".6" />
      <circle cx="30" cy="12" r="5" fill="#fde68a" opacity=".9" />
    </>
  ),
  // 58 — مؤتمر المستثمرين: ألواح خشب + شاشة أعمدة + ترابيزة
  58: () => (
    <>
      <rect width={W} height={H} fill="#6b4a2f" />
      {Array.from({ length: 14 }).map((_, i) => <path key={i} d={`M${i * 12} 0 V60`} stroke="#4a3220" strokeWidth=".6" />)}
      <rect x="30" y="6" width="100" height="36" rx="2" fill="#0b1220" stroke="#d4a437" strokeWidth="1.6" />
      {[[40, 14], [54, 24], [68, 18], [82, 30], [96, 22], [110, 34]].map(([x, h], i) => <rect key={i} x={x} y={38 - (h as number)} width="9" height={h as number} fill={['#22c55e', '#38bdf8'][i % 2]} />)}
      <text x="80" y="14" textAnchor="middle" fontSize="5" fontWeight="900" fill="#fde68a">INVESTORS</text>
      <rect x="10" y="44" width="140" height="6" rx="1" fill="#3b2a1a" stroke="#1c120a" strokeWidth=".8" />
      {[24, 52, 80, 108, 136].map((x) => <rect key={x} x={x - 6} y="38" width="12" height="7" rx="2" fill="#1f2937" />)}
    </>
  ),
  // 59 — مصنع الإمبراطورية: ترس ذهبي ضخم + مداخن + نيران
  59: () => (
    <>
      <rect width={W} height={H} fill="#14110d" />
      {[18, 36, 124, 142].map((x, i) => <g key={x}><rect x={x} y={14 + (i % 2) * 6} width="9" height={46} fill="#2d2620" stroke="#0a0806" strokeWidth=".8" /><ellipse cx={x + 4.5} cy={10 + (i % 2) * 6} rx="7" ry="3" fill="#6b625a" opacity=".6" /></g>)}
      <g transform="translate(80 32)"><circle r="18" fill="#d4a437" stroke="#7a5a10" strokeWidth="1.6" />{Array.from({ length: 12 }).map((_, i) => <rect key={i} x="-3" y="-23" width="6" height="8" fill="#d4a437" stroke="#7a5a10" strokeWidth="1" transform={`rotate(${i * 30})`} />)}<circle r="8" fill="#14110d" stroke="#7a5a10" strokeWidth="1.4" /><text y="3" textAnchor="middle" fontSize="8" fontWeight="900" fill="#fde68a">E</text></g>
      <path d="M52 58 q4 -10 8 0 q4 -12 8 0 q4 -8 8 0 M96 58 q4 -10 8 0 q4 -12 8 0" fill="#f97316" stroke="#fde047" strokeWidth=".8" opacity=".9" />
    </>
  ),
  // 60 — قمة العرش: ستائر + أعمدة + عرش ذهبي + سجادة حمرا
  60: () => (
    <>
      <rect width={W} height={H} fill="#3a0d1c" />
      <path d="M0 0 h28 q-6 26 -2 60 h-26z M160 0 h-28 q6 26 2 60 h26z" fill="#8a1230" /><path d="M0 0 H160 V6 H0Z" fill="#d4a437" />
      {[40, 120].map((x) => <g key={x}><rect x={x - 5} y="6" width="10" height="48" fill="#e5d3a8" stroke="#8a6a2a" strokeWidth=".8" /><rect x={x - 7} y="4" width="14" height="4" fill="#d4a437" /><rect x={x - 7} y="52" width="14" height="4" fill="#d4a437" /></g>)}
      <path d="M64 56 V26 q0 -8 8 -8 h16 q8 0 8 8 V56Z" fill="#d4a437" stroke="#7a5a10" strokeWidth="1.4" /><path d="M70 56 V30 h20 V56Z" fill="#7c1d3b" /><path d="M62 56 V34 h-4 V56Z M98 56 V34 h4 V56Z" fill="#b8862a" />
      <path d="M72 14 l4 -8 l4 6 l4 -8 l4 8 l4 -6 l4 8z" fill="#fbbf24" stroke="#7a5a10" strokeWidth=".8" />
      <path d="M68 56 H92 L102 60 H58Z" fill="#b91c1c" />
    </>
  ),

  // 61 — محطة الفضاء: نافذة على الأرض + نجوم + لوحة تحكم
  61: () => (
    <>
      <rect width={W} height={H} fill="#0a0a1f" />
      {Array.from({ length: 30 }).map((_, i) => <circle key={i} cx={(i * 47) % 158 + 2} cy={(i * 19) % 40 + 2} r={i % 4 ? 0.4 : 0.9} fill="#fff" opacity=".85" />)}
      <ellipse cx="60" cy="58" rx="64" ry="30" fill="#1d6fa5" /><path d="M30 40 q10 -6 18 2 q-6 8 -16 4z M70 34 q12 -4 16 6 q-10 6 -18 0z" fill="#22a35a" />
      <rect x="10" y="4" width="100" height="46" rx="8" fill="none" stroke="#94a3b8" strokeWidth="4" />
      <rect x="116" y="8" width="38" height="26" rx="2" fill="#06111f" stroke="#38bdf8" strokeWidth="1" /><path d="M120 28 L128 18 L136 24 L146 12" fill="none" stroke="#22d3ee" strokeWidth="1.2" /><circle cx="124" cy="40" r="2" fill="#ef4444" /><circle cx="132" cy="40" r="2" fill="#22c55e" /><circle cx="140" cy="40" r="2" fill="#fbbf24" />
    </>
  ),
  // 62 — تحت الماء: تدرّج أزرق + أسماك + مرجان + كنز
  62: () => (
    <>
      <defs><linearGradient id="s62w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#38bdf8" /><stop offset="1" stopColor="#0c4a6e" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s62w)" />
      {Array.from({ length: 12 }).map((_, i) => <circle key={i} cx={(i * 37) % 150 + 6} cy={(i * 23) % 46 + 4} r={1 + (i % 3)} fill="none" stroke="#e0f2fe" strokeWidth=".5" />)}
      {[[30, 18, '#f97316'], [90, 28, '#fde047'], [128, 14, '#f472b6']].map(([x, y, c], i) => <g key={i}><ellipse cx={x as number} cy={y as number} rx="7" ry="4" fill={c as string} /><path d={`M${(x as number) + 6} ${y} l6 -4 v8z`} fill={c as string} /><circle cx={(x as number) - 3} cy={(y as number) - 1} r=".9" fill="#111" /></g>)}
      {[12, 44, 120, 146].map((x, i) => <path key={x} d={`M${x} 56 q-4 -14 0 -20 M${x} 56 q4 -10 8 -14 M${x} 56 q-6 -8 -10 -10`} stroke={['#fb7185', '#f59e0b', '#a78bfa', '#34d399'][i]} strokeWidth="2.6" fill="none" strokeLinecap="round" />)}
      <rect x="66" y="46" width="22" height="10" rx="2" fill="#92400e" stroke="#451a03" strokeWidth=".8" /><path d="M66 50 H88" stroke="#fbbf24" strokeWidth="1.2" /><circle cx="77" cy="50" r="1.4" fill="#fbbf24" />
    </>
  ),
  // 63 — الأدغال: ورق عملاق + لِيانة + ببغاء + شلال
  63: () => (
    <>
      <defs><linearGradient id="s63w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#14532d" /><stop offset="1" stopColor="#4d7c0f" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s63w)" />
      <path d="M118 0 H132 V50 H118Z" fill="#bae6fd" opacity=".85" /><path d="M120 0 V50 M126 0 V50" stroke="#fff" strokeWidth=".6" opacity=".7" />
      {[10, 36, 60, 96, 146].map((x, i) => <path key={x} d={`M${x} 0 q${i % 2 ? 10 : -10} 24 0 44`} stroke="#166534" strokeWidth="2" fill="none" />)}
      {[[18, 40], [50, 46], [84, 42], [140, 44]].map(([x, y], i) => <path key={i} d={`M${x} ${y} q-14 -4 -12 -20 q14 0 12 20 q14 -16 26 -8 q-6 14 -26 8z`} fill={['#22c55e', '#16a34a', '#4ade80', '#15803d'][i]} stroke="#052e16" strokeWidth=".6" />)}
      <path d="M96 22 q6 -8 14 -2 q-2 8 -8 8z" fill="#ef4444" /><path d="M104 20 l8 2 l-6 3z" fill="#fde047" /><circle cx="103" cy="21" r=".8" fill="#111" /><path d="M96 28 l-6 10" stroke="#3b82f6" strokeWidth="2" />
    </>
  ),
  // 64 — مختبر الجودة: بنش + مجهر + دوارق
  64: () => (
    <>
      <rect width={W} height={H} fill="#eef2f7" />
      <rect y="0" width={W} height="4" fill="#cbd5e1" />
      <rect x="10" y="10" width="48" height="4" fill="#94a3b8" />{['#22c55e', '#3b82f6', '#f43f5e', '#f59e0b'].map((c, i) => <g key={c}><path d={`M${14 + i * 11} 10 v-6 h6 v6 l3 8 h-12z`} fill={c} opacity=".8" stroke="#475569" strokeWidth=".6" /></g>)}
      <rect x="64" y="12" width="40" height="12" rx="2" fill="#1e3a8a" /><text x="84" y="21" textAnchor="middle" fontSize="6.6" fontWeight="900" fill="#fff">QC LAB</text>
      <rect x="6" y="44" width="148" height="5" fill="#94a3b8" /><rect x="10" y="49" width="4" height="10" fill="#64748b" /><rect x="146" y="49" width="4" height="10" fill="#64748b" />
      <path d="M50 44 V30 h8 l6 -8 h6 v6 l-4 4 v12z" fill="#334155" stroke="#0f172a" strokeWidth=".8" /><circle cx="56" cy="28" r="3" fill="#94a3b8" stroke="#0f172a" strokeWidth=".8" />
      <circle cx="116" cy="34" r="9" fill="rgba(186,230,253,.4)" stroke="#334155" strokeWidth="2" /><path d="M123 41 L134 50" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  // 65 — القطب: سما زرقا + شفق + إيجلو + بطاريق
  65: () => (
    <>
      <defs><linearGradient id="s65w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0f2a4a" /><stop offset="1" stopColor="#bfe3f5" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s65w)" />
      <path d="M0 18 q30 -16 60 0 t60 -6 t40 4" stroke="#34d399" strokeWidth="6" fill="none" opacity=".55" /><path d="M0 26 q30 -14 60 0 t60 -6 t40 4" stroke="#a78bfa" strokeWidth="4" fill="none" opacity=".45" />
      {Array.from({ length: 18 }).map((_, i) => <circle key={i} cx={(i * 43) % 158 + 2} cy={(i * 17) % 20 + 2} r=".6" fill="#fff" />)}
      <path d="M0 44 Q40 36 80 44 T160 42 V60 H0Z" fill="#f1f5f9" />
      <path d="M96 52 a22 22 0 0 1 44 0Z" fill="#e5f2fb" stroke="#94a3b8" strokeWidth="1" /><path d="M110 52 a8 10 0 0 1 16 0z" fill="#1e3a5f" />
      {[18, 38, 60].map((x, i) => <g key={x}><ellipse cx={x} cy={46 + (i % 2) * 3} rx="4" ry="7" fill="#111827" /><ellipse cx={x} cy={48 + (i % 2) * 3} rx="2.4" ry="4.6" fill="#f8fafc" /><path d={`M${x - 1.5} ${40 + (i % 2) * 3} l1.5 -2 l1.5 2z`} fill="#f59e0b" /></g>)}
    </>
  ),
  // 66 — القرون الوسطى: حجر + رايات + مشاعل + قلعة
  66: () => (
    <>
      <rect width={W} height={H} fill="#6b7280" />
      {Array.from({ length: 5 }).map((_, r) => Array.from({ length: 11 }).map((__, c) => <rect key={`${r}${c}`} x={c * 15 - (r % 2) * 7} y={r * 12} width="14" height="11" fill="none" stroke="#4b5563" strokeWidth=".6" />))}
      {[24, 80, 136].map((x, i) => <g key={x}><path d={`M${x - 8} 0 h16 v30 l-8 -6 l-8 6z`} fill={['#b91c1c', '#1d4ed8', '#15803d'][i]} stroke="#111" strokeWidth=".8" /><path d={`M${x - 3} 8 h6 v8 h-6z`} fill="#fde047" /></g>)}
      {[52, 108].map((x) => <g key={x}><rect x={x - 1.4} y="26" width="2.8" height="12" fill="#5a3a1a" /><path d={`M${x} 26 q-5 -6 0 -12 q5 6 0 12z`} fill="#f97316" /><path d={`M${x} 24 q-2 -4 0 -7 q2 3 0 7z`} fill="#fde047" /></g>)}
      <path d="M62 56 V40 h4 v-4 h4 v4 h4 v-4 h4 v4 h4 v16Z" fill="#9ca3af" stroke="#374151" strokeWidth=".8" />
    </>
  ),
  // 67 — سيرك: خيمة مخططة + عجلة + بالونات
  67: () => (
    <>
      <rect width={W} height={H} fill="#312e81" />
      {Array.from({ length: 10 }).map((_, i) => <path key={i} d={`M80 0 L${i * 18 - 10} 56 H${i * 18 + 8}Z`} fill={i % 2 ? '#dc2626' : '#f8fafc'} opacity=".9" />)}
      <path d="M0 0 H160 V6 q-8 6 -16 0 t-16 0 t-16 0 t-16 0 t-16 0 t-16 0 t-16 0 t-16 0 t-16 0 t-16 0Z" fill="#fbbf24" />
      <circle cx="132" cy="32" r="18" fill="none" stroke="#fde68a" strokeWidth="1.6" />{Array.from({ length: 8 }).map((_, i) => <g key={i}><path d={`M132 32 L${132 + Math.cos((i * Math.PI) / 4) * 18} ${32 + Math.sin((i * Math.PI) / 4) * 18}`} stroke="#fde68a" strokeWidth=".8" /><rect x={132 + Math.cos((i * Math.PI) / 4) * 18 - 2.6} y={32 + Math.sin((i * Math.PI) / 4) * 18 - 2} width="5.2" height="4" rx="1" fill={['#ef4444', '#22c55e', '#3b82f6', '#f59e0b'][i % 4]} /></g>)}
      {[[18, '#f43f5e'], [30, '#22d3ee'], [42, '#fde047']].map(([x, c], i) => <g key={i}><ellipse cx={x as number} cy={22 + i * 3} rx="4.4" ry="5.6" fill={c as string} /><path d={`M${x} ${27.6 + i * 3} q-2 8 1 14`} stroke="#fff" strokeWidth=".5" fill="none" /></g>)}
    </>
  ),
  // 68 — مكتب التسعير: آلة حاسبة + رسوم + ورق
  68: () => (
    <>
      <rect width={W} height={H} fill="#dde5d6" />
      <rect x="10" y="6" width="56" height="34" fill="#fff" stroke="#6b7280" strokeWidth="1.2" />{[0, 1, 2, 3, 4].map((i) => <rect key={i} x={16 + i * 9} y={34 - (8 + i * 4)} width="6" height={8 + i * 4} fill={['#22c55e', '#38bdf8'][i % 2]} />)}
      <text x="38" y="14" textAnchor="middle" fontSize="5" fontWeight="900" fill="#475569">% MARGIN</text>
      <rect x="78" y="10" width="30" height="40" rx="3" fill="#1f2937" stroke="#0f172a" strokeWidth="1" /><rect x="82" y="14" width="22" height="9" rx="1" fill="#a7f3d0" /><text x="102" y="21" textAnchor="end" fontSize="6" fontWeight="900" fill="#064e3b">1,250</text>
      {Array.from({ length: 12 }).map((_, i) => <rect key={i} x={82 + (i % 3) * 7.4} y={27 + Math.floor(i / 3) * 5.6} width="5.6" height="4" rx=".8" fill={i === 11 ? '#f59e0b' : '#9ca3af'} />)}
      {[[122, 14], [136, 22], [124, 34]].map(([x, y], i) => <g key={i}><path d={`M${x} ${y} h14 l3 4 v10 h-17z`} fill="#fff" stroke="#111" strokeWidth=".6" /><text x={(x as number) + 7} y={(y as number) + 10} textAnchor="middle" fontSize="5" fontWeight="900" fill="#dc2626">{['٪', '$', '+'][i]}</text></g>)}
    </>
  ),
  // 69 — معبد الفراعنة: أعمدة + نقوش + مشاعل + تابوت ذهبي
  69: () => (
    <>
      <rect width={W} height={H} fill="#b8895a" />
      {Array.from({ length: 5 }).map((_, r) => Array.from({ length: 11 }).map((__, c) => <rect key={`${r}${c}`} x={c * 15 - (r % 2) * 7} y={r * 12} width="14" height="11" fill="none" stroke="#8a6338" strokeWidth=".5" />))}
      {[18, 142].map((x) => <g key={x}><rect x={x - 7} y="0" width="14" height="54" fill="#d9b27c" stroke="#7a5230" strokeWidth="1" />{[8, 20, 32, 44].map((y, i) => <text key={y} x={x} y={y} textAnchor="middle" fontSize="7" fill="#7a5230">{['𓂀', '𓃭', '𓆣', '𓋹'][i]}</text>)}</g>)}
      {[52, 108].map((x) => <g key={x}><rect x={x - 1.4} y="24" width="2.8" height="12" fill="#5a3a1a" /><path d={`M${x} 24 q-5 -6 0 -12 q5 6 0 12z`} fill="#f97316" /></g>)}
      <path d="M68 56 V22 q0 -10 12 -10 q12 0 12 10 V56Z" fill="#d4a437" stroke="#7a5a10" strokeWidth="1.2" /><circle cx="80" cy="24" r="5" fill="#1d4ed8" stroke="#7a5a10" strokeWidth=".8" /><path d="M72 36 h16 M72 42 h16 M72 48 h16" stroke="#1d4ed8" strokeWidth="2" />
    </>
  ),
  // 70 — الغرب: صالون + صحرا + صبار + لافتة
  70: () => (
    <>
      <defs><linearGradient id="s70w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f59e0b" /><stop offset="1" stopColor="#fde68a" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s70w)" />
      <circle cx="132" cy="18" r="9" fill="#fff3b0" />
      <path d="M0 44 Q30 34 60 44 T120 42 T160 44 V60 H0Z" fill="#d6a05a" />
      <rect x="40" y="18" width="62" height="36" fill="#8a4b24" stroke="#4a2410" strokeWidth="1.2" /><path d="M36 18 H106 V12 H36Z" fill="#6b3a1a" />
      <rect x="54" y="20" width="34" height="9" fill="#f5deb3" stroke="#4a2410" strokeWidth=".8" /><text x="71" y="27" textAnchor="middle" fontSize="6.4" fontWeight="900" fill="#7c2d12">SALOON</text>
      <path d="M64 54 V40 h16 V54" fill="#3b1a06" /><path d="M64 40 Q72 46 80 40" fill="none" stroke="#fde68a" strokeWidth="1" />
      <path d="M126 56 V30 M126 40 q-8 -2 -8 -10 M126 36 q8 -2 8 -10" stroke="#15803d" strokeWidth="4" fill="none" strokeLinecap="round" />
    </>
  ),
  // 71 — جزيرة استوائية: بحر + شمس + نخل + أرجوحة
  71: () => (
    <>
      <defs><linearGradient id="s71w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7dd3fc" /><stop offset=".6" stopColor="#e0f2fe" /><stop offset="1" stopColor="#fde68a" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s71w)" />
      <circle cx="100" cy="16" r="8" fill="#fde047" />
      <path d="M0 34 q20 -4 40 0 t40 0 t40 0 t40 0 V46 H0Z" fill="#06b6d4" />
      <path d="M0 46 Q80 40 160 46 V60 H0Z" fill="#fde68a" />
      {[[20, -1], [138, 1]].map(([x, d], i) => <g key={i}><path d={`M${x} 56 q${(d as number) * 4} -22 ${(d as number) * 2} -34`} stroke="#8a5a2b" strokeWidth="3" fill="none" strokeLinecap="round" />{[-12, -4, 6, 14].map((a) => <path key={a} d={`M${(x as number) + (d as number) * 2} 22 q${a / 2} -8 ${a} 0`} stroke="#16a34a" strokeWidth="3" fill="none" strokeLinecap="round" />)}</g>)}
      <path d="M38 40 L38 52 M70 40 L70 52" stroke="#8a5a2b" strokeWidth="1.6" /><path d="M38 46 Q54 54 70 46" fill="none" stroke="#f43f5e" strokeWidth="3" />
    </>
  ),
  // 72 — فرز العيوب: سير + عدسة + سلة رفض
  72: () => (
    <>
      <rect width={W} height={H} fill="#3f4a5a" />
      <rect x="0" y="40" width={W} height="9" fill="#1f2530" />{Array.from({ length: 20 }).map((_, i) => <circle key={i} cx={4 + i * 8} cy="44.5" r="2.2" fill="#6b7280" />)}
      {[[10, '#16a34a'], [34, '#16a34a'], [58, '#dc2626'], [82, '#16a34a']].map(([x, c], i) => <g key={i}><rect x={x as number} y="28" width="14" height="12" rx="2" fill={c as string} stroke="#0006" strokeWidth=".6" />{i === 2 && <text x={(x as number) + 7} y="38" textAnchor="middle" fontSize="9" fontWeight="900" fill="#fff">✖</text>}</g>)}
      <circle cx="64" cy="16" r="10" fill="rgba(186,230,253,.35)" stroke="#e2e8f0" strokeWidth="2" /><path d="M64 26 V36" stroke="#e2e8f0" strokeWidth="2" />
      <rect x="108" y="30" width="26" height="22" rx="2" fill="#7f1d1d" stroke="#fecaca" strokeWidth="1" /><text x="121" y="44" textAnchor="middle" fontSize="5" fontWeight="900" fill="#fecaca">REJECT</text>
      <rect x="100" y="6" width="50" height="10" rx="2" fill="#0f172a" stroke="#fbbf24" strokeWidth="1" /><text x="125" y="13.4" textAnchor="middle" fontSize="5.4" fontWeight="900" fill="#fbbf24">INSPECT</text>
    </>
  ),
  // 73 — شارع طوكيو الليلي: لافتات نيون + فوانيس
  73: () => (
    <>
      <rect width={W} height={H} fill="#0b0720" />
      {[[6, 4, 20, 40, '#ec4899'], [30, 10, 26, 34, '#22d3ee'], [62, 2, 22, 44, '#a78bfa'], [90, 8, 28, 38, '#f59e0b'], [124, 4, 32, 42, '#34d399']].map(([x, y, w, h, c], i) => <g key={i}><rect x={x as number} y={y as number} width={w as number} height={h as number} fill="#140d33" stroke={c as string} strokeWidth="1" /><rect x={(x as number) + 3} y={(y as number) + 4} width={(w as number) - 6} height="7" fill={c as string} opacity=".85" />{[0, 1, 2].map((k) => <rect key={k} x={(x as number) + 4} y={(y as number) + 16 + k * 8} width="3" height="3" fill="#fde68a" opacity=".8" />)}</g>)}
      <text x="40" y="9" textAnchor="middle" fontSize="6" fontWeight="900" fill="#22d3ee" style={{ filter: 'drop-shadow(0 0 2px #22d3ee)' }}>OPEN</text>
      {[20, 74, 118, 150].map((x, i) => <g key={x}><path d={`M${x} 0 V${8 + (i % 2) * 4}`} stroke="#fde68a" strokeWidth=".5" /><ellipse cx={x} cy={14 + (i % 2) * 4} rx="4" ry="5" fill="#ef4444" stroke="#7f1d1d" strokeWidth=".6" /></g>)}
    </>
  ),
  // 74 — سوق الكريسماس: ثلج + أكشاك + شجرة + إضاءة
  74: () => (
    <>
      <rect width={W} height={H} fill="#16294a" />
      {Array.from({ length: 28 }).map((_, i) => <circle key={i} cx={(i * 37) % 158 + 2} cy={(i * 17) % 54 + 2} r={i % 3 ? 0.6 : 1} fill="#fff" opacity=".9" />)}
      <path d="M0 4 q20 8 40 0 t40 0 t40 0 t40 0" stroke="#d1d5db" strokeWidth=".6" fill="none" />{Array.from({ length: 12 }).map((_, i) => <circle key={i} cx={6 + i * 13.5} cy={i % 2 ? 8 : 6} r="1.3" fill={['#fbbf24', '#f87171', '#60a5fa', '#34d399'][i % 4]} />)}
      {[8, 100].map((x, i) => <g key={x}><rect x={x} y="26" width="38" height="26" fill="#8a4b24" stroke="#4a2410" strokeWidth="1" /><path d={`M${x - 3} 26 L${x + 19} 14 L${x + 41} 26Z`} fill={i ? '#15803d' : '#b91c1c'} stroke="#111" strokeWidth=".8" /><rect x={x + 5} y="34" width="28" height="9" fill="#fde68a" opacity=".85" /></g>)}
      <path d="M60 56 L74 18 L88 56Z" fill="#166534" stroke="#052e16" strokeWidth=".8" /><path d="M74 10 l1.4 3.4 l3.6 .3 l-2.8 2.4 l.9 3.5 l-3.1 -1.9 l-3.1 1.9 l.9 -3.5 l-2.8 -2.4 l3.6 -.3z" fill="#fde047" />{[[68, 36], [80, 30], [74, 46], [84, 48]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.5" fill={['#ef4444', '#60a5fa', '#fde68a', '#f472b6'][i]} />)}
    </>
  ),
  // 75 — خزنة الحسابات: باب خزنة + عملات + أرقام
  75: () => (
    <>
      <rect width={W} height={H} fill="#2a3340" />
      <circle cx="56" cy="30" r="26" fill="#6b7280" stroke="#111827" strokeWidth="2" /><circle cx="56" cy="30" r="19" fill="#9ca3af" stroke="#374151" strokeWidth="1.6" /><circle cx="56" cy="30" r="5" fill="#fbbf24" stroke="#78350f" strokeWidth="1" />{Array.from({ length: 6 }).map((_, i) => <path key={i} d={`M56 30 L${56 + Math.cos((i * Math.PI) / 3) * 17} ${30 + Math.sin((i * Math.PI) / 3) * 17}`} stroke="#374151" strokeWidth="2" />)}
      <text x="104" y="26" textAnchor="middle" fontSize="6" fontWeight="900" fill="#fbbf24">VAULT</text>
      {[100, 116, 132].map((x, i) => <g key={x}>{Array.from({ length: 3 + i * 2 }).map((_, k) => <ellipse key={k} cx={x + 6} cy={54 - k * 3.4} rx="7" ry="2.2" fill="#fbbf24" stroke="#78350f" strokeWidth=".6" />)}</g>)}
      <text x="124" y="16" textAnchor="middle" fontSize="9" fontWeight="900" fill="#34d399">+12%</text>
    </>
  ),
  // 76 — مصنع الأحلام: سحاب ملون + تروس + نجوم
  76: () => (
    <>
      <defs><linearGradient id="s76w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#a78bfa" /><stop offset=".5" stopColor="#f9a8d4" /><stop offset="1" stopColor="#fde68a" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s76w)" />
      {[[20, 14], [90, 10], [132, 20]].map(([x, y], i) => <g key={i} fill="#fff" opacity=".85"><ellipse cx={x} cy={y} rx="14" ry="5" /><ellipse cx={(x as number) + 8} cy={(y as number) - 3} rx="8" ry="5" /></g>)}
      {[[40, 36, 12], [100, 40, 16], [140, 30, 9]].map(([x, y, r], i) => <g key={i} transform={`translate(${x} ${y})`}><circle r={r as number} fill={['#34d399', '#f59e0b', '#38bdf8'][i]} stroke="#fff" strokeWidth="1.4" />{Array.from({ length: 8 }).map((_, k) => <rect key={k} x="-1.6" y={-(r as number) - 3.4} width="3.2" height="4" fill={['#34d399', '#f59e0b', '#38bdf8'][i]} stroke="#fff" strokeWidth=".6" transform={`rotate(${k * 45})`} />)}<circle r={(r as number) / 3} fill="#fff" /></g>)}
      {Array.from({ length: 10 }).map((_, i) => <text key={i} x={(i * 41) % 150 + 6} y={(i * 13) % 50 + 6} fontSize="5" fill="#fff" opacity=".9">★</text>)}
    </>
  ),
  // 77 — المترو: بلاط + قطر + رصيف + لافتة
  77: () => (
    <>
      <rect width={W} height={H} fill="#e5e7eb" />
      {Array.from({ length: 4 }).map((_, r) => Array.from({ length: 16 }).map((__, c) => <rect key={`${r}${c}`} x={c * 10} y={r * 8} width="10" height="8" fill="none" stroke="#cbd5e1" strokeWidth=".4" />))}
      <rect x="20" y="4" width="50" height="12" rx="2" fill="#1d4ed8" /><text x="45" y="13" textAnchor="middle" fontSize="7" fontWeight="900" fill="#fff">METRO</text>
      <rect x="0" y="26" width={W} height="22" fill="#1f2937" />
      <rect x="6" y="24" width="120" height="22" rx="4" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1" />{[0, 1, 2, 3].map((i) => <rect key={i} x={12 + i * 29} y="28" width="22" height="10" rx="1.5" fill="#bae6fd" stroke="#1f2937" strokeWidth=".8" />)}
      <circle cx="132" cy="38" r="3" fill="#fde047" /><rect x="0" y="48" width={W} height="3" fill="#fbbf24" />
      <rect x="138" y="8" width="16" height="22" fill="#0f172a" stroke="#475569" strokeWidth=".8" /><circle cx="146" cy="16" r="4" fill="#f8fafc" /><path d="M146 16 V13 M146 16 l2 1" stroke="#111" strokeWidth=".8" />
    </>
  ),
  // 78 — قلعة الجبل: جبل + قلعة + رايات + سحب
  78: () => (
    <>
      <defs><linearGradient id="s78w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#60a5fa" /><stop offset="1" stopColor="#dbeafe" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s78w)" />
      <path d="M0 58 L50 10 L84 40 L110 20 L160 58Z" fill="#6b7280" stroke="#374151" strokeWidth="1" /><path d="M50 10 L62 22 L54 24 L58 34 L40 30Z" fill="#f8fafc" />
      <path d="M60 36 V20 h5 v-4 h5 v4 h5 v-4 h5 v4 h5 V36Z" fill="#cbd5e1" stroke="#475569" strokeWidth=".8" /><rect x="70" y="24" width="6" height="12" fill="#1e293b" /><path d="M72 16 V6 l9 3 l-9 3" fill="#dc2626" stroke="#111" strokeWidth=".5" />
      {[[14, 14], [118, 8], [140, 20]].map(([x, y], i) => <g key={i} fill="#fff" opacity=".9"><ellipse cx={x} cy={y} rx="12" ry="4" /><ellipse cx={(x as number) + 6} cy={(y as number) - 2} rx="7" ry="4" /></g>)}
    </>
  ),
  // 79 — غرفة التحكم الكبرى: جدار شاشات + إنذار
  79: () => (
    <>
      <rect width={W} height={H} fill="#10141c" />
      {Array.from({ length: 12 }).map((_, i) => { const x = 6 + (i % 6) * 26; const y = 4 + Math.floor(i / 6) * 20; return (<g key={i}><rect x={x} y={y} width="23" height="17" rx="1" fill="#06111f" stroke={['#22d3ee', '#f59e0b', '#22c55e'][i % 3]} strokeWidth=".9" /><path d={`M${x + 2} ${y + 13} L${x + 8} ${y + 8} L${x + 13} ${y + 11} L${x + 21} ${y + 4}`} fill="none" stroke={['#22d3ee', '#f59e0b', '#22c55e'][i % 3]} strokeWidth=".9" /></g>); })}
      <circle cx="80" cy="46" r="5" fill="#ef4444" /><path d="M80 46 m-12 0 a12 12 0 0 1 24 0" fill="none" stroke="#ef4444" strokeWidth="1.2" opacity=".6" /><path d="M80 46 m-18 0 a18 18 0 0 1 36 0" fill="none" stroke="#ef4444" strokeWidth="1" opacity=".35" />
      <rect x="6" y="48" width="48" height="8" rx="1" fill="#1f2937" /><rect x="106" y="48" width="48" height="8" rx="1" fill="#1f2937" />{[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={12 + i * 8} cy="52" r="1.6" fill={['#22c55e', '#fbbf24', '#ef4444'][i % 3]} />)}
    </>
  ),
  // 80 — قمة العالم: قمة الجبل + نجوم + شفق + علم
  80: () => (
    <>
      <defs><linearGradient id="s80w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#060616" /><stop offset="1" stopColor="#3b2a7a" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s80w)" />
      {Array.from({ length: 34 }).map((_, i) => <circle key={i} cx={(i * 47) % 158 + 2} cy={(i * 19) % 34 + 2} r={i % 4 ? 0.4 : 0.9} fill="#fff" />)}
      <path d="M0 22 q30 -18 60 0 t60 -6 t40 4" stroke="#34d399" strokeWidth="7" fill="none" opacity=".45" />
      <path d="M0 58 L40 30 L70 44 L100 12 L134 40 L160 30 V58Z" fill="#1e293b" stroke="#475569" strokeWidth="1" /><path d="M100 12 L112 24 L104 26 L108 34 L90 30Z" fill="#f8fafc" />
      <path d="M100 12 V0 L112 4 L100 8" fill="#ef4444" stroke="#111" strokeWidth=".5" />
      <text x="40" y="22" textAnchor="middle" fontSize="6" fontWeight="900" fill="#fde68a" style={{ filter: 'drop-shadow(0 0 2px #fbbf24)' }}>TOP OF THE WORLD</text>
    </>
  ),

  // 81 — كهف العصر الحجري: صخر + رسومات + نار
  81: () => (
    <>
      <defs><linearGradient id="s81w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a3320" /><stop offset="1" stopColor="#7a5632" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s81w)" />
      {[[8, 6, 22, 12], [120, 4, 30, 14], [60, 2, 18, 8]].map(([x, y, w, h], i) => <ellipse key={i} cx={(x as number) + (w as number) / 2} cy={(y as number) + (h as number) / 2} rx={(w as number) / 2} ry={(h as number) / 2} fill="#5c4128" />)}
      <g stroke="#e8d3a8" strokeWidth="1.6" fill="none" strokeLinecap="round"><circle cx="40" cy="22" r="2.4" /><path d="M40 24.4 V34 M40 28 l-6 4 M40 28 l6 4 M40 34 l-4 8 M40 34 l4 8" /><path d="M64 38 q8 -14 20 -8 q6 -6 10 2 q-4 8 -10 6 q-8 10 -20 0z" /><path d="M112 40 l6 -14 l6 14 M118 30 l8 -10" /></g>
      <path d="M96 56 l10 -10 l10 10Z" fill="#6b7280" stroke="#374151" strokeWidth=".8" /><path d="M106 48 q-8 -8 0 -16 q8 8 0 16z" fill="#f97316" /><path d="M106 46 q-4 -5 0 -10 q4 5 0 10z" fill="#fde047" />
      <path d="M0 0 L12 0 L4 20Z M148 0 H160 V16Z" fill="#33220f" />
    </>
  ),
  // 82 — بغداد القديمة: قباب + مآذن + هلال + فوانيس
  82: () => (
    <>
      <defs><linearGradient id="s82w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1e1b4b" /><stop offset="1" stopColor="#c2410c" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s82w)" />
      <circle cx="132" cy="14" r="8" fill="#fde68a" /><circle cx="136" cy="12" r="7" fill="#2a2058" />
      {Array.from({ length: 16 }).map((_, i) => <circle key={i} cx={(i * 43) % 150 + 4} cy={(i * 13) % 22 + 2} r=".6" fill="#fff" />)}
      <path d="M30 56 V30 q24 -26 48 0 V56Z" fill="#e5c07b" stroke="#8a5a1e" strokeWidth="1" /><path d="M54 8 V4" stroke="#d4a437" strokeWidth="1.4" /><circle cx="54" cy="3" r="1.6" fill="#d4a437" />
      {[16, 98, 126].map((x, i) => <g key={x}><rect x={x - 3} y={i === 0 ? 14 : 24} width="6" height={i === 0 ? 42 : 32} fill="#d9b27c" stroke="#8a5a1e" strokeWidth=".8" /><path d={`M${x - 4} ${i === 0 ? 14 : 24} q4 -10 8 0z`} fill="#b45309" /></g>)}
      <path d="M44 56 V42 q10 -12 20 0 V56Z" fill="#1c1409" />
      {[[110, 40, '#b91c1c'], [136, 44, '#1d4ed8']].map(([x, y, c], i) => <rect key={i} x={(x as number) - 7} y={y as number} width="14" height="14" fill={c as string} stroke="#fde68a" strokeWidth=".8" />)}
    </>
  ),
  // 83 — سفينة القراصنة: ساري + شراع جمجمة + بحر
  83: () => (
    <>
      <defs><linearGradient id="s83w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b132b" /><stop offset="1" stopColor="#1c3d6e" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s83w)" />
      <circle cx="136" cy="12" r="6" fill="#e5e7eb" />{Array.from({ length: 14 }).map((_, i) => <circle key={i} cx={(i * 47) % 120 + 4} cy={(i * 11) % 24 + 2} r=".6" fill="#fff" />)}
      <rect x="78" y="4" width="3" height="48" fill="#5a3a1a" /><path d="M81 8 H128 V38 Q104 44 81 38Z" fill="#f5f3ea" stroke="#5a3a1a" strokeWidth="1" /><circle cx="104" cy="20" r="6" fill="#111" /><path d="M99 26 h10 M101 18 h1 M106 18 h1" stroke="#f5f3ea" strokeWidth="1.4" /><path d="M96 30 l16 8 M112 30 l-16 8" stroke="#111" strokeWidth="1.6" />
      <path d="M30 52 L38 42 H122 L132 52Z" fill="#6b3f1d" stroke="#2a1608" strokeWidth="1.2" />{[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={48 + i * 16} cy="47" r="2" fill="#111" />)}
      <path d="M0 52 q10 -4 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 V60 H0Z" fill="#134e8a" />
      <rect x="140" y="44" width="14" height="8" rx="1" fill="#92400e" stroke="#451a03" strokeWidth=".6" /><path d="M140 47 H154" stroke="#fbbf24" strokeWidth="1" />
    </>
  ),
  // 84 — مصنع الألوان: عجلة ألوان + دلاء + قطرات
  84: () => (
    <>
      <rect width={W} height={H} fill="#f1efe9" />
      <g transform="translate(40 28)">{['#ef4444', '#f97316', '#fde047', '#22c55e', '#38bdf8', '#6366f1', '#a855f7', '#ec4899'].map((c, i) => <path key={c} d={`M0 0 L${Math.cos(((i - 0.5) * Math.PI) / 4) * 20} ${Math.sin(((i - 0.5) * Math.PI) / 4) * 20} A20 20 0 0 1 ${Math.cos(((i + 0.5) * Math.PI) / 4) * 20} ${Math.sin(((i + 0.5) * Math.PI) / 4) * 20}Z`} fill={c} />)}<circle r="5" fill="#fff" /></g>
      <rect x="76" y="6" width="44" height="10" rx="2" fill="#111827" /><text x="98" y="13.6" textAnchor="middle" fontSize="5.4" fontWeight="900" fill="#fde68a">COLOR LAB</text>
      {['#ef4444', '#2563eb', '#16a34a', '#f59e0b', '#a855f7'].map((c, i) => <g key={c}><path d={`M${72 + i * 17} 38 h13 l-1.4 14 h-10z`} fill="#cbd5e1" stroke="#475569" strokeWidth=".8" /><ellipse cx={78.5 + i * 17} cy="38" rx="6.5" ry="2" fill={c} /></g>)}
      {[[84, 20], [112, 24], [138, 18]].map(([x, y], i) => <path key={i} d={`M${x} ${y} q-3 5 0 7 q3 -2 0 -7z`} fill={['#ef4444', '#2563eb', '#22c55e'][i]} />)}
    </>
  ),
  // 85 — الساموراي: بوابة توري + باغودا + كرز + جبل
  85: () => (
    <>
      <defs><linearGradient id="s85w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fbcfe8" /><stop offset="1" stopColor="#fff7ed" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s85w)" />
      <circle cx="126" cy="18" r="9" fill="#ef4444" opacity=".85" />
      <path d="M0 50 L40 22 L70 40 L100 18 L160 50Z" fill="#94a3b8" opacity=".7" />
      <path d="M44 56 V42 h-6 l10 -8 h-6 l10 -8 h-6 l8 -7 l8 7 h-6 l10 8 h-6 l10 8 h-6 V56Z" fill="#b45309" stroke="#451a03" strokeWidth=".8" />
      <path d="M96 56 V28 M122 56 V28 M90 28 H128 M94 34 H124" stroke="#dc2626" strokeWidth="3" fill="none" strokeLinecap="round" />
      {Array.from({ length: 22 }).map((_, i) => <circle key={i} cx={(i * 31) % 150 + 4} cy={(i * 17) % 50 + 2} r="1.2" fill="#f9a8d4" />)}
    </>
  ),
  // 86 — الديناصورات: بركان + سراخس + ديناصور
  86: () => (
    <>
      <defs><linearGradient id="s86w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f97316" /><stop offset="1" stopColor="#fde68a" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s86w)" />
      <path d="M92 56 L112 18 H128 L148 56Z" fill="#5a3a2a" stroke="#2a1608" strokeWidth="1" /><path d="M114 18 q-6 -14 6 -18 q12 4 6 18z" fill="#ef4444" opacity=".85" /><circle cx="120" cy="8" r="5" fill="#fde047" opacity=".7" />
      {[10, 30, 70].map((x) => <g key={x}>{[-12, -4, 4, 12].map((d) => <path key={d} d={`M${x} 56 q${d} -14 ${d * 1.4} -22`} stroke="#166534" strokeWidth="2.6" fill="none" strokeLinecap="round" />)}</g>)}
      <path d="M44 52 q-2 -16 8 -18 q6 -10 14 -4 q6 -2 4 8 q4 4 -2 12 h-6 v-6 h-6 v6z" fill="#65a30d" stroke="#1a2e05" strokeWidth=".8" /><circle cx="64" cy="32" r="1" fill="#111" />
      <ellipse cx="82" cy="54" rx="5" ry="6" fill="#f5f3ea" stroke="#a8a29e" strokeWidth=".8" />
    </>
  ),
  // 87 — مصنع الروبوتات: أذرع + روبوتات + تروس
  87: () => (
    <>
      <rect width={W} height={H} fill="#1e293b" />
      <rect y="0" width={W} height="6" fill="#0f172a" />{[24, 80, 136].map((x) => <path key={x} d={`M${x} 6 v10 M${x - 8} 24 l2 -8 h12 l2 8z`} stroke="#fbbf24" strokeWidth="1" fill="#475569" />)}
      <rect x="0" y="46" width={W} height="8" fill="#0b1220" />{Array.from({ length: 20 }).map((_, i) => <circle key={i} cx={4 + i * 8} cy="50" r="2.2" fill="#475569" />)}
      {[16, 68, 120].map((x, i) => <g key={x}><rect x={x} y="28" width="16" height="18" rx="2" fill={['#38bdf8', '#f59e0b', '#a78bfa'][i]} stroke="#0f172a" strokeWidth="1" /><rect x={x + 3} y="22" width="10" height="7" rx="1.5" fill="#cbd5e1" stroke="#0f172a" strokeWidth=".8" /><circle cx={x + 6} cy="25" r="1.2" fill="#ef4444" /><circle cx={x + 10} cy="25" r="1.2" fill="#ef4444" /><path d={`M${x + 8} 22 v-4`} stroke="#cbd5e1" strokeWidth="1" /></g>)}
      <text x="80" y="14" textAnchor="middle" fontSize="6" fontWeight="900" fill="#fbbf24">ROBOTICS</text>
    </>
  ),
  // 88 — قصر الجليد: جدران بلّورية + ثريا + ثلج
  88: () => (
    <>
      <defs><linearGradient id="s88w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#bae6fd" /><stop offset="1" stopColor="#e0f2fe" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s88w)" />
      {[[8, 44, 14], [26, 52, 22], [118, 50, 24], [140, 44, 16], [150, 54, 10]].map(([x, y, h], i) => <path key={i} d={`M${x} 56 L${(x as number) + 5} ${y} L${(x as number) + 10} 56Z`} fill="#7dd3fc" stroke="#0ea5e9" strokeWidth=".6" opacity=".9" transform={`scale(1 ${(h as number) / 14}) translate(0 ${56 - 56 * ((h as number) / 14)})`} />)}
      <path d="M80 0 V10" stroke="#94a3b8" strokeWidth=".6" />{[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${80 - 14 + i * 7} 12 l-2 8`} stroke="#38bdf8" strokeWidth="1.6" />)}<path d="M64 10 H96" stroke="#94a3b8" strokeWidth="1.4" /><circle cx="80" cy="22" r="1.8" fill="#fff" />
      <path d="M62 56 V30 q0 -10 18 -10 q18 0 18 10 V56Z" fill="#a5d8f5" stroke="#38bdf8" strokeWidth="1.2" /><path d="M70 56 V34 h20 V56Z" fill="#e0f2fe" />
      {Array.from({ length: 24 }).map((_, i) => <circle key={i} cx={(i * 37) % 156 + 2} cy={(i * 19) % 50 + 2} r={i % 3 ? 0.6 : 1} fill="#fff" />)}
    </>
  ),
  // 89 — الأوبرا: ستائر حمراء + شرفات + كشاف
  89: () => (
    <>
      <rect width={W} height={H} fill="#2a0a14" />
      <path d="M0 0 H160 V8 Q80 18 0 8Z" fill="#7f1d1d" />
      <path d="M0 0 h38 q-10 28 -6 60 h-32z M160 0 h-38 q10 28 6 60 h32z" fill="#991b1b" />
      {[48, 80, 112].map((x) => <path key={x} d={`M${x} 8 L${x - 8} 56 H${x + 8}Z`} fill="#fde68a" opacity=".13" />)}
      <rect x="46" y="12" width="68" height="14" rx="2" fill="#1f0a10" stroke="#d4a437" strokeWidth="1.2" /><text x="80" y="22" textAnchor="middle" fontSize="7" fontWeight="900" fill="#fde68a">OPERA</text>
      {[44, 92].map((x) => <g key={x}><rect x={x} y="32" width="24" height="14" rx="1" fill="#3b0d1a" stroke="#d4a437" strokeWidth=".8" /><circle cx={x + 8} cy="38" r="2.4" fill="#e5d3bd" /><circle cx={x + 16} cy="38" r="2.4" fill="#e5d3bd" /></g>)}
    </>
  ),
  // 90 — مصنع الذهب: سبائك + فرن متوهّج + ماسورة
  90: () => (
    <>
      <rect width={W} height={H} fill="#1f1a12" />
      <rect x="10" y="8" width="48" height="36" rx="3" fill="#3b2e1a" stroke="#0a0806" strokeWidth="1.4" /><path d="M16 44 V24 q18 -20 36 0 V44Z" fill="#f97316" /><path d="M24 44 V30 q10 -12 20 0 V44Z" fill="#fde047" /><text x="34" y="53" textAnchor="middle" fontSize="5" fontWeight="900" fill="#fbbf24">FURNACE</text>
      {[0, 1, 2, 3].map((r) => Array.from({ length: 4 - r }).map((_, c) => <path key={`${r}${c}`} d={`M${86 + c * 16 + r * 8} ${52 - r * 8} h14 l-2 -7 h-10z`} fill="#fbbf24" stroke="#78350f" strokeWidth=".7" />))}
      <text x="118" y="14" textAnchor="middle" fontSize="8" fontWeight="900" fill="#fbbf24" style={{ filter: 'drop-shadow(0 0 2px #f59e0b)' }}>GOLD</text>
      <path d="M66 44 q18 6 20 -2" stroke="#6b7280" strokeWidth="3" fill="none" />
    </>
  ),
  // 91 — مرصد النجوم: قبة + تلسكوب + كواكب
  91: () => (
    <>
      <rect width={W} height={H} fill="#0a0a28" />
      {Array.from({ length: 36 }).map((_, i) => <circle key={i} cx={(i * 47) % 158 + 2} cy={(i * 19) % 44 + 2} r={i % 4 ? 0.4 : 0.9} fill="#fff" />)}
      <circle cx="122" cy="18" r="9" fill="#a78bfa" /><ellipse cx="122" cy="18" rx="15" ry="3.4" fill="none" stroke="#fde68a" strokeWidth="1.2" /><circle cx="26" cy="16" r="5" fill="#f87171" />
      <path d="M44 56 V36 q36 -34 72 0 V56Z" fill="#cbd5e1" stroke="#475569" strokeWidth="1.4" /><path d="M76 24 L84 24 L88 56 H72Z" fill="#0a0a28" /><path d="M58 50 L98 22 L104 28 L66 56Z" fill="#475569" stroke="#0f172a" strokeWidth="1" />
    </>
  ),
  // 92 — مدينة السحاب: جزر عائمة + قوس قزح
  92: () => (
    <>
      <defs><linearGradient id="s92w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#60a5fa" /><stop offset="1" stopColor="#e0f2fe" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s92w)" />
      {['#ef4444', '#f59e0b', '#fde047', '#22c55e', '#38bdf8', '#8b5cf6'].map((c, i) => <path key={c} d={`M10 ${58 - i * 2} q70 -${60 - i * 4} 140 0`} stroke={c} strokeWidth="2.2" fill="none" opacity=".6" />)}
      {[[28, 38], [80, 30], [130, 40]].map(([x, y], i) => <g key={i}><path d={`M${(x as number) - 18} ${y} h36 l-6 10 h-24z`} fill="#8a6a3a" stroke="#3b2a14" strokeWidth=".8" /><path d={`M${(x as number) - 18} ${y} q18 -10 36 0z`} fill="#4ade80" /><rect x={(x as number) - 4} y={(y as number) - 12} width="8" height="9" fill="#f5f3ea" stroke="#475569" strokeWidth=".6" /><path d={`M${(x as number) - 5} ${(y as number) - 12} l5 -5 l5 5z`} fill="#dc2626" /></g>)}
      {[[12, 12], [100, 8], [148, 14]].map(([x, y], i) => <g key={i} fill="#fff" opacity=".9"><ellipse cx={x} cy={y} rx="12" ry="4" /><ellipse cx={(x as number) + 6} cy={(y as number) - 2} rx="7" ry="4" /></g>)}
    </>
  ),
  // 93 — المركز اللوجستي: رفوف + درونز + هولوغرام
  93: () => (
    <>
      <rect width={W} height={H} fill="#0e1a2a" />
      <rect x="6" y="10" width="40" height="36" fill="none" stroke="#22d3ee" strokeWidth="1" />{[0, 1, 2].map((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={9 + c * 12} y={13 + r * 11} width="10" height="9" fill="#164e63" stroke="#22d3ee" strokeWidth=".5" />))}
      <text x="26" y="54" textAnchor="middle" fontSize="5" fontWeight="900" fill="#22d3ee">HUB</text>
      {[[78, 20], [104, 12], [130, 24]].map(([x, y], i) => <g key={i}><path d={`M${(x as number) - 8} ${y} h16`} stroke="#94a3b8" strokeWidth="1.6" /><circle cx={(x as number) - 8} cy={y as number} r="2.4" fill="none" stroke="#22d3ee" /><circle cx={(x as number) + 8} cy={y as number} r="2.4" fill="none" stroke="#22d3ee" /><rect x={(x as number) - 3} y={(y as number) + 2} width="6" height="6" fill="#c8914f" stroke="#7a4a1d" strokeWidth=".5" /></g>)}
      <ellipse cx="100" cy="52" rx="22" ry="4" fill="#22d3ee" opacity=".35" /><path d="M100 52 V32" stroke="#22d3ee" strokeWidth=".6" /><rect x="86" y="30" width="28" height="12" fill="#22d3ee" opacity=".18" stroke="#22d3ee" strokeWidth=".6" />
    </>
  ),
  // 94 — البندقية: قنوات + جندول + مباني ملونة
  94: () => (
    <>
      <defs><linearGradient id="s94w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fcd9a8" /><stop offset="1" stopColor="#fff1dc" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s94w)" />
      {[[0, '#e76f51'], [34, '#f4a261'], [68, '#e9c46a'], [102, '#2a9d8f'], [132, '#e76f51']].map(([x, c], i) => <g key={i}><rect x={x as number} y={14 + (i % 2) * 6} width="30" height={26 - (i % 2) * 6} fill={c as string} stroke="#0003" strokeWidth=".6" />{[0, 1, 2].map((k) => <rect key={k} x={(x as number) + 4 + k * 9} y={20 + (i % 2) * 6} width="5" height="8" fill="#fef3c7" stroke="#7a4a1d" strokeWidth=".5" />)}</g>)}
      <path d="M0 42 H160 V60 H0Z" fill="#2a9d8f" />{[0, 1, 2, 3].map((i) => <path key={i} d={`M${6 + i * 40} 48 q8 -3 16 0`} stroke="#fff" strokeWidth=".8" fill="none" opacity=".7" />)}
      <path d="M50 52 q30 8 60 0 l-6 -6 H56z" fill="#111827" /><path d="M110 52 q4 -8 2 -14" stroke="#111827" strokeWidth="1.6" fill="none" />
    </>
  ),
  // 95 — مهرجان الألوان: سحب غبار ملوّن + قصر
  95: () => (
    <>
      <rect width={W} height={H} fill="#fff7ed" />
      {[[20, 24, '#ec4899', 22], [58, 16, '#22d3ee', 20], [100, 26, '#facc15', 24], [138, 20, '#a855f7', 20], [80, 40, '#22c55e', 22], [30, 46, '#f97316', 18], [128, 46, '#3b82f6', 18]].map(([x, y, c, r], i) => <circle key={i} cx={x as number} cy={y as number} r={r as number} fill={c as string} opacity=".55" />)}
      <path d="M52 56 V36 q28 -26 56 0 V56Z" fill="#fde68a" stroke="#b45309" strokeWidth="1" opacity=".9" /><path d="M64 56 V42 q16 -14 32 0 V56Z" fill="#7c2d12" opacity=".8" />
      <text x="80" y="14" textAnchor="middle" fontSize="8" fontWeight="900" fill="#be185d">HOLI</text>
    </>
  ),
  // 96 — مصنع الأساطير: سندان + نيران سحرية + رونز
  96: () => (
    <>
      <rect width={W} height={H} fill="#1a1020" />
      {Array.from({ length: 16 }).map((_, i) => <circle key={i} cx={(i * 41) % 156 + 2} cy={(i * 17) % 40 + 2} r=".8" fill={['#f97316', '#a78bfa', '#22d3ee'][i % 3]} />)}
      <path d="M18 56 q-6 -22 10 -30 q-2 12 8 12 q-4 -14 8 -22 q12 18 0 40Z" fill="#f97316" /><path d="M24 56 q-2 -12 6 -18 q10 10 2 18Z" fill="#fde047" />
      <path d="M72 46 h40 l-4 -8 h-30z M80 46 v8 h24 v-8" fill="#475569" stroke="#0f172a" strokeWidth="1.2" /><rect x="76" y="30" width="32" height="8" fill="#64748b" stroke="#0f172a" strokeWidth="1" />
      <path d="M90 28 l2 -8 l2 8" stroke="#fbbf24" strokeWidth="1.4" /><path d="M96 22 l1 -3 l1 3" stroke="#fde047" strokeWidth="1" />
      {['ᚠ', 'ᚦ', 'ᚱ', 'ᛉ'].map((r, i) => <text key={i} x={124 + (i % 2) * 14} y={16 + Math.floor(i / 2) * 16} fontSize="9" fill="#a78bfa" style={{ filter: 'drop-shadow(0 0 2px #7c3aed)' }}>{r}</text>)}
      <text x="80" y="10" textAnchor="middle" fontSize="6" fontWeight="900" fill="#fbbf24">FORGE</text>
    </>
  ),
  // 97 — الكولوسيوم: أقواس حجرية + رمل + رايات
  97: () => (
    <>
      <defs><linearGradient id="s97w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fb923c" /><stop offset="1" stopColor="#fed7aa" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s97w)" />
      {[0, 1, 2].map((r) => Array.from({ length: 8 - r }).map((_, c) => <path key={`${r}${c}`} d={`M${(r * 10) + c * 20 + 3} ${14 + r * 14 + 12} v-6 q5 -9 10 0 v6z`} fill="#6b3f1d" />))}
      <rect x="0" y="10" width={W} height="3" fill="#b9a07a" /><rect x="0" y="24" width={W} height="2" fill="#b9a07a" /><rect x="0" y="38" width={W} height="2" fill="#b9a07a" />
      {[30, 80, 130].map((x, i) => <g key={x}><path d={`M${x} 0 v10`} stroke="#5a3a1a" strokeWidth="1" /><path d={`M${x} 2 h14 v8 h-14z`} fill={['#b91c1c', '#d4a437', '#1d4ed8'][i]} /></g>)}
    </>
  ),
  // 98 — المريخ: سطح أحمر + قمرين + قبّة + مركبة
  98: () => (
    <>
      <defs><linearGradient id="s98w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7c2d12" /><stop offset="1" stopColor="#fb923c" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s98w)" />
      <circle cx="34" cy="14" r="6" fill="#e5e7eb" opacity=".9" /><circle cx="52" cy="22" r="3" fill="#d1d5db" opacity=".9" />
      {Array.from({ length: 18 }).map((_, i) => <circle key={i} cx={(i * 47) % 156 + 2} cy={(i * 13) % 20 + 2} r=".5" fill="#fff" />)}
      <path d="M0 44 q20 -12 40 -2 t50 -2 t70 2 V60 H0Z" fill="#9a3412" />
      <path d="M96 46 V36 q16 -18 32 0 V46Z" fill="rgba(186,230,253,.4)" stroke="#e5e7eb" strokeWidth="1.4" /><rect x="106" y="38" width="12" height="8" fill="#94a3b8" stroke="#334155" strokeWidth=".8" />
      <rect x="40" y="44" width="22" height="8" rx="2" fill="#cbd5e1" stroke="#334155" strokeWidth="1" /><circle cx="46" cy="53" r="3" fill="#1f2937" stroke="#cbd5e1" /><circle cx="58" cy="53" r="3" fill="#1f2937" stroke="#cbd5e1" /><path d="M54 44 V36 l6 -4" stroke="#cbd5e1" strokeWidth="1.4" fill="none" />
    </>
  ),
  // 99 — غرفة التحكم العالمية: كرة أرضية + شبكة + شاشات
  99: () => (
    <>
      <rect width={W} height={H} fill="#070d18" />
      <circle cx="80" cy="28" r="22" fill="#0b2a4a" stroke="#22d3ee" strokeWidth="1.4" /><path d="M58 28 H102 M80 6 V50 M62 18 Q80 28 98 18 M62 38 Q80 28 98 38" stroke="#22d3ee" strokeWidth=".7" fill="none" opacity=".8" />
      {[[68, 18], [88, 22], [76, 36], [92, 34]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.6" fill="#fbbf24" />)}<path d="M68 18 L88 22 L92 34 L76 36Z" fill="none" stroke="#fbbf24" strokeWidth=".6" />
      {[6, 116].map((x) => <g key={x}>{[0, 1].map((r) => <rect key={r} x={x} y={6 + r * 22} width="38" height="18" rx="1" fill="#06111f" stroke={['#22d3ee', '#f59e0b'][r]} strokeWidth=".9" />)}</g>)}
      <text x="80" y="58" textAnchor="middle" fontSize="5" fontWeight="900" fill="#22d3ee">GLOBAL CONTROL</text>
    </>
  ),
  // 100 — قاعة الأساطير: أعمدة ذهبية + كؤوس + تمثال + كونفيتي
  100: () => (
    <>
      <defs><linearGradient id="s100w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a1a05" /><stop offset="1" stopColor="#7a5a10" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#s100w)" />
      <path d="M80 0 L56 56 H104Z" fill="#fde68a" opacity=".15" />
      {[14, 46, 114, 146].map((x) => <g key={x}><rect x={x - 5} y="4" width="10" height="48" fill="#e8c35a" stroke="#7a5a10" strokeWidth=".8" /><rect x={x - 7} y="2" width="14" height="4" fill="#fde68a" /><rect x={x - 7} y="50" width="14" height="4" fill="#fde68a" /></g>)}
      <rect x="64" y="38" width="32" height="10" fill="#7c1d3b" stroke="#fde68a" strokeWidth="1" /><circle cx="80" cy="22" r="6" fill="#d4a437" stroke="#7a5a10" strokeWidth="1" /><path d="M74 28 h12 l2 10 h-16z" fill="#d4a437" stroke="#7a5a10" strokeWidth="1" /><path d="M70 14 l3 -4 l3 3 l4 -5 l4 5 l3 -3 l3 4z" fill="#fbbf24" />
      {[[26, 36], [134, 36]].map(([x, y], i) => <g key={i}><path d={`M${(x as number) - 5} ${y} h10 q0 8 -5 8 q-5 0 -5 -8z`} fill="#fbbf24" stroke="#7a5a10" strokeWidth=".8" /><path d={`M${x} ${(y as number) + 8} v5 M${(x as number) - 4} ${(y as number) + 13} h8`} stroke="#fbbf24" strokeWidth="1.4" /></g>)}
      {Array.from({ length: 30 }).map((_, i) => <rect key={i} x={(i * 37) % 156 + 2} y={(i * 23) % 52 + 1} width="1.8" height="1.8" fill={['#fbbf24', '#f472b6', '#60a5fa', '#34d399'][i % 4]} transform={`rotate(${i * 30} ${(i * 37) % 156 + 2} ${(i * 23) % 52 + 1})`} />)}
      <text x="80" y="9" textAnchor="middle" fontSize="5.4" fontWeight="900" fill="#fde68a">HALL OF LEGENDS</text>
    </>
  ),
};

/** الأرضية لكل مرحلة (CSS background) */
const FLOORS: Record<number, string> = {
  1: 'repeating-linear-gradient(90deg, rgba(0,0,0,.14) 0 2px, transparent 2px 64px), linear-gradient(180deg,#d9a066,#a8703c)',
  2: 'repeating-linear-gradient(90deg, rgba(0,0,0,.2) 0 2px, transparent 2px 56px), linear-gradient(180deg,#9a6234,#6e4220)',
  3: 'conic-gradient(#f1f5f9 25%, #0f6e73 0 50%, #f1f5f9 0 75%, #0f6e73 0) 0 0 / 72px 72px',
  4: 'linear-gradient(115deg, transparent 40%, rgba(255,255,255,.14) 50%, transparent 60%), linear-gradient(180deg,#7a838f,#4b535e)',
  5: 'linear-gradient(90deg, transparent 18%, #d4a437 18% 19%, #8b1424 19% 81%, #d4a437 81% 82%, transparent 82%), linear-gradient(180deg,#2d2b6e,#1a1f4a)',
  6: 'repeating-linear-gradient(90deg, rgba(0,0,0,.08) 0 2px, transparent 2px 80px), linear-gradient(180deg,#e9d9bf,#cbb591)',
  7: 'repeating-linear-gradient(45deg, rgba(255,255,255,.05) 0 14px, transparent 14px 28px), linear-gradient(180deg,#3a1a5a,#1f0d36)',
  8: 'linear-gradient(180deg, rgba(165,180,252,.2), transparent 40%), linear-gradient(180deg,#3a2a52,#1a1430)',
  9: 'conic-gradient(#fff 25%, #e11d48 0 50%, #fff 0 75%, #e11d48 0) 0 0 / 64px 64px',
  10: 'radial-gradient(ellipse at 50% 0%, rgba(251,191,36,.35), transparent 65%), linear-gradient(180deg,#201a12,#0a0806)',
  11: 'repeating-linear-gradient(90deg, rgba(212,164,55,.25) 0 2px, transparent 2px 60px), linear-gradient(180deg,#6b4a2f,#3f2b1b)',
  12: 'repeating-linear-gradient(45deg, #facc15 0 14px, #111 14px 28px) 0 0 / 100% 6% no-repeat, linear-gradient(180deg,#8a929e,#59616c)',
  13: 'conic-gradient(#fde68a 25%, #f9a8d4 0 50%, #fde68a 0 75%, #f9a8d4 0) 0 0 / 64px 64px',
  14: 'repeating-linear-gradient(90deg, rgba(0,0,0,.1) 0 2px, transparent 2px 70px), linear-gradient(180deg,#9aa3ae,#68707b)',
  15: 'repeating-linear-gradient(90deg, rgba(120,80,30,.15) 0 2px, transparent 2px 60px), linear-gradient(180deg,#f0d6a0,#d3ae6e)',
  16: 'repeating-linear-gradient(90deg, rgba(255,255,255,.06) 0 2px, transparent 2px 72px), linear-gradient(180deg,#2d3b33,#16201b)',
  17: 'conic-gradient(#f5ead2 25%, #cbb78a 0 50%, #f5ead2 0 75%, #cbb78a 0) 0 0 / 56px 56px',
  18: 'radial-gradient(ellipse at 50% 100%, rgba(255,255,255,.35), transparent 60%), linear-gradient(180deg,#b9834f,#8a5a30)',
  19: 'repeating-linear-gradient(45deg, #facc15 0 14px, #111 14px 28px) 0 0 / 100% 6% no-repeat, repeating-linear-gradient(90deg, rgba(255,255,255,.07) 0 2px, transparent 2px 90px), linear-gradient(180deg,#59616c,#383e47)',
  20: 'radial-gradient(circle at 20% 30%, rgba(251,191,36,.4) 0 2px, transparent 3px) 0 0 / 40px 40px, linear-gradient(180deg,#1b1840,#07061a)',
  41: 'repeating-linear-gradient(90deg, rgba(56,189,248,.18) 0 1px, transparent 1px 48px), linear-gradient(180deg,#1b2552,#0b1233)',
  42: 'repeating-linear-gradient(90deg, rgba(0,0,0,.18) 0 2px, transparent 2px 40px), linear-gradient(180deg,#b9824f,#7c5127)',
  43: 'conic-gradient(#f8fafc 25%, #cbd5e1 0 50%, #f8fafc 0 75%, #cbd5e1 0) 0 0 / 70px 70px',
  44: 'repeating-linear-gradient(90deg, rgba(0,0,0,.1) 0 2px, transparent 2px 60px), linear-gradient(180deg,#b79a6a,#8a6f43)',
  45: 'repeating-linear-gradient(0deg, rgba(120,80,30,.15) 0 2px, transparent 2px 18px), linear-gradient(180deg,#e8c27a,#c99a4b)',
  46: 'repeating-linear-gradient(45deg, #facc15 0 14px, #111 14px 28px) 0 0 / 100% 6% no-repeat, linear-gradient(180deg,#7a8696,#46515f)',
  47: 'conic-gradient(#e5e7eb 25%, #94a3b8 0 50%, #e5e7eb 0 75%, #94a3b8 0) 0 0 / 80px 80px',
  48: 'repeating-linear-gradient(90deg, rgba(255,255,255,.07) 0 2px, transparent 2px 80px), linear-gradient(180deg,#7b8794,#4b5563)',
  49: 'repeating-linear-gradient(90deg, rgba(0,0,0,.12) 0 3px, transparent 3px 36px), linear-gradient(180deg,#8a6a3a,#5c4424)',
  50: 'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,.18), transparent 60%), linear-gradient(180deg,#26242e,#0f0e14)',
  51: 'radial-gradient(ellipse at 50% 0%, rgba(244,114,182,.35), transparent 65%), linear-gradient(180deg,#3b1a5a,#1a0b2e)',
  52: 'linear-gradient(90deg, transparent 36%, rgba(255,255,255,.14) 36% 64%, transparent 64%), linear-gradient(180deg,#17151f,#08070c)',
  53: 'repeating-linear-gradient(90deg, rgba(0,0,0,.15) 0 2px, transparent 2px 70px), linear-gradient(180deg,#8b8f96,#565b63)',
  54: 'conic-gradient(#fff 25%, #dbe4f0 0 50%, #fff 0 75%, #dbe4f0 0) 0 0 / 60px 60px',
  55: 'repeating-linear-gradient(0deg, rgba(120,60,20,.15) 0 2px, transparent 2px 22px), linear-gradient(180deg,#d9a35a,#a8702f)',
  56: 'repeating-linear-gradient(90deg, rgba(45,212,191,.18) 0 1px, transparent 1px 60px), linear-gradient(180deg,#134e4a,#06201f)',
  57: 'repeating-linear-gradient(90deg, rgba(34,211,238,.25) 0 1px, transparent 1px 50px), linear-gradient(180deg,#3b0f5c,#12062a)',
  58: 'repeating-linear-gradient(90deg, rgba(0,0,0,.12) 0 2px, transparent 2px 64px), linear-gradient(180deg,#8a6a45,#5a4128)',
  59: 'radial-gradient(ellipse at 50% 0%, rgba(212,164,55,.35), transparent 65%), linear-gradient(180deg,#2a2218,#0d0a06)',
  60: 'linear-gradient(90deg, transparent 30%, #b91c1c 30% 70%, transparent 70%), linear-gradient(180deg,#4a1426,#1c0610)',
  61: 'repeating-linear-gradient(90deg, rgba(148,163,184,.2) 0 1px, transparent 1px 44px), linear-gradient(180deg,#334155,#0f172a)',
  62: 'radial-gradient(ellipse at 50% 0%, rgba(125,211,252,.3), transparent 60%), linear-gradient(180deg,#e0c78a,#9a7a3c)',
  63: 'repeating-linear-gradient(90deg, rgba(0,0,0,.12) 0 3px, transparent 3px 50px), linear-gradient(180deg,#5b4220,#33250f)',
  64: 'conic-gradient(#fff 25%, #e2e8f0 0 50%, #fff 0 75%, #e2e8f0 0) 0 0 / 50px 50px',
  65: 'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,.6), transparent 70%), linear-gradient(180deg,#e8f4fb,#b6d6ec)',
  66: 'repeating-linear-gradient(90deg, rgba(0,0,0,.2) 0 2px, transparent 2px 46px), linear-gradient(180deg,#6b6f78,#3d4048)',
  67: 'repeating-linear-gradient(90deg, #fbbf24 0 40px, #b45309 40px 80px)',
  68: 'repeating-linear-gradient(90deg, rgba(0,0,0,.08) 0 2px, transparent 2px 60px), linear-gradient(180deg,#a89a7e,#7b6e55)',
  69: 'repeating-linear-gradient(90deg, rgba(0,0,0,.14) 0 2px, transparent 2px 56px), linear-gradient(180deg,#d9b27c,#9a7340)',
  70: 'repeating-linear-gradient(90deg, rgba(60,30,10,.2) 0 2px, transparent 2px 38px), linear-gradient(180deg,#a8682e,#6b3d16)',
  71: 'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,.4), transparent 60%), linear-gradient(180deg,#f3dc9c,#d6b46b)',
  72: 'repeating-linear-gradient(45deg, #facc15 0 14px, #111 14px 28px) 0 0 / 100% 6% no-repeat, linear-gradient(180deg,#566174,#323a48)',
  73: 'repeating-linear-gradient(90deg, rgba(236,72,153,.2) 0 1px, transparent 1px 46px), linear-gradient(180deg,#241a4a,#0b0720)',
  74: 'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,.7), transparent 70%), linear-gradient(180deg,#e6eef7,#b9c9dc)',
  75: 'repeating-linear-gradient(90deg, rgba(251,191,36,.15) 0 1px, transparent 1px 54px), linear-gradient(180deg,#3b4452,#1a202a)',
  76: 'conic-gradient(#fde68a 25%, #fbcfe8 0 50%, #fde68a 0 75%, #fbcfe8 0) 0 0 / 60px 60px',
  77: 'repeating-linear-gradient(90deg, rgba(0,0,0,.1) 0 2px, transparent 2px 60px), linear-gradient(180deg,#9aa3ae,#6b7280)',
  78: 'repeating-linear-gradient(90deg, rgba(0,0,0,.18) 0 2px, transparent 2px 48px), linear-gradient(180deg,#7d828c,#4a4e57)',
  79: 'repeating-linear-gradient(90deg, rgba(34,211,238,.16) 0 1px, transparent 1px 56px), linear-gradient(180deg,#1c222d,#080a0f)',
  80: 'radial-gradient(ellipse at 50% 0%, rgba(167,139,250,.4), transparent 65%), linear-gradient(180deg,#2a2060,#0a0820)',
  81: 'radial-gradient(ellipse at 50% 0%, rgba(249,115,22,.25), transparent 60%), linear-gradient(180deg,#6b4a2a,#3b2814)',
  82: 'repeating-linear-gradient(90deg, rgba(0,0,0,.15) 0 2px, transparent 2px 44px), linear-gradient(180deg,#a8682e,#6b3d16)',
  83: 'repeating-linear-gradient(90deg, rgba(0,0,0,.25) 0 2px, transparent 2px 34px), linear-gradient(180deg,#8a5a2b,#4a2c14)',
  84: 'conic-gradient(#fff 25%, #e9e5da 0 50%, #fff 0 75%, #e9e5da 0) 0 0 / 56px 56px',
  85: 'repeating-linear-gradient(90deg, rgba(0,0,0,.12) 0 2px, transparent 2px 36px), linear-gradient(180deg,#c9a97a,#8a6a3e)',
  86: 'repeating-linear-gradient(0deg, rgba(40,20,0,.18) 0 2px, transparent 2px 20px), linear-gradient(180deg,#8a6a3a,#4a3418)',
  87: 'repeating-linear-gradient(90deg, rgba(56,189,248,.14) 0 1px, transparent 1px 48px), linear-gradient(180deg,#334155,#0f172a)',
  88: 'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,.7), transparent 70%), linear-gradient(180deg,#d7ecfa,#9ccbe8)',
  89: 'repeating-linear-gradient(90deg, rgba(0,0,0,.2) 0 2px, transparent 2px 50px), linear-gradient(180deg,#5a1226,#240710)',
  90: 'radial-gradient(ellipse at 50% 0%, rgba(251,191,36,.3), transparent 65%), linear-gradient(180deg,#3b2e1a,#120e08)',
  91: 'radial-gradient(ellipse at 50% 0%, rgba(129,140,248,.3), transparent 65%), linear-gradient(180deg,#1b1b4a,#07071c)',
  92: 'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,.7), transparent 70%), linear-gradient(180deg,#e0f2fe,#bfdbfe)',
  93: 'repeating-linear-gradient(90deg, rgba(34,211,238,.18) 0 1px, transparent 1px 52px), linear-gradient(180deg,#16283c,#08121e)',
  94: 'repeating-linear-gradient(90deg, rgba(0,0,0,.1) 0 2px, transparent 2px 44px), linear-gradient(180deg,#e6d3b0,#b99d6a)',
  95: 'conic-gradient(#fbcfe8 25%, #fde68a 0 50%, #a7f3d0 0 75%, #bae6fd 0) 0 0 / 70px 70px',
  96: 'radial-gradient(ellipse at 50% 0%, rgba(167,139,250,.3), transparent 65%), linear-gradient(180deg,#2a1c3a,#0e0814)',
  97: 'repeating-linear-gradient(90deg, rgba(120,70,20,.2) 0 2px, transparent 2px 40px), linear-gradient(180deg,#e0b878,#b88a44)',
  98: 'repeating-linear-gradient(0deg, rgba(60,20,0,.2) 0 2px, transparent 2px 22px), linear-gradient(180deg,#c2410c,#7c2d12)',
  99: 'repeating-linear-gradient(90deg, rgba(34,211,238,.18) 0 1px, transparent 1px 56px), linear-gradient(180deg,#0f1c2e,#04080f)',
  100: 'radial-gradient(ellipse at 50% 0%, rgba(253,230,138,.5), transparent 65%), linear-gradient(90deg, transparent 32%, #7c1d3b 32% 68%, transparent 68%), linear-gradient(180deg,#8a6a1a,#2a1a05)',
};

export function ShopBackdrop({ level, hue }: { level: number; hue?: number }) {
  const id = Math.min(100, Math.max(1, level));
  const filter = hue ? `hue-rotate(${hue}deg)` : undefined;
  return (
    <>
      <svg
        className="pointer-events-none absolute inset-x-0 top-0 h-[58%] w-full"
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid slice"
        style={{ filter }}
        aria-hidden="true"
      >
        {SCENES[id]()}
      </svg>
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 top-[58%]"
        style={{ background: FLOORS[id], filter }}
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute inset-x-0 top-[50%] h-[8%]" style={{ background: 'linear-gradient(180deg, transparent, rgba(0,0,0,.18))' }} aria-hidden="true" />
    </>
  );
}
