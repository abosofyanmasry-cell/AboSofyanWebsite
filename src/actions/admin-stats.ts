'use server';

import { connectToDatabase } from '@/lib/mongodb';
import { Course } from '@/models/Course';
import { User } from '@/models/User';
import { InvitationCode } from '@/models/InvitationCode';
import { Enrollment } from '@/models/Enrollment';

export interface MonthlyTrendPoint {
  month: string; // مثال: "يناير"
  enrollments: number;
}

export interface AdminStats {
  coursesCount: number;
  usersCount: number;
  invitationCodesCount: number;
  unusedInvitationCodesCount: number;
  enrollmentsCount: number;
  discountedCoursesCount: number;
}

export async function getAdminStats(): Promise<AdminStats> {
  try {
    await connectToDatabase();

    const [
      coursesCount,
      usersCount,
      invitationCodesCount,
      unusedInvitationCodesCount,
      enrollmentsCount,
      discountedCoursesCount,
    ] = await Promise.all([
      // estimatedDocumentCount يقرأ من بيانات وصفية جاهزة (لحظي) بدل مسح المجموعة
      Course.estimatedDocumentCount(),
      User.estimatedDocumentCount(),
      InvitationCode.estimatedDocumentCount(),
      InvitationCode.countDocuments({ isUsed: false }),
      Enrollment.estimatedDocumentCount(),
      Course.countDocuments({
        $expr: { $and: [{ $gt: ['$originalPrice', '$price'] }, { $gt: ['$originalPrice', 0] }] },
      }),
    ]);

    return {
      coursesCount,
      usersCount,
      invitationCodesCount,
      unusedInvitationCodesCount,
      enrollmentsCount,
      discountedCoursesCount,
    };
  } catch (err) {
    console.error('[getAdminStats] Error:', err);
    return {
      coursesCount: 0,
      usersCount: 0,
      invitationCodesCount: 0,
      unusedInvitationCodesCount: 0,
      enrollmentsCount: 0,
      discountedCoursesCount: 0,
    };
  }
}

const ARABIC_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

/** عدد التسجيلات الجديدة لكل شهر خلال آخر 6 أشهر، لعرضها في رسم بياني بلوحة التحكم. */
export async function getEnrollmentTrend(): Promise<MonthlyTrendPoint[]> {
  try {
    await connectToDatabase();

    const now = new Date();
    // بداية النطاق: أول يوم في الشهر اللي قبل 5 شهور من الشهر الحالي
    const startDate = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const results = await Enrollment.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
    ]);

    const countsMap = new Map<string, number>();
    for (const r of results) {
      countsMap.set(`${r._id.year}-${r._id.month}`, r.count);
    }

    const trend: MonthlyTrendPoint[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
      trend.push({
        month: ARABIC_MONTHS[d.getMonth()],
        enrollments: countsMap.get(key) ?? 0,
      });
    }

    return trend;
  } catch (err) {
    console.error('[getEnrollmentTrend] Error:', err);
    return [];
  }
}

// ─── إضافات لوحة المدير الجديدة (بدون أي تعديل على ما سبق) ──────────────

export interface CategoryTrendPoint {
  month: string;
  [category: string]: number | string;
}

export interface UsersRevenueTrendPoint {
  month: string;
  users: number;
  revenue: number;
}

export interface CategoryDistributionSlice {
  name: string;
  value: number;
}

const CHART_PALETTE = ['#f59e0b', '#06b6d4', '#8b5cf6', '#22c55e', '#ec4899', '#3b82f6'];

/**
 * أكثر الفئات نشاطاً حسب عدد التسجيلات شهرياً (آخر 6 أشهر)، لعرضها في
 * StackedBarChart. يتم اختيار أعلى 4 فئات على مستوى الفترة كلها لتفادي
 * ازدحام الرسم بعشرات الفئات النادرة.
 */
export async function getCategoryEnrollmentTrend(): Promise<{
  data: CategoryTrendPoint[];
  categories: { key: string; label: string; color: string }[];
}> {
  try {
    await connectToDatabase();

    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const rows = await Enrollment.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $addFields: {
          courseObjId: { $convert: { input: '$courseId', to: 'objectId', onError: null, onNull: null } },
        },
      },
      {
        $lookup: {
          from: 'courses',
          localField: 'courseObjId',
          foreignField: '_id',
          as: 'course',
        },
      },
      { $unwind: { path: '$course', preserveNullAndEmptyArrays: false } },
      { $unwind: { path: '$course.categories', preserveNullAndEmptyArrays: false } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            category: '$course.categories',
          },
          count: { $sum: 1 },
        },
      },
    ]);

    // أعلى 4 فئات إجمالاً خلال الفترة
    const totalsByCategory = new Map<string, number>();
    for (const r of rows) {
      totalsByCategory.set(
        r._id.category,
        (totalsByCategory.get(r._id.category) ?? 0) + r.count
      );
    }
    const topCategories = Array.from(totalsByCategory.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([name]) => name);

    const categories = topCategories.map((name, i) => ({
      key: `cat_${i}`,
      label: name,
      color: CHART_PALETTE[i % CHART_PALETTE.length],
    }));
    const nameToKey = new Map(categories.map((c) => [c.label, c.key]));

    const perMonthMap = new Map<string, CategoryTrendPoint>();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
      const point: CategoryTrendPoint = { month: ARABIC_MONTHS[d.getMonth()] };
      for (const c of categories) point[c.key] = 0;
      perMonthMap.set(key, point);
    }

    for (const r of rows) {
      const key = `${r._id.year}-${r._id.month}`;
      const catKey = nameToKey.get(r._id.category);
      const point = perMonthMap.get(key);
      if (point && catKey) {
        point[catKey] = (point[catKey] as number) + r.count;
      }
    }

    return { data: Array.from(perMonthMap.values()), categories };
  } catch (err) {
    console.error('[getCategoryEnrollmentTrend] Error:', err);
    return { data: [], categories: [] };
  }
}

/**
 * المستخدمون الجدد مقابل الإيرادات التقديرية (بناءً على سعر الدورة وقت
 * التسجيل) لكل شهر خلال آخر 6 أشهر.
 */
export async function getUsersVsRevenueTrend(): Promise<UsersRevenueTrendPoint[]> {
  try {
    await connectToDatabase();

    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const [userRows, revenueRows] = await Promise.all([
      User.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
      ]),
      Enrollment.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        {
          $addFields: {
            courseObjId: {
              $convert: { input: '$courseId', to: 'objectId', onError: null, onNull: null },
            },
          },
        },
        {
          $lookup: {
            from: 'courses',
            localField: 'courseObjId',
            foreignField: '_id',
            as: 'course',
          },
        },
        { $unwind: { path: '$course', preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
            revenue: { $sum: { $ifNull: ['$course.price', 0] } },
          },
        },
      ]),
    ]);

    const usersMap = new Map<string, number>();
    for (const r of userRows) usersMap.set(`${r._id.year}-${r._id.month}`, r.count);

    const revenueMap = new Map<string, number>();
    for (const r of revenueRows) revenueMap.set(`${r._id.year}-${r._id.month}`, r.revenue);

    const trend: UsersRevenueTrendPoint[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
      trend.push({
        month: ARABIC_MONTHS[d.getMonth()],
        users: usersMap.get(key) ?? 0,
        revenue: revenueMap.get(key) ?? 0,
      });
    }

    return trend;
  } catch (err) {
    console.error('[getUsersVsRevenueTrend] Error:', err);
    return [];
  }
}

/** توزيع كل الدورات على الفئات (Pie Chart)، لإعطاء نظرة عامة على تنوع المحتوى. */
export async function getCourseCategoryDistribution(): Promise<CategoryDistributionSlice[]> {
  try {
    await connectToDatabase();

    const rows = await Course.aggregate([
      { $unwind: { path: '$categories', preserveNullAndEmptyArrays: false } },
      { $group: { _id: '$categories', value: { $sum: 1 } } },
      { $sort: { value: -1 } },
    ]);

    const top = rows.slice(0, 5).map((r) => ({ name: r._id as string, value: r.value as number }));
    const restTotal = rows.slice(5).reduce((sum, r) => sum + r.value, 0);
    if (restTotal > 0) top.push({ name: 'أخرى', value: restTotal });

    return top;
  } catch (err) {
    console.error('[getCourseCategoryDistribution] Error:', err);
    return [];
  }
}
