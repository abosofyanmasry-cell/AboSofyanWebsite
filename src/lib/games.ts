// ============================================================
// سجلّ الألعاب — مصدر واحد لأسماء الألعاب ومساراتها.
// لإضافة لعبة جديدة مستقبلًا: أضف عنصرًا هنا ثم أنشئ صفحتها داخل /admin/games.
//
// الوصول:
//   • كل المدراء (الرئيسي والإضافيون) يرونها دائمًا ولهم نفس الصلاحيات.
//   • الطلاب لا يرونها إلا إذا أضافهم أحد المدراء — فرديًا أو بإضافة كل طلاب دورة.
// ============================================================

import type { AbuOutfit } from '@/components/games/AbuSofyanCartoon';

export type GameId = 'sales-manager' | 'mistakes-trap' | 'factory-run';

export interface GameDef {
  id: GameId;
  title: string;
  description: string;
  /** مسار اللعبة للمدراء (لوحة التحكم) */
  href: string;
  /** مسار اللعبة للطلاب المسموح لهم */
  studentHref: string;
  /** زيّ أبو سفيان في هذه اللعبة (بيختلف من لعبة للتانية) */
  outfit: AbuOutfit;
  /** ثيم بطاقة اللعبة في قائمة الألعاب */
  theme: GameTheme;
  /** شارات قصيرة على البطاقة */
  tags: string[];
  /** رابط صورة غلاف خارجية اختيارية (https). لو فاضي أو فشل التحميل بيظهر الغلاف المرسوم. */
  image?: string;
}

export interface GameTheme {
  /** ألوان التدرّج: [داكن، متوسط، فاتح] */
  colors: [string, string, string];
  /** لون التوهّج/الإطار */
  glow: string;
  /** أيقونة كبيرة */
  emoji: string;
  /** لقب أسطوري تحت العنوان */
  epithet: string;
}

export const GAMES: GameDef[] = [
  {
    id: 'sales-manager',
    title: 'مدير المبيعات',
    description:
      'أنت في محل ملابس مع أبو سفيان — 100 مرحلة من أول يوم شغل لحد قاعة الأساطير — محل ومصنع وعوالم خيالية وقدرات خاصة — محل ومواسم وسوق ومصنع (استلام وتخصيص البضاعة). لبّي طلبات الزباين بسرعة، وتصرّف صح مع اعتراضاتهم، وكبّر مبيعاتك.',
    href: '/admin/games/sales-manager',
    studentHref: '/dashboard/games/sales-manager',
    outfit: 'blazer',
    theme: { colors: ['#3b0d0d', '#b8420f', '#ffb347'], glow: '#ff9a3c', emoji: '🏬', epithet: 'ملحمة المحل والمصنع' },
    tags: ['100 مرحلة', 'سرعة وتركيز', 'مصنع ومواسم'],
  },
  {
    id: 'mistakes-trap',
    title: 'فخ أخطاء البدايات',
    description:
      'ابنِ براند ملابس من الفكرة لحد النمو في 5 فصول وأكتر من 35 موقف — اسحب يمين أو شمال، وشوف نتيجة كل قرار بعد شهور. قراراتك الغلط ممكن ترجعلك كأزمات، وأبو سفيان معاك بتلميحات. تفادى أخطاء البدايات قبل ما تدفع تمنها.',
    href: '/admin/games/mistakes-trap',
    studentHref: '/dashboard/games/mistakes-trap',
    outfit: 'wizard',
    theme: { colors: ['#120a3a', '#4b2a9e', '#b784ff'], glow: '#b784ff', emoji: '🪤', epithet: 'رحلة الحكيم بين الفخاخ' },
    tags: ['5 فصول', 'قرارات بالسحب', 'قرآن وهدوء'],
  },
  {
    id: 'factory-run',
    title: 'سباق المصنع',
    description:
      'لعبة منصّات 2D على طريقة ماريو: اجري بأبو سفيان في المصنع، اجمع الأقمشة والعينات، اقفز فوق فخاخ البدايات زي «طلبية 500 قطعة» و«مصنع بلا عقد»، وفي آخر كل مرحلة بوابة قرار قصيرة.',
    href: '/admin/games/factory-run',
    studentHref: '/dashboard/games/factory-run',
    outfit: 'worker',
    theme: { colors: ['#04222a', '#0b6b73', '#5ee0c8'], glow: '#5ee0c8', emoji: '🏭', epithet: 'سباق الأقمشة والفخاخ' },
    tags: ['5 مراحل', 'جري وقفز 2D', 'قرآن وهدوء'],
  },
];

/** زيّ أبو سفيان لكل لعبة */
export const GAME_OUTFITS = Object.fromEntries(GAMES.map((g) => [g.id, g.outfit])) as Record<GameId, AbuOutfit>;

export const GAME_IDS = GAMES.map((g) => g.id) as GameId[];

export function isGameId(value: string): value is GameId {
  return (GAME_IDS as string[]).includes(value);
}
