// ============================================================
// نظام النقاط والمستويات — مشترك بين لوحة الصدارة، سجل المهارات، ولوحة المدير
//
// توزيع الوزن: الاختبارات هي المصدر الأكبر للنقاط (تشجيع على الفهم الفعلي
// وليس فقط "تشغيل" الفيديو)، مع نقاط أقل لكل درس يُشاهَد، بالإضافة إلى
// مكافأة انتظام يومية (streak) ومكافأة إنهاء الدورة كاملة.
// ============================================================

/** نقاط تُمنح عند إنهاء مشاهدة درس واحد */
export const POINTS_PER_LESSON = 5;

/** الحد الأقصى لنقاط اختبار واحد عند تحقيق 100% (النقاط الفعلية = النسبة × هذا الرقم) */
export const MAX_POINTS_PER_QUIZ = 40;

/** نقطة إضافية عند إتمام دورة كاملة (حافز إنهاء) */
export const POINTS_PER_COURSE_COMPLETION = 50;

/** نقاط تُمنح عن كل يوم متتالٍ من النشاط (مشاهدة درس أو حل اختبار) */
export const STREAK_BONUS_PER_DAY = 5;

/** أقصى عدد أيام تُحتسب في مكافأة الانتظام حتى لا تطغى على باقي النقاط */
export const STREAK_BONUS_MAX_DAYS = 30;

export function pointsForQuiz(percentage: number): number {
  return Math.round((percentage / 100) * MAX_POINTS_PER_QUIZ);
}

/** مستويات "سجل المهارات" — كل مستوى له حد أدنى من النقاط ولقب */
export const LEVELS = [
  { name: 'مبتدئ', min: 0 },
  { name: 'متعلّم نشط', min: 150 },
  { name: 'متمكّن', min: 400 },
  { name: 'محترف', min: 800 },
  { name: 'خبير', min: 1400 },
  { name: 'أسطورة', min: 2500 },
] as const;

export function getLevel(points: number): { name: string; min: number; next?: { name: string; min: number } } {
  let current: (typeof LEVELS)[number] = LEVELS[0];
  let next: (typeof LEVELS)[number] | undefined;
  for (let i = 0; i < LEVELS.length; i++) {
    if (points >= LEVELS[i].min) {
      current = LEVELS[i];
      next = LEVELS[i + 1];
    }
  }
  return { ...current, next };
}

/** يحوّل تاريخًا إلى صيغة يوم قابلة للمقارنة (YYYY-MM-DD) بتوقيت الخادم */
export function toDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export interface StreakInfo {
  /** عدد الأيام المتتالية الحالي (يمتد حتى اليوم أو الأمس على الأقل) */
  currentStreak: number;
  /** أطول تتابع وصل له الطالب على الإطلاق */
  longestStreak: number;
}

/** يحسب التتابع اليومي (الحالي والأطول) من قائمة تواريخ نشاط (YYYY-MM-DD)، بدون تكرار */
export function computeStreak(activityDateKeys: string[]): StreakInfo {
  const uniqueDays = Array.from(new Set(activityDateKeys)).sort();
  if (uniqueDays.length === 0) return { currentStreak: 0, longestStreak: 0 };

  const dayMs = 24 * 60 * 60 * 1000;
  let longest = 1;
  let run = 1;
  for (let i = 1; i < uniqueDays.length; i++) {
    const prev = new Date(uniqueDays[i - 1]).getTime();
    const cur = new Date(uniqueDays[i]).getTime();
    if (cur - prev === dayMs) {
      run += 1;
    } else {
      run = 1;
    }
    longest = Math.max(longest, run);
  }

  // التتابع الحالي: نتراجع من آخر يوم نشاط طالما الفارق بين يومين متتاليين يوم واحد،
  // ونعتبره "حيًّا" فقط لو آخر نشاط كان اليوم أو الأمس.
  const todayKey = toDateKey(new Date());
  const lastDay = uniqueDays[uniqueDays.length - 1];
  const daysSinceLast = Math.round((new Date(todayKey).getTime() - new Date(lastDay).getTime()) / dayMs);

  let current = 0;
  if (daysSinceLast <= 1) {
    current = 1;
    for (let i = uniqueDays.length - 1; i > 0; i--) {
      const diff = new Date(uniqueDays[i]).getTime() - new Date(uniqueDays[i - 1]).getTime();
      if (diff === dayMs) current += 1;
      else break;
    }
  }

  return { currentStreak: current, longestStreak: longest };
}

export function streakBonusPoints(currentStreak: number): number {
  return Math.min(currentStreak, STREAK_BONUS_MAX_DAYS) * STREAK_BONUS_PER_DAY;
}

export interface StudentPointsBreakdown {
  userId: string;
  lessonPoints: number;
  quizPoints: number;
  completionPoints: number;
  streakPoints: number;
  totalPoints: number;
  lessonsWatched: number;
  quizzesTaken: number;
  coursesCompleted: number;
  currentStreak: number;
  longestStreak: number;
}

/** يحسب النقاط الكاملة لطالب واحد من مستندات التقدم ونتائج الاختبارات وسجل نشاطه اليومي */
export function computeStudentPoints(
  userId: string,
  progressDocs: { watchedLessonIds?: string[]; completedAt?: Date }[],
  quizResults: { percentage: number }[],
  activityDateKeys: string[] = []
): StudentPointsBreakdown {
  const lessonsWatched = progressDocs.reduce((sum, p) => sum + (p.watchedLessonIds?.length || 0), 0);
  const coursesCompleted = progressDocs.filter((p) => !!p.completedAt).length;
  const quizzesTaken = quizResults.length;

  const lessonPoints = lessonsWatched * POINTS_PER_LESSON;
  const quizPoints = quizResults.reduce((sum, q) => sum + pointsForQuiz(q.percentage), 0);
  const completionPoints = coursesCompleted * POINTS_PER_COURSE_COMPLETION;

  const { currentStreak, longestStreak } = computeStreak(activityDateKeys);
  const streakPoints = streakBonusPoints(currentStreak);

  return {
    userId,
    lessonPoints,
    quizPoints,
    completionPoints,
    streakPoints,
    totalPoints: lessonPoints + quizPoints + completionPoints + streakPoints,
    lessonsWatched,
    quizzesTaken,
    coursesCompleted,
    currentStreak,
    longestStreak,
  };
}
