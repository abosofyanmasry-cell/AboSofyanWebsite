'use client';

// ============================================================
// قطع صغيرة تُستخدم داخل لعبة «مدير المبيعات»:
// أيقونات الملابس + شكل الزبون الكرتوني + بيانات الأصناف والاعتراضات
// ============================================================

import React from 'react';

export type ItemId =
  | 'tshirt'
  | 'hoodie'
  | 'jacket'
  | 'pants'
  | 'cap'
  | 'shoes'
  | 'bag'
  // منتجات جديدة (بتتفتح تدريجيًا في المراحل — شوف productsPlus.ts)
  | 'shirt'
  | 'sunglasses'
  | 'dress'
  | 'belt'
  | 'watch'
  | 'socks';

export interface ItemDef {
  id: ItemId;
  name: string;
  price: number;
  color: string;
  /** النقاط الأساسية لبيع القطعة */
  points: number;
}

export const ITEMS: ItemDef[] = [
  { id: 'tshirt', name: 'تيشيرت', price: 250, color: '#f97316', points: 25 },
  { id: 'hoodie', name: 'هودي', price: 600, color: '#6366f1', points: 60 },
  { id: 'jacket', name: 'جاكيت', price: 900, color: '#475569', points: 90 },
  { id: 'pants', name: 'بنطلون', price: 450, color: '#1d4ed8', points: 45 },
  { id: 'cap', name: 'كاب', price: 150, color: '#10b981', points: 15 },
  { id: 'shoes', name: 'حذاء', price: 700, color: '#e11d48', points: 70 },
  { id: 'bag', name: 'شنطة', price: 350, color: '#a16207', points: 35 },
  { id: 'shirt', name: 'قميص', price: 400, color: '#0ea5e9', points: 40 },
  { id: 'sunglasses', name: 'نظارة', price: 300, color: '#7c3aed', points: 30 },
  { id: 'dress', name: 'فستان', price: 800, color: '#ec4899', points: 80 },
  { id: 'belt', name: 'حزام', price: 250, color: '#92400e', points: 25 },
  { id: 'watch', name: 'ساعة', price: 1200, color: '#334155', points: 120 },
  { id: 'socks', name: 'شراب', price: 80, color: '#14b8a6', points: 10 },
];

export const ITEM_BY_ID = Object.fromEntries(ITEMS.map((i) => [i.id, i])) as Record<ItemId, ItemDef>;

const OUT = '#150e08';

export function ItemIcon({
  id,
  size = 36,
  className,
  color,
}: {
  id: ItemId;
  size?: number;
  className?: string;
  /** لون مخصّص (يُستخدم في مراحل التخصيص بالمصنع) — الافتراضي لون الصنف */
  color?: string;
}) {
  const c = color ?? ITEM_BY_ID[id].color;
  const common = { stroke: OUT, strokeWidth: 2.5, strokeLinejoin: 'round' as const };
  return (
    <svg viewBox="0 -4 64 68" width={size} height={size} className={className} aria-hidden="true">
      {id === 'tshirt' && (
        <path d="M22 8 L6 18 L12 30 L21 25 L21 56 L43 56 L43 25 L52 30 L58 18 L42 8 Q32 16 22 8Z" fill={c} {...common} />
      )}
      {id === 'hoodie' && (
        <g {...common}>
          <path d="M20 14 L4 42 L13 47 L21 32 L21 57 L43 57 L43 32 L51 47 L60 42 L44 14 Q32 22 20 14Z" fill={c} />
          <path d="M21 14 Q32 -4 43 14 Q32 25 21 14Z" fill="#818cf8" />
          <path d="M25 42 H39 L41 53 H23Z" fill="#4338ca" />
          <path d="M29 24 V32 M35 24 V32" stroke="#fff" strokeWidth="2" fill="none" />
        </g>
      )}
      {id === 'jacket' && (
        <g {...common}>
          <path d="M20 14 L4 42 L13 47 L21 32 L21 57 L43 57 L43 32 L51 47 L60 42 L44 14 Q32 20 20 14Z" fill={c} />
          <path d="M24 11 L32 28 L40 11 L46 15 L32 34 L18 15Z" fill="#94a3b8" />
          <path d="M32 34 V57" stroke={OUT} strokeWidth="2.5" fill="none" />
          <circle cx="27" cy="46" r="2" fill="#fbbf24" stroke="none" />
        </g>
      )}
      {id === 'pants' && (
        <g {...common}>
          <path d="M18 6 H46 L50 58 H35 L32 24 L29 58 H14Z" fill={c} />
          <path d="M18 6 H46 V13 H18Z" fill="#1e3a8a" />
          <circle cx="32" cy="9.5" r="2" fill="#fbbf24" stroke="none" />
        </g>
      )}
      {id === 'cap' && (
        <g {...common}>
          <path d="M10 44 Q10 14 34 14 Q56 14 56 44Z" fill={c} />
          <path d="M44 41 Q64 38 62 49 Q50 51 41 47Z" fill="#047857" />
          <circle cx="33" cy="12" r="3" fill="#047857" />
        </g>
      )}
      {id === 'shoes' && (
        <g {...common}>
          <path d="M6 38 Q6 24 18 24 L28 24 Q30 34 42 36 Q60 38 60 48 V52 H6Z" fill={c} />
          <path d="M6 48 H60 V54 Q60 56 58 56 H8 Q6 56 6 54Z" fill="#f8fafc" />
          <path d="M20 24 V34 M26 25 V36" stroke="#fff" strokeWidth="2" fill="none" />
          <path d="M10 40 H22" stroke="#fda4af" strokeWidth="2" fill="none" />
        </g>
      )}
      {id === 'bag' && (
        <g {...common}>
          <path d="M20 22 Q20 6 32 6 Q44 6 44 22" fill="none" strokeWidth="3.5" />
          <path d="M10 22 H54 L58 56 H6Z" fill={c} />
          <path d="M10 22 H54 L55 30 H9Z" fill="#ca8a04" />
          <rect x="27" y="28" width="10" height="8" rx="2" fill="#fde68a" />
        </g>
      )}
      {id === 'shirt' && (
        <g {...common}>
          <path d="M22 8 L6 20 L12 31 L21 26 L21 57 L43 57 L43 26 L52 31 L58 20 L42 8 Q32 14 22 8Z" fill={c} />
          <path d="M22 8 L32 24 L42 8 Q32 14 22 8Z" fill="#f8fafc" />
          <circle cx="32" cy="32" r="1.7" fill="#f8fafc" stroke="none" />
          <circle cx="32" cy="41" r="1.7" fill="#f8fafc" stroke="none" />
          <circle cx="32" cy="50" r="1.7" fill="#f8fafc" stroke="none" />
        </g>
      )}
      {id === 'sunglasses' && (
        <g {...common}>
          <path d="M8 30 L3 22 M56 30 L61 22" fill="none" strokeWidth="3" />
          <ellipse cx="20" cy="34" rx="14" ry="11" fill={c} />
          <ellipse cx="44" cy="34" rx="14" ry="11" fill={c} />
          <ellipse cx="20" cy="34" rx="10.5" ry="7.5" fill="#1f2937" />
          <ellipse cx="44" cy="34" rx="10.5" ry="7.5" fill="#1f2937" />
          <path d="M33 31 Q32 28 31 31" fill="none" strokeWidth="2.5" />
          <path d="M14 31 L19 29 M38 31 L43 29" stroke="#fff" strokeWidth="2" fill="none" opacity=".75" />
        </g>
      )}
      {id === 'dress' && (
        <g {...common}>
          <path d="M24 6 H30 L32 12 L34 6 H40 L42 24 L58 58 H6 L22 24Z" fill={c} />
          <path d="M22 24 H42 L43 30 H21Z" fill="#fde68a" />
          <path d="M20 52 Q32 57 44 52" fill="none" stroke="#fff" strokeWidth="2" opacity=".6" />
        </g>
      )}
      {id === 'belt' && (
        <g {...common}>
          <path d="M4 26 H60 V40 H4Z" fill={c} />
          <rect x="22" y="21" width="20" height="24" rx="3" fill="#fbbf24" />
          <rect x="27" y="27" width="10" height="12" rx="1.5" fill={c} />
          <path d="M32 33 H48" fill="none" strokeWidth="2" />
          <circle cx="50" cy="33" r="1.5" fill={OUT} stroke="none" />
          <circle cx="55" cy="33" r="1.5" fill={OUT} stroke="none" />
        </g>
      )}
      {id === 'watch' && (
        <g {...common}>
          <path d="M24 2 H40 L42 19 H22Z" fill={c} />
          <path d="M22 45 H42 L40 62 H24Z" fill={c} />
          <rect x="47" y="29" width="5" height="7" rx="1.2" fill="#fbbf24" />
          <circle cx="32" cy="32" r="17" fill="#fbbf24" />
          <circle cx="32" cy="32" r="12.5" fill="#fff" strokeWidth="2" />
          <path d="M32 32 V24 M32 32 L38 35" fill="none" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      {id === 'socks' && (
        <g {...common}>
          <path d="M22 6 H42 V36 Q42 40 48 42 Q60 46 58 56 Q56 60 48 60 H30 Q22 60 22 52Z" fill={c} />
          <path d="M22 6 H42 V15 H22Z" fill="#f8fafc" />
          <path d="M22 22 H42" fill="none" strokeWidth="2" stroke="#f8fafc" />
          <path d="M50 44 Q60 47 58 56 Q56 60 50 60Z" fill="#fbbf24" />
        </g>
      )}
    </svg>
  );
}

// ─── شكل الزبون ─────────────────────────────────────────────
export interface Look {
  skin: string;
  hair: string;
  shirt: string;
  style: 'short' | 'curly' | 'hijab';
  scarf: string;
  /** نظارة */
  glasses?: boolean;
  /** لحية صغيرة (للذكور) */
  beard?: boolean;
  /** زبون VIP: تاج ولمسة ذهبية */
  vip?: boolean;
}

export type CustomerState = 'waiting' | 'happy' | 'angry';

export const SKINS = ['#f1c9a5', '#d9a273', '#b9794a', '#8d5a3b'];
export const HAIRS = ['#2a2018', '#4a3426', '#1a1a1a', '#6b4a2f'];
export const SHIRTS = ['#f97316', '#4f46e5', '#10b981', '#ef4444', '#0ea5e9', '#a855f7', '#eab308'];
export const SCARVES = ['#7c3aed', '#0f766e', '#be185d', '#334155', '#b45309'];

export function CustomerFace({ look, state, urgent }: { look: Look; state: CustomerState; urgent: boolean }) {
  const { skin, hair, shirt, style, scarf, glasses, beard, vip } = look;
  const angry = state === 'angry' || (state === 'waiting' && urgent);
  const happy = state === 'happy';
  const bodyFill = vip ? '#1f2937' : shirt;
  return (
    <svg viewBox="0 -12 100 142" className="h-auto w-full" aria-hidden="true">
      {vip && <ellipse cx="50" cy="60" rx="46" ry="62" fill="#fbbf24" opacity=".16" />}
      <g stroke={OUT} strokeWidth="3" strokeLinejoin="round">
        {style === 'hijab' && <ellipse cx="50" cy="50" rx="33" ry="35" fill={scarf} />}
        <path d="M22 128 V94 Q22 76 50 76 Q78 76 78 94 V128Z" fill={bodyFill} />
        {vip && <path d="M42 80 L50 100 L58 80Z" fill="#fff" strokeWidth="2" />}
        {vip && <path d="M47 84 L50 98 L53 84Z" fill="#fbbf24" strokeWidth="1.5" />}
        <rect x="43" y="66" width="14" height="14" fill={skin} />
        <circle cx="50" cy="48" r="25" fill={skin} />
        {style === 'short' && <path d="M25 46 Q24 19 50 19 Q76 19 75 46 Q64 31 50 31 Q36 31 25 46Z" fill={hair} />}
        {style === 'curly' && (
          <g fill={hair}>
            {[32, 42, 52, 62, 72].map((x, i) => (
              <circle key={x} cx={x} cy={i % 2 ? 24 : 27} r="10" />
            ))}
          </g>
        )}
        {style === 'hijab' && (
          <g fill={scarf}>
            <path d="M21 54 Q16 14 50 14 Q84 14 79 54 Q75 33 50 33 Q25 33 21 54Z" />
            <path d="M28 72 Q50 88 72 72 L78 96 Q50 104 22 96Z" />
          </g>
        )}
        {beard && style !== 'hijab' && (
          <path d="M27 54 Q28 78 50 80 Q72 78 73 54 Q66 66 50 66 Q34 66 27 54Z" fill={hair} />
        )}
      </g>
      {/* العينين */}
      {happy ? (
        <g stroke={OUT} strokeWidth="3" strokeLinecap="round" fill="none">
          <path d="M34 51 Q40 44 46 51" />
          <path d="M54 51 Q60 44 66 51" />
        </g>
      ) : (
        <g fill={OUT}>
          <circle cx="40" cy="50" r="3.4" />
          <circle cx="60" cy="50" r="3.4" />
        </g>
      )}
      {glasses && (
        <g fill="rgba(186,230,253,.25)" stroke={OUT} strokeWidth="2.4">
          <circle cx="40" cy="50" r="8.5" />
          <circle cx="60" cy="50" r="8.5" />
          <path d="M48.5 50 H51.5" fill="none" />
        </g>
      )}
      {angry && (
        <g stroke={OUT} strokeWidth="3" strokeLinecap="round">
          <path d="M33 42 L46 46" />
          <path d="M67 42 L54 46" />
        </g>
      )}
      {/* الفم */}
      {happy ? (
        <path d="M39 60 Q50 74 61 60Z" fill="#7a2e2e" stroke={OUT} strokeWidth="2.5" strokeLinejoin="round" />
      ) : angry ? (
        <path d="M42 67 Q50 59 58 67" fill="none" stroke={beard ? '#e5e7eb' : OUT} strokeWidth="3" strokeLinecap="round" />
      ) : (
        <path d="M43 63 H57" stroke={beard ? '#e5e7eb' : OUT} strokeWidth="3" strokeLinecap="round" />
      )}
      {happy && (
        <g fill="#e07a5f" opacity=".5">
          <ellipse cx="33" cy="58" rx="5" ry="3" />
          <ellipse cx="67" cy="58" rx="5" ry="3" />
        </g>
      )}
      {/* تاج الـ VIP */}
      {vip && (
        <g stroke={OUT} strokeWidth="2.2" strokeLinejoin="round">
          <path d="M33 14 L36 -4 L43 7 L50 -8 L57 7 L64 -4 L67 14Z" fill="#fbbf24" />
          <circle cx="36" cy="-4" r="2.4" fill="#fde68a" stroke="none" />
          <circle cx="50" cy="-8" r="2.6" fill="#fde68a" stroke="none" />
          <circle cx="64" cy="-4" r="2.4" fill="#fde68a" stroke="none" />
        </g>
      )}
    </svg>
  );
}

// ─── اعتراضات الزباين (تعليم مهارات البيع) ───────────────────
export interface ObjectionDef {
  tag: string;
  text: string;
  options: { t: string; ok: boolean }[];
  why: string;
}

export const OBJECTIONS: ObjectionDef[] = [
  {
    tag: 'غالي!',
    text: 'السعر ده غالي أوي!',
    options: [
      { t: 'ممكن أخصم لك 50% دلوقتي', ok: false },
      { t: 'الخامة قطن 100% وبتعيش سنين من غير ما تتكمّش — الفرق في الجودة', ok: true },
      { t: 'ده سعر ثابت ومفيش كلام', ok: false },
    ],
    why: 'وضّح القيمة بدل ما تنزّل السعر من أول اعتراض.',
  },
  {
    tag: 'هفكر',
    text: 'هفكر وأرجع تاني…',
    options: [
      { t: 'ماشي، مع السلامة', ok: false },
      { t: 'طبعًا! بس المقاس ده قليل — أحجزه لك لآخر النهارده؟', ok: true },
      { t: 'هتندم لو مشيت!', ok: false },
    ],
    why: 'حجز بسيط يبقي الباب مفتوح من غير ضغط.',
  },
  {
    tag: 'أرخص!',
    text: 'لقيت أرخص في محل تاني',
    options: [
      { t: 'روح اشتري منهم', ok: false },
      { t: 'قارن الخامة والخياطة بنفسك — وعندنا استبدال مجاني خلال 14 يوم', ok: true },
      { t: 'هم بيبيعوا تقليد', ok: false },
    ],
    why: 'الضمان والجودة بيكسبوا قدام السعر الأرخص.',
  },
  {
    tag: 'المقاس؟',
    text: 'مش متأكد من المقاس…',
    options: [
      { t: 'أكيد مقاسك متقلقش', ok: false },
      { t: 'جرّبه دلوقتي، ولو مش مظبوط بنبدّله لك فورًا', ok: true },
      { t: 'مفيش استرجاع بعد البيع', ok: false },
    ],
    why: 'تقليل المخاطرة عن العميل بيسهّل قرار الشراء.',
  },
  {
    tag: 'محتار',
    text: 'محتار بين لونين…',
    options: [
      { t: 'خد الاتنين بسرعة', ok: false },
      { t: 'هتلبسه في أنهي مناسبة؟ وأنا أرشّح لك الأنسب', ok: true },
      { t: 'أي لون عادي، مفيش فرق', ok: false },
    ],
    why: 'الأسئلة بتكشف احتياج العميل وبتوجّه الاختيار.',
  },
  {
    tag: 'خصم؟',
    text: 'لو أخدت قطعتين تخصم لي؟',
    options: [
      { t: 'لأ، السعر زي ما هو', ok: false },
      { t: 'نعمل لك باقة بسعر مميز على القطعتين مع بعض', ok: true },
      { t: 'خد 70% خصم على كله', ok: false },
    ],
    why: 'الباقة بتزوّد الفاتورة وتحافظ على هامش الربح.',
  },
  {
    tag: 'الخامة؟',
    text: 'الخامة دي هتبوّظ من أول غسلة!',
    options: [
      { t: 'مستحيل، ده أحسن قماش في السوق', ok: false },
      { t: 'عملنا عليها اختبار غسيل متكرر، وعليها ضمان على الخياطة والخامة', ok: true },
      { t: 'لو مش عاجبك ماتشتريش', ok: false },
    ],
    why: 'الدليل والضمان أقوى من الكلام العام.',
  },
  {
    tag: 'ضمان؟',
    text: 'لو طلع فيها عيب هعمل إيه؟',
    options: [
      { t: 'ده نادر ما بيحصلش', ok: false },
      { t: 'بتستبدلها خلال 14 يوم بالفاتورة — وده مكتوب عليها', ok: true },
      { t: 'ده مسؤوليتك بعد ما تخرج من المحل', ok: false },
    ],
    why: 'سياسة واضحة ومكتوبة بتبني الثقة.',
  },
  {
    tag: 'اللون؟',
    text: 'اللون ده مش عاجبني',
    options: [
      { t: 'هو ده اللون الوحيد المتاح', ok: false },
      { t: 'تحب إيه ألوانك المفضلة؟ نفس الموديل عندنا بألوان تانية', ok: true },
      { t: 'اللون حلو انت اللي مش بتفهم', ok: false },
    ],
    why: 'اسأل عن الذوق واعرض بديل بدل ما تدافع عن اللون.',
  },
  {
    tag: 'العروض',
    text: 'هستنى التخفيضات الجاية',
    options: [
      { t: 'استنى ومتجيش تاني', ok: false },
      { t: 'المقاسات الأكتر طلبًا بتخلص قبل العروض — أحجز لك قطعتك دلوقتي؟', ok: true },
      { t: 'مفيش تخفيضات خالص', ok: false },
    ],
    why: 'ندرة المقاس بتحفّز القرار من غير كذب.',
  },
  {
    tag: 'هسأل',
    text: 'هسأل صاحبي الأول…',
    options: [
      { t: 'صاحبك مش هيفهم زيي', ok: false },
      { t: 'تمام! ابعتله صورة القطعة دلوقتي وأنا هستنى رده', ok: true },
      { t: 'خلاص مفيش وقت', ok: false },
    ],
    why: 'ادعم قرار العميل بدل ما تقاومه — الرأي التاني بيريّحه.',
  },
  {
    tag: 'بتفرّج',
    text: 'أنا بتفرّج بس…',
    options: [
      { t: 'لازم تشتري حاجة وإلا اطلع', ok: false },
      { t: 'خد راحتك! ولو حابب تجرّب حاجة قولّي — وصل النهارده موديل جديد', ok: true },
      { t: 'التفرّج مش هنا', ok: false },
    ],
    why: 'من غير ضغط، مع دعوة خفيفة للتجربة.',
  },
];

// ─── اعتراضات «السنة والسوق» (مواسم + غلاء + مدارس…) — بتظهر في مراحل 11–20 عن طريق objTags ───
export const MARKET_OBJECTIONS: ObjectionDef[] = [
  {
    tag: 'مش وقته',
    text: 'هستنى بعد رمضان وأرجع…',
    options: [
      { t: 'ماشي، ربنا يسهّل', ok: false },
      { t: 'مفهوم! بس مقاسات العيد بتخلص بدري — أحجز لك قطعتك لآخر الأسبوع من غير التزام؟', ok: true },
      { t: 'يعني مش هتشتري خالص؟', ok: false },
    ],
    why: 'حجز بدون التزام بيحترم قرار العميل وبيحافظ على الفرصة.',
  },
  {
    tag: 'تقسيط؟',
    text: 'ممكن أدفع على مرتين؟',
    options: [
      { t: 'لأ، الدفع كاش بس', ok: false },
      { t: 'نحجزها بعربون بسيط وتكمّل الباقي عند الاستلام — أو أرشّح لك قطعة أقل سعرًا بنفس الجودة', ok: true },
      { t: 'روح جيب فلوس وارجع', ok: false },
    ],
    why: 'قدّم حلول مرنة أو بدائل بدل ما ترفض.',
  },
  {
    tag: 'هدية',
    text: 'عايز هدية بس مش عارف أختار…',
    options: [
      { t: 'خد أي حاجة، كله حلو', ok: false },
      { t: 'الهدية لمين وبيحب إيه؟ وميزانيتك كام؟ وأنا أرشّح لك أنسب اختيار', ok: true },
      { t: 'أغلى حاجة عندنا أكيد هتعجبه', ok: false },
    ],
    why: 'اسأل عن الشخص والميزانية — الهدية الناجحة بتبدأ بالأسئلة.',
  },
  {
    tag: 'الصيف',
    text: 'الخامة دي حر في الصيف!',
    options: [
      { t: 'مستحيل، دي أحسن خامة في السوق', ok: false },
      { t: 'دي قطن بيتنفّس — جرّب ملمسها، وعندنا موديل أخف من نفس الخامة لو حابب', ok: true },
      { t: 'الحر حر في أي حاجة', ok: false },
    ],
    why: 'اعرض دليل ملموس (تجربة الخامة) وبديل أخف.',
  },
  {
    tag: 'الدولار',
    text: 'الأسعار زادت عن الشهر اللي فات!',
    options: [
      { t: 'ده مش ذنبي، كلّم الحكومة', ok: false },
      { t: 'فعلًا الخامات غليت في السوق كله، وإحنا خلّينا الزيادة في أقل حد — ولو أخدت باقة بنوفّر لك الفرق', ok: true },
      { t: 'خلاص هنزّل لك السعر القديم', ok: false },
    ],
    why: 'اعترف بالظرف بصراحة ووضّح القيمة وقدّم باقة بدل ما تتنازل عن هامشك.',
  },
  {
    tag: 'المدرسة',
    text: 'ابني بيكبر بسرعة وهيضيق عليه…',
    options: [
      { t: 'اشتري له المقاس الصغير وخلاص', ok: false },
      { t: 'ناخد مقاس أكبر شوية يستحمل، ولو ضاق نبدّله لك خلال 14 يوم', ok: true },
      { t: 'مش مشكلتي لو كبر', ok: false },
    ],
    why: 'سياسة الاستبدال بتشيل المخاطرة وتسهّل القرار.',
  },
  {
    tag: 'الشتا',
    text: 'الجاكيت ده تقيل وهيسخّن!',
    options: [
      { t: 'ده الشتا ولازم تتحمل', ok: false },
      { t: 'له بطانة بتدفّي من غير وزن — جرّبه واحكم بنفسك، وفيه موديل أخف لو حابب', ok: true },
      { t: 'مش هتلاقي أخف منه', ok: false },
    ],
    why: 'التجربة الفعلية بتقنع أكتر من الكلام.',
  },
  {
    tag: 'سنة جديدة',
    text: 'هستنى جرد آخر السنة…',
    options: [
      { t: 'مفيش جرد عندنا أصلًا', ok: false },
      { t: 'المقاسات الكاملة بتخلص قبل الجرد — قطعتك متاحة دلوقتي، أحجزها لك لحد بكرة؟', ok: true },
      { t: 'استنى بس هتندم', ok: false },
    ],
    why: 'ندرة المقاس حقيقية، والحجز بيسيب القرار للعميل.',
  },
  {
    tag: 'أونلاين',
    text: 'شفته أونلاين أرخص!',
    options: [
      { t: 'ده تقليد أكيد', ok: false },
      { t: 'قارن المقاس والخامة بنفسك هنا — وتجرّبه وتستبدله فورًا من غير شحن ولا انتظار', ok: true },
      { t: 'اشتريه أونلاين وخلاص', ok: false },
    ],
    why: 'ميزة المحل الفعلي: التجربة والاستبدال الفوري.',
  },
  {
    tag: 'الشحن',
    text: 'التوصيل هياخد كام يوم؟ أنا مستعجل!',
    options: [
      { t: 'يوصل لما يوصل', ok: false },
      { t: 'عندنا توصيل خلال 48 ساعة، وفيه شحن سريع لو محتاجه بكرة — وهتتابع الطلب لحظة بلحظة', ok: true },
      { t: 'الشحن مش مسؤوليتنا', ok: false },
    ],
    why: 'وضّح المدة والبدائل بدل الوعود الغامضة.',
  },
  {
    tag: 'سعر السياح',
    text: 'ده سعر السياح! نزّل شوية.',
    options: [
      { t: 'السعر ده للكل ومفيش نقاش', ok: false },
      { t: 'السعر واحد للجميع ومكتوب — بس لو أخدت قطعتين أعملك باقة بسعر أحسن', ok: true },
      { t: 'خلاص خد نص السعر', ok: false },
    ],
    why: 'الشفافية + باقة = ثقة من غير ما تخسر هامشك.',
  },
  {
    tag: 'برند',
    text: 'دي مش ماركة معروفة…',
    options: [
      { t: 'ماركتنا أحسن من أي حاجة', ok: false },
      { t: 'ممكن مش مشهورة، بس الخامة والخياطة عليها ضمان — وجرّبها وقارنها بنفسك', ok: true },
      { t: 'روح اشتري الماركات الغالية', ok: false },
    ],
    why: 'الضمان والتجربة أقوى من الشهرة.',
  },
  {
    tag: 'استرجاع',
    text: 'لو ماعجبنيش أرجّعه؟',
    options: [
      { t: 'مفيش استرجاع', ok: false },
      { t: 'طبعًا خلال 14 يوم بالفاتورة وبحالته الأصلية — وده مكتوب في السياسة', ok: true },
      { t: 'نشوف وقتها', ok: false },
    ],
    why: 'سياسة استرجاع واضحة بتشيل خوف الشراء.',
  },
  {
    tag: 'كاش باك',
    text: 'في عروض كاش باك في مكان تاني!',
    options: [
      { t: 'ما فيش عندنا حاجة زي كده', ok: false },
      { t: 'عندنا نقاط ولاء على كل عملية بتتحوّل لخصم — وأنا أسجّلك دلوقتي', ok: true },
      { t: 'روح هناك', ok: false },
    ],
    why: 'قدّم بديل ولاء حقيقي بدل الرفض.',
  },
  {
    tag: 'ولاء',
    text: 'أنا بجيلكم من سنين… مفيش مميزات؟',
    options: [
      { t: 'كلنا زباين عندنا', ok: false },
      { t: 'عميل زيك يستاهل! عندك خصم الزبون الدائم وأولوية في الموديلات الجديدة', ok: true },
      { t: 'الخصم للجداد بس', ok: false },
    ],
    why: 'كافئ الولاء — الزبون القديم أرخص في الاحتفاظ به.',
  },
  {
    tag: 'تقييم',
    text: 'قرأت تقييمات مش حلوة عن المحل…',
    options: [
      { t: 'التقييمات دي كدب', ok: false },
      { t: 'شكرًا إنك قلتلي — إيه اللي ضايقك بالظبط؟ وأنا أحله لك دلوقتي', ok: true },
      { t: 'مش مهم رأي الناس', ok: false },
    ],
    why: 'اسمع الاعتراض وعالجه بدل ما تدافع.',
  },
  {
    tag: 'مقاس عالمي',
    text: 'المقاسات دي مش زي بتوع برّه…',
    options: [
      { t: 'مقاسنا هو الصح', ok: false },
      { t: 'عندنا جدول مقارنة بالمقاسات العالمية — قيس معانا ونطلع لك المقاس بالظبط', ok: true },
      { t: 'خمّن وخلاص', ok: false },
    ],
    why: 'الأدوات (جدول المقاسات) بتقلل المخاطرة.',
  },
  {
    tag: 'الفضاء',
    text: 'الجاذبية هنا ضعيفة… هيفضل ثابت عليّ؟',
    options: [
      { t: 'أكيد، وعلى مسؤوليتك', ok: false },
      { t: 'الخامة مصمّمة تثبت في أي ظرف — جرّبه واتحرك بيه وشوف بنفسك', ok: true },
      { t: 'ما فيش مشاكل في الفضاء', ok: false },
    ],
    why: 'الاعتراض الغريب بيتحل بتجربة عملية مش كلام.',
  },
  {
    tag: 'الغوص',
    text: 'هيتبلل ويبوّظ؟',
    options: [
      { t: 'ما تبللوش', ok: false },
      { t: 'الخامة مقاومة للمية وبتنشف بسرعة — وعليها ضمان على الغسيل', ok: true },
      { t: 'اشتري غيره', ok: false },
    ],
    why: 'اربط الميزة بالضمان.',
  },
  {
    tag: 'الجليد',
    text: 'الجو -20 بره… هيدفّيني؟',
    options: [
      { t: 'أكيد هيدفّيك', ok: false },
      { t: 'بطانة مزدوجة تحبس الدفا — وممكن تلبس طبقتين تحته لو الجو أبرد', ok: true },
      { t: 'ده شتا مش جليد', ok: false },
    ],
    why: 'قدّم نصيحة عملية مش مجرد وعد.',
  },
  {
    tag: 'القرون',
    text: 'مفيش حاجة تليق بالفرسان هنا!',
    options: [
      { t: 'كل اللي عندنا للفرسان', ok: false },
      { t: 'أنا أطلّع لك أقوى قطعة تناسب مقامك — عايزها للمعركة ولا للحفلة؟', ok: true },
      { t: 'ما عندناش دروع', ok: false },
    ],
    why: 'اسأل عن الاستخدام قبل ما تقترح.',
  },
  {
    tag: 'السيرك',
    text: 'عايز حاجة تلفت الأنظار على المسرح!',
    options: [
      { t: 'اشتري أي لون', ok: false },
      { t: 'عندنا ألوان لامعة وقصّات للحركة — جرّب وانت بتتحرك قدام المراية', ok: true },
      { t: 'المسرح مش مجالي', ok: false },
    ],
    why: 'اربط المنتج بحاجة الزبون الفعلية.',
  },
  {
    tag: 'الغرب',
    text: 'الخامة دي تستحمل الغبار والخيل؟',
    options: [
      { t: 'طبعًا بتستحمل كل حاجة', ok: false },
      { t: 'خامة جلد مُعالج ضد الغبار — وبنضمنها سنة كاملة على الاستعمال الشاق', ok: true },
      { t: 'ما أعرفش', ok: false },
    ],
    why: 'الضمان المحدد أقوى من الوعد العام.',
  },
  {
    tag: 'الليل',
    text: 'السوق زحمة جدًا وأنا مش لاقي حاجة…',
    options: [
      { t: 'دوّر براحتك', ok: false },
      { t: 'قولّي بتدوّر على إيه ومقاسك، وأنا أجيبه لك فورًا من غير ما تلف', ok: true },
      { t: 'ده سوق مش مكتبة', ok: false },
    ],
    why: 'سهّل على الزبون الطريق بدل ما تسيبه.',
  },
  {
    tag: 'العملات',
    text: 'أدفع بعملة تانية؟',
    options: [
      { t: 'لأ، الجنيه بس', ok: false },
      { t: 'نقبل البطاقات والتحويل، وأحسبها لك بسعر الصرف المعلن لو حابب', ok: true },
      { t: 'اصرف برّه وارجع', ok: false },
    ],
    why: 'اعرض بدائل دفع واضحة.',
  },
  {
    tag: 'العصور',
    text: 'الموديل ده قديم… مفيش حاجة أحدث؟',
    options: [
      { t: 'ده كلاسيك وخلاص', ok: false },
      { t: 'الكلاسيك بيعيش أطول من الموضة — وعندنا كمان موديلات أحدث لو حابب أوريك الاتنين', ok: true },
      { t: 'اللي عاجبك خده', ok: false },
    ],
    why: 'قدّم الخيارين بدل ما تدافع عن واحد.',
  },
  {
    tag: 'البحر',
    text: 'رايح رحلة بحرية… الخامة هتستحمل الملح والمية؟',
    options: [
      { t: 'أكيد', ok: false },
      { t: 'خامة مقاومة للرطوبة والملح وبتنشف بسرعة — وعليها ضمان على الغسيل المتكرر', ok: true },
      { t: 'ما أعرفش', ok: false },
    ],
    why: 'اربط الاستخدام الفعلي بميزة محددة وضمان.',
  },
  {
    tag: 'الذهب',
    text: 'السعر عالي أوي… ده مش ذهب!',
    options: [
      { t: 'جودة وخلاص', ok: false },
      { t: 'الفرق في الخياطة والخامة هيبان من أول شهر — وبنرجّع لك الفرق لو ما عجبكش خلال 14 يوم', ok: true },
      { t: 'اشتري أرخص', ok: false },
    ],
    why: 'الضمان بيحوّل الغالي لاستثمار.',
  },
  {
    tag: 'الأسطورة',
    text: 'سمعت إن عندكم أحسن حاجة في البلد… ورّيني!',
    options: [
      { t: 'كل حاجة عندنا أحسن حاجة', ok: false },
      { t: 'أنا أسألك: لإيه الاستخدام ومقاسك وميزانيتك — وأطلّع لك أفضل قطعة تستاهل السمعة دي', ok: true },
      { t: 'خد أغلى حاجة', ok: false },
    ],
    why: 'السمعة تتحقق بالتشخيص الدقيق مش بالوعود.',
  },
];

/** كل الاعتراضات (للمراحل اللي بتستخدم objTags) */
export const ALL_OBJECTIONS: ObjectionDef[] = [...OBJECTIONS, ...MARKET_OBJECTIONS];

// ─── مراحل المصنع: استلام الشحنات + تخصيص/تصنيع البضاعة ──────────────────

/** حالة الشحنة اللي واصلة من المصنع */
export type DeliveryKind = 'ok' | 'short' | 'wrong' | 'damaged';

export interface DeliveryOption {
  id: 'accept' | 'note' | 'reject';
  t: string;
  /** حالات الشحنة اللي القرار ده صح فيها */
  correctFor: DeliveryKind[];
}

export const DELIVERY_OPTIONS: DeliveryOption[] = [
  { id: 'accept', t: 'استلم الشحنة كاملة ووقّع', correctFor: ['ok'] },
  { id: 'note', t: 'استلم وسجّل النقص في المحضر', correctFor: ['short'] },
  { id: 'reject', t: 'ارفض الشحنة وارجّعها للمصنع', correctFor: ['wrong', 'damaged'] },
];

export const DELIVERY_WHY: Record<DeliveryKind, string> = {
  ok: 'الشحنة مطابقة لأمر الشراء وسليمة — تستلمها وتوقّع على المحضر.',
  short: 'الكمية ناقصة عن أمر الشراء — استلم السليم وسجّل النقص في المحضر قبل التوقيع.',
  wrong: 'ده صنف غير المطلوب في أمر الشراء — ارفض الشحنة وارجّعها للمصنع.',
  damaged: 'نص الشحنة تقريبًا تالف/متبقّع — ما توقّعش على استلام سليم؛ ارفض الشحنة وارجّعها للمصنع.',
};

export interface FactoryColor {
  id: string;
  name: string;
  hex: string;
}

export const FACTORY_COLORS: FactoryColor[] = [
  { id: 'black', name: 'أسود', hex: '#1f2937' },
  { id: 'navy', name: 'كحلي', hex: '#1e3a8a' },
  { id: 'white', name: 'أبيض', hex: '#f1f5f9' },
  { id: 'red', name: 'أحمر', hex: '#dc2626' },
  { id: 'green', name: 'أخضر', hex: '#16a34a' },
  { id: 'gray', name: 'رمادي', hex: '#94a3b8' },
];

export interface FactoryPrint {
  id: string;
  name: string;
  icon: string;
}

export const FACTORY_PRINTS: FactoryPrint[] = [
  { id: 'logo', name: 'لوجو صغير على الصدر', icon: '⭐' },
  { id: 'full', name: 'طباعة كبيرة على الضهر', icon: '🖼️' },
  { id: 'embroider', name: 'تطريز اسم الشركة', icon: '🧵' },
  { id: 'none', name: 'سادة بدون طباعة', icon: '▫️' },
];

export const FACTORY_SIZES = ['S', 'M', 'L', 'XL'];

export const FACTORY_CLIENTS = [
  'شركة النور للتوزيع',
  'نادي الشباب',
  'مدرسة المستقبل',
  'مطعم السلطان',
  'مصنع الأمل',
  'كافيه ريحة البن',
  'فريق كورة الحارة',
  'شركة الدلتا للسياحة',
];

export type CustomizeStep = 'item' | 'color' | 'print' | 'size' | 'ship' | 'count' | 'inspect' | 'price';

export const STEP_LABEL: Record<CustomizeStep, string> = {
  item: 'الصنف',
  color: 'اللون',
  print: 'الطباعة',
  size: 'المقاس',
  ship: 'طريقة الشحن',
  count: 'نتيجة الجرد',
  inspect: 'القطعة المعيبة',
  price: 'السعر الصحيح',
};

export const STEP_WHY: Record<CustomizeStep, string> = {
  item: 'اتأكد من الصنف المطلوب قبل ما تبدأ القص والخياطة.',
  color: 'اللون بيتحدد من أول دفعة قماش — أي غلطة يعني إعادة تصنيع.',
  print: 'نوع الطباعة بيحدد الماكينة والتكلفة — طابقه مع طلب العميل بالحرف.',
  size: 'المقاس الغلط = مرتجعات؛ راجع طلب العميل وجدول المقاسات.',
  ship: 'طبّق قواعد الشحن بالترتيب: عاجل ثم الكمية.',
  count: 'قارن العدد الفعلي على الرف بالرقم في النظام.',
  inspect: 'دوّر على القطعة اللي لونها أو صنفها مختلف عن باقي الدفعة.',
  price: 'راجع الحساب: النسبة بتتحسب من الرقم الأصلي مش بتتجمع عليه.',
};

export const DESTINATIONS = ['الإسكندرية', 'أسوان', 'الأقصر', 'بورسعيد', 'طنطا', 'الإسماعيلية', 'دبي', 'الرياض'];

export const END_TIPS = [
  'ابدأ بكمية صغيرة وجرّب السوق قبل ما تكبّر الإنتاج.',
  'الزبون اللي بيقول «غالي» غالبًا مش شايف القيمة — وضّحها بدل ما تنزّل السعر.',
  'سرعة الرد بتكسب ثقة الزبون قبل ما تكسب البيعة.',
  'استبدال سهل وخامة محترمة أقوى من أي خصم.',
  'اعرف عميلك: مين بيشتري، بيلبس إيه، وفين.',
  'الباقة (قطعتين مع بعض) بترفع قيمة الفاتورة من غير ما العميل يحس بالضغط.',
  'الزبون اللي بيتفرّج النهارده ممكن يبقى أكتر زبون وفيّ بكرة — ماتضغطش عليه.',
  'اسأل قبل ما تعرض: احتياج العميل أهم من اللي عندك على الرف.',
];

export function rankTitle(score: number): string {
  if (score < 400) return 'بائع تحت التدريب';
  if (score < 1200) return 'بائع شاطر';
  if (score < 2600) return 'مدير مبيعات';
  if (score < 4500) return 'مدير فرع';
  if (score < 7500) return 'مدير إقليمي';
  if (score < 11000) return 'ملك السوق';
  if (score < 18000) return 'أسطورة السوق';
  return 'إمبراطور السوق';
}
