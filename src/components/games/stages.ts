// ============================================================
// مراحل لعبة «مدير المبيعات» — 8 ورديات، كل واحدة بهدف وميكانيكا جديدة وألوان مختلفة.
// الهدف: حقق عدد المبيعات قبل ما الوقت يخلص أو الأرواح تخلص.
// ============================================================

import type { ItemId } from './gameParts';

export interface StageTheme {
  /** لون أعلى الحيطة */
  top: string;
  /** لون الحيطة عند الأرضية */
  mid: string;
  /** لون لافتة المحل */
  sign: string;
}

export interface StageDef {
  id: number;
  name: string;
  tagline: string;
  /** الميكانيكا الجديدة في المرحلة */
  hint: string;
  seconds: number;
  /** عدد المبيعات المطلوبة */
  goal: number;
  /** أقصى عدد زباين في نفس اللحظة */
  maxActive: number;
  items: ItemId[];
  /** احتمالات (0..1) */
  objection: number;
  two: number;
  three: number;
  vip: number;
  rush: number;
  boss?: boolean;
  /** فاصل ظهور الزباين (بداية ← نهاية المرحلة) بالميلي ثانية */
  spawn: [number, number];
  /** صبر الزبون الأساسي (بداية ← نهاية) بالميلي ثانية */
  patience: [number, number];
  theme: StageTheme;
}

const ALL: ItemId[] = ['tshirt', 'hoodie', 'jacket', 'pants', 'cap'];

export const STAGES: StageDef[] = [
  {
    id: 1,
    name: 'أول يوم في المحل',
    tagline: 'تسخين بسيط مع أبو سفيان',
    hint: 'اضغط على القطعة اللي الزبون طالبها قبل ما صبره يخلص.',
    seconds: 40,
    goal: 5,
    maxActive: 2,
    items: ['tshirt', 'cap', 'hoodie'],
    objection: 0,
    two: 0,
    three: 0,
    vip: 0,
    rush: 0,
    spawn: [3800, 3000],
    patience: [18000, 16000],
    theme: { top: '#2b2a5e', mid: '#3a3680', sign: '#fdba74' },
  },
  {
    id: 2,
    name: 'زباين الصبح',
    tagline: 'أصناف أكتر وزباين أكتر',
    hint: 'دخل الجاكيت والبنطلون، وبقى فيه 3 زباين مع بعض وطلبات من قطعتين (باقة).',
    seconds: 45,
    goal: 8,
    maxActive: 3,
    items: ALL,
    objection: 0,
    two: 0.2,
    three: 0,
    vip: 0,
    rush: 0,
    spawn: [3400, 2600],
    patience: [17000, 14500],
    theme: { top: '#1f4b57', mid: '#2f7a83', sign: '#a7f3d0' },
  },
  {
    id: 3,
    name: 'الزبون المتردد',
    tagline: 'مش كل زبون بيشتري من أول كلمة',
    hint: 'ظهرت الاعتراضات: «غالي!» و«هفكر…». اختار الرد اللي بيوضّح القيمة قبل البيع.',
    seconds: 50,
    goal: 9,
    maxActive: 3,
    items: ALL,
    objection: 0.4,
    two: 0.2,
    three: 0,
    vip: 0,
    rush: 0,
    spawn: [3300, 2500],
    patience: [17000, 14000],
    theme: { top: '#3b2a5e', mid: '#5a3a8a', sign: '#e9d5ff' },
  },
  {
    id: 4,
    name: 'وقت الذروة',
    tagline: 'الزحمة بتبدأ',
    hint: 'الزباين بيدخلوا أسرع. راقب شريط الصبر وابدأ بالزبون اللي هيمشي الأول.',
    seconds: 55,
    goal: 13,
    maxActive: 3,
    items: ALL,
    objection: 0.25,
    two: 0.3,
    three: 0,
    vip: 0,
    rush: 0,
    spawn: [2600, 1800],
    patience: [14000, 10500],
    theme: { top: '#5e2a3a', mid: '#a8483d', sign: '#fecaca' },
  },
  {
    id: 5,
    name: 'الزبون المهم VIP',
    tagline: 'عملاء بنقاط مضاعفة',
    hint: 'زباين VIP (👑) بنقاط ×2، لكن صبرهم أقل. اخدمهم بسرعة وبدقة.',
    seconds: 55,
    goal: 12,
    maxActive: 3,
    items: ALL,
    objection: 0.25,
    two: 0.3,
    three: 0,
    vip: 0.28,
    rush: 0,
    spawn: [2800, 2000],
    patience: [15000, 11500],
    theme: { top: '#2a2a2a', mid: '#54421f', sign: '#fde68a' },
  },
  {
    id: 6,
    name: 'المستعجلين',
    tagline: 'مفيش وقت!',
    hint: 'زباين مستعجلين (⚡): صبرهم قصير جدًا لكن بيدفعوا نقاط ×1.5. لبّيهم الأول.',
    seconds: 55,
    goal: 15,
    maxActive: 3,
    items: ALL,
    objection: 0.2,
    two: 0.25,
    three: 0,
    vip: 0.12,
    rush: 0.32,
    spawn: [2300, 1600],
    patience: [14000, 10500],
    theme: { top: '#10325e', mid: '#1f5fa8', sign: '#bae6fd' },
  },
  {
    id: 7,
    name: 'طلبات الجملة',
    tagline: 'عملاء بيشتروا بالكميات',
    hint: 'ظهرت طلبات من 3 قطع مرة واحدة. كمّل الباقة كلها واكسب بونص أكبر.',
    seconds: 60,
    goal: 14,
    maxActive: 3,
    items: ALL,
    objection: 0.3,
    two: 0.3,
    three: 0.25,
    vip: 0.1,
    rush: 0.08,
    spawn: [2800, 2000],
    patience: [15000, 11500],
    theme: { top: '#1f4a36', mid: '#2f7a52', sign: '#bbf7d0' },
  },
  {
    id: 8,
    name: 'مدير المبيعات',
    tagline: 'الوردية الأخيرة',
    hint: 'كل حاجة مع بعض… وزبون شركة كبير (💼) هيجي في نص الوردية بطلب كبير واعتراض صعب.',
    seconds: 70,
    goal: 20,
    maxActive: 3,
    items: ALL,
    objection: 0.3,
    two: 0.3,
    three: 0.2,
    vip: 0.15,
    rush: 0.15,
    boss: true,
    spawn: [2200, 1500],
    patience: [13000, 9500],
    theme: { top: '#14123a', mid: '#3a1f5e', sign: '#fdba74' },
  },
];

export const TOTAL_STAGES = STAGES.length;
