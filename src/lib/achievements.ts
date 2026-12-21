// ============================================================
// الشارات (Badges) — تُحسب لحظيًا من بيانات سجل المهارات، بدون تخزين.
// ============================================================

import { LEVELS } from '@/lib/gamification';

export interface AchievementStats {
  points: number;
  lessonsWatched: number;
  coursesCompleted: number;
  quizzesTaken: number;
  quizAverage: number;
  longestStreak: number;
}

export type BadgeTone = 'orange' | 'emerald' | 'sky' | 'violet' | 'rose' | 'amber';

export interface BadgeDef {
  id: string;
  title: string;
  description: string;
  icon: 'Sprout' | 'BookOpenCheck' | 'Rocket' | 'GraduationCap' | 'Crown' | 'Brain' | 'Flame' | 'CalendarCheck' | 'Gem' | 'Target';
  tone: BadgeTone;
  /** القيمة الحالية والهدف لعرض شريط التقدم */
  current: (s: AchievementStats) => number;
  target: number;
}

const professionalMin = LEVELS[3].min; // «محترف»

export const BADGES: BadgeDef[] = [
  { id: 'first-step', title: 'الخطوة الأولى', description: 'أنهِ أول درس لك', icon: 'Sprout', tone: 'emerald', current: (s) => s.lessonsWatched, target: 1 },
  { id: 'diligent', title: 'متعلّم مجتهد', description: 'أنهِ 10 دروس', icon: 'BookOpenCheck', tone: 'sky', current: (s) => s.lessonsWatched, target: 10 },
  { id: 'marathon', title: 'ماراثون المعرفة', description: 'أنهِ 50 درسًا', icon: 'Rocket', tone: 'violet', current: (s) => s.lessonsWatched, target: 50 },
  { id: 'graduate', title: 'خرّيج', description: 'أكمل دورة كاملة', icon: 'GraduationCap', tone: 'orange', current: (s) => s.coursesCompleted, target: 1 },
  { id: 'scholar', title: 'مثقّف', description: 'أكمل 3 دورات', icon: 'Crown', tone: 'amber', current: (s) => s.coursesCompleted, target: 3 },
  { id: 'quiz-ace', title: 'نجم الاختبارات', description: 'متوسط 80% أو أكثر في 3 اختبارات', icon: 'Brain', tone: 'rose', current: (s) => (s.quizAverage >= 80 ? s.quizzesTaken : 0), target: 3 },
  { id: 'streak-3', title: 'مثابر', description: '3 أيام تعلّم متتالية', icon: 'Flame', tone: 'orange', current: (s) => s.longestStreak, target: 3 },
  { id: 'streak-7', title: 'أسبوع من النار', description: '7 أيام تعلّم متتالية', icon: 'CalendarCheck', tone: 'rose', current: (s) => s.longestStreak, target: 7 },
  { id: 'streak-30', title: 'شهر من الالتزام', description: '30 يومًا متتاليًا', icon: 'Target', tone: 'violet', current: (s) => s.longestStreak, target: 30 },
  { id: 'pro', title: 'محترف', description: `اجمع ${professionalMin} نقطة`, icon: 'Gem', tone: 'sky', current: (s) => s.points, target: professionalMin },
];

export const TONE_CLASSES: Record<BadgeTone, { bg: string; ring: string; text: string }> = {
  orange: { bg: 'from-orange-400 to-orange-600', ring: 'ring-orange-400/40', text: 'text-orange-600 dark:text-orange-300' },
  emerald: { bg: 'from-emerald-400 to-emerald-600', ring: 'ring-emerald-400/40', text: 'text-emerald-600 dark:text-emerald-300' },
  sky: { bg: 'from-sky-400 to-sky-600', ring: 'ring-sky-400/40', text: 'text-sky-600 dark:text-sky-300' },
  violet: { bg: 'from-violet-400 to-violet-600', ring: 'ring-violet-400/40', text: 'text-violet-600 dark:text-violet-300' },
  rose: { bg: 'from-rose-400 to-rose-600', ring: 'ring-rose-400/40', text: 'text-rose-600 dark:text-rose-300' },
  amber: { bg: 'from-amber-300 to-amber-500', ring: 'ring-amber-400/40', text: 'text-amber-600 dark:text-amber-300' },
};

export function evaluateBadges(stats: AchievementStats) {
  return BADGES.map((b) => {
    const current = Math.min(b.current(stats), b.target);
    return { ...b, currentValue: current, earned: current >= b.target, progress: Math.round((current / b.target) * 100) };
  });
}
