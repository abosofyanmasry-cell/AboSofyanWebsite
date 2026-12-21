'use server';

import { connectToDatabase } from '@/lib/mongodb';
import { User, IUser } from '@/models/User';
import { Enrollment } from '@/models/Enrollment';
import { InvitationCode } from '@/models/InvitationCode';
import { Progress } from '@/models/Progress';
import { Course } from '@/models/Course';
import { QuizResult } from '@/models/QuizResult';
import { ActivityLog } from '@/models/ActivityLog';
import { Message } from '@/models/Message';
import { GroupMessage } from '@/models/GroupMessage';
import { LessonComment } from '@/models/LessonComment';
import { StaffCommentSeen } from '@/models/StaffCommentSeen';

export interface AdminUser {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  createdAt: Date;
  /**
   * آخر لحظة كان فيها المستخدم فعليًا على الموقع — undefined لو لسه ما دخلش
   * بعد إضافة هذه الميزة أو ما فتحش الموقع أصلًا.
   */
  lastSeenAt?: Date;
  /** Invitation code(s) this user redeemed - used so the admin can search a customer by the code sent to them */
  invitationCodes: string[];
  /**
   * نسبة إنجاز الدورة (متوسط النسب لو مشترك في أكتر من دورة) — undefined لو غير
   * مشترك في أي دورة أصلاً، فبنعرض النسبة بس لو فيه اشتراك فعلي.
   */
  completionPercent?: number;
}

/** خيارات ترتيب قائمة المستخدمين في لوحة الإدارة */
export type AdminUserSortBy = 'name' | 'phone' | 'createdAt' | 'completionPercent';

export interface AdminEnrollment {
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  grantedAt: Date;
}

export interface AdminEnrollmentProgress {
  courseId: string;
  totalLessons: number;
  watchedLessons: number;
  percent: number;
  lastLessonId?: string;
  updatedAt?: Date;
}

export async function getAllUsers(sortBy: AdminUserSortBy = 'createdAt'): Promise<AdminUser[]> {
  try {
    await connectToDatabase();
    const ownerEmail = process.env.ADMIN_EMAIL?.toLowerCase().trim();
    const users = await User.find({
      role: { $ne: 'manager' },
      ...(ownerEmail ? { email: { $ne: ownerEmail } } : {}),
    })
      .select('-password')
      .sort({ createdAt: -1 })
      .lean();

    const userIds = (users as unknown as IUser[]).map((u) =>
      (u._id as unknown as { toString(): string }).toString()
    );

    // Map userId -> list of invitation codes they redeemed, so admins can search by the code sent to a customer
    const codes = (await InvitationCode.find({ usedBy: { $in: userIds } })
      .select('code usedBy')
      .lean()) as unknown as { code: string; usedBy?: string }[];
    const codesByUser = new Map<string, string[]>();
    for (const c of codes) {
      const uid = String(c.usedBy);
      const arr = codesByUser.get(uid) || [];
      arr.push(c.code);
      codesByUser.set(uid, arr);
    }

    // نسبة إنجاز الدورة لكل مستخدم — لو مشترك في دورة (أو أكتر)
    const enrollments = (await Enrollment.find({ userId: { $in: userIds } })
      .select('userId courseId')
      .lean()) as unknown as { userId: string; courseId: string }[];

    const courseIdsSet = new Set(enrollments.map((e) => e.courseId));
    const [progressDocs, courses] = await Promise.all([
      courseIdsSet.size > 0
        ? (Progress.find({ userId: { $in: userIds }, courseId: { $in: Array.from(courseIdsSet) } })
            .select('userId courseId watchedLessonIds')
            .lean() as unknown as Promise<{ userId: string; courseId: string; watchedLessonIds?: string[] }[]>)
        : Promise.resolve([]),
      courseIdsSet.size > 0
        ? (Course.find({ _id: { $in: Array.from(courseIdsSet) } })
            .select('curriculum')
            .lean() as unknown as Promise<{ _id: unknown; curriculum?: { lessons?: unknown[] }[] }[]>)
        : Promise.resolve([]),
    ]);

    const totalLessonsByCourse = new Map<string, number>();
    for (const c of courses) {
      const total = (c.curriculum || []).reduce(
        (sum: number, section: { lessons?: unknown[] }) => sum + (section.lessons?.length || 0),
        0
      );
      totalLessonsByCourse.set(String(c._id), total);
    }

    const progressByUserCourse = new Map<string, number>();
    for (const p of progressDocs) {
      progressByUserCourse.set(`${p.userId}:${p.courseId}`, p.watchedLessonIds?.length || 0);
    }

    const enrollmentsByUser = new Map<string, string[]>();
    for (const e of enrollments) {
      const arr = enrollmentsByUser.get(e.userId) || [];
      arr.push(e.courseId);
      enrollmentsByUser.set(e.userId, arr);
    }

    const completionByUser = new Map<string, number>();
    enrollmentsByUser.forEach((courseIds, userId) => {
      const percents = courseIds
        .map((courseId: string) => {
          const total = totalLessonsByCourse.get(courseId) || 0;
          if (total === 0) return null;
          const watched = progressByUserCourse.get(`${userId}:${courseId}`) || 0;
          return Math.round((watched / total) * 100);
        })
        .filter((p: number | null): p is number => p !== null);
      if (percents.length > 0) {
        completionByUser.set(
          userId,
          Math.round(percents.reduce((a: number, b: number) => a + b, 0) / percents.length)
        );
      }
    });

    const result: AdminUser[] = (users as unknown as IUser[]).map((u) => {
      const id = (u._id as unknown as { toString(): string }).toString();
      return {
        _id: id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        createdAt: u.createdAt,
        lastSeenAt: u.lastSeenAt,
        invitationCodes: codesByUser.get(id) || [],
        completionPercent: completionByUser.get(id),
      };
    });

    return sortAdminUsers(result, sortBy);
  } catch (err) {
    console.error('[getAllUsers] Error:', err);
    return [];
  }
}

/** يرتب قائمة المستخدمين حسب الاسم الأبجدي، رقم الهاتف، تاريخ التسجيل، أو نسبة التقدم في الكورس */
function sortAdminUsers(users: AdminUser[], sortBy: AdminUserSortBy): AdminUser[] {
  const sorted = [...users];
  switch (sortBy) {
    case 'name':
      sorted.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
      break;
    case 'phone':
      sorted.sort((a, b) => {
        if (!a.phone && !b.phone) return 0;
        if (!a.phone) return 1;
        if (!b.phone) return -1;
        return a.phone.localeCompare(b.phone, 'ar', { numeric: true });
      });
      break;
    case 'completionPercent':
      sorted.sort((a, b) => {
        const pa = a.completionPercent ?? -1;
        const pb = b.completionPercent ?? -1;
        return pb - pa;
      });
      break;
    case 'createdAt':
    default:
      sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      break;
  }
  return sorted;
}

/**
 * Returns how far a user has progressed in each of their enrolled courses,
 * so the admin can see exactly where a customer stopped watching.
 */
export async function getUserProgressAdmin(
  userId: string,
  enrollments: AdminEnrollment[]
): Promise<Record<string, AdminEnrollmentProgress>> {
  try {
    await connectToDatabase();

    const courseIds = enrollments.map((e) => e.courseId);
    if (courseIds.length === 0) return {};

    const [progressDocs, courses] = await Promise.all([
      Progress.find({ userId, courseId: { $in: courseIds } }).lean() as unknown as Promise<
        { courseId: string; watchedLessonIds?: string[]; lastLessonId?: string; updatedAt?: Date }[]
      >,
      Course.find({ _id: { $in: courseIds } }).select('curriculum').lean() as unknown as Promise<
        { _id: unknown; curriculum?: { lessons?: unknown[] }[] }[]
      >,
    ]);

    const totalLessonsByCourse = new Map<string, number>();
    for (const c of courses) {
      const total = (c.curriculum || []).reduce(
        (sum: number, section: { lessons?: unknown[] }) => sum + (section.lessons?.length || 0),
        0
      );
      totalLessonsByCourse.set(String(c._id), total);
    }

    const result: Record<string, AdminEnrollmentProgress> = {};
    for (const courseId of courseIds) {
      const doc = progressDocs.find((p) => p.courseId === courseId);
      const total = totalLessonsByCourse.get(courseId) || 0;
      const watched = doc?.watchedLessonIds?.length || 0;
      result[courseId] = {
        courseId,
        totalLessons: total,
        watchedLessons: watched,
        percent: total > 0 ? Math.round((watched / total) * 100) : 0,
        lastLessonId: doc?.lastLessonId,
        updatedAt: doc?.updatedAt,
      };
    }
    return result;
  } catch (err) {
    console.error('[getUserProgressAdmin] Error:', err);
    return {};
  }
}

export async function getUserEnrollmentsAdmin(userId: string): Promise<AdminEnrollment[]> {
  try {
    await connectToDatabase();
    const enrollments = (await Enrollment.find({ userId })
      .sort({ grantedAt: -1 })
      .lean()) as unknown as {
      courseId: string;
      courseSlug: string;
      courseTitle: string;
      grantedAt: Date;
    }[];
    return enrollments.map((e) => ({
      courseId: e.courseId,
      courseSlug: e.courseSlug,
      courseTitle: e.courseTitle,
      grantedAt: e.grantedAt,
    }));
  } catch (err) {
    console.error('[getUserEnrollmentsAdmin] Error:', err);
    return [];
  }
}

export async function detachEnrollment(userId: string, courseId: string): Promise<{ success: boolean; error?: string }> {
  try {
    await connectToDatabase();
    const result = await Enrollment.deleteOne({ userId, courseId });
    if (result.deletedCount === 0) {
      return { success: false, error: 'التسجيل غير موجود' };
    }
    return { success: true };
  } catch (err) {
    console.error('[detachEnrollment] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء فصل الدورة' };
  }
}

export async function enrollUserInCourse(
  userId: string,
  courseId: string,
  courseSlug: string,
  courseTitle: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await connectToDatabase();

    // نتأكد إن الدورة لسه موجودة فعليًا (مش محذوفة) قبل ما نضيفها للطالب
    const course = await Course.findById(courseId).select('_id').lean();
    if (!course) {
      return { success: false, error: 'هذه الدورة محذوفة ولا يمكن إضافتها' };
    }

    const existing = await Enrollment.findOne({ userId, courseId });
    if (existing) {
      return { success: false, error: 'هذه الدورة مسجل فيها بالفعل' };
    }

    await Enrollment.create({ userId, courseId, courseSlug, courseTitle });
    return { success: true };
  } catch (err) {
    console.error('[enrollUserInCourse] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء تسجيل الدورة' };
  }
}

export async function deleteUser(userId: string): Promise<{ success: boolean; error?: string }> {
  try {
    await connectToDatabase();

    const result = await User.findByIdAndDelete(userId);
    if (!result) {
      return { success: false, error: 'المستخدم غير موجود' };
    }

    // نمسح كل أثر للمستخدم من كل مكان في المنصة — تسجيلاته، تقدمه، نتائج
    // اختباراته، نشاطه اليومي، رسائله (الخاصة وجروبات الدورات)، وتعليقاته —
    // عشان لما يتحذف يختفي تمامًا ومايفضلش يظهر في أي قائمة (لوحة الصدارة،
    // المحادثات، جروبات الدورات، تعليقات الدروس...)
    await Promise.all([
      Enrollment.deleteMany({ userId }),
      Progress.deleteMany({ userId }),
      QuizResult.deleteMany({ userId }),
      ActivityLog.deleteMany({ userId }),
      Message.deleteMany({ $or: [{ studentId: userId }, { senderId: userId }] }),
      GroupMessage.deleteMany({ senderId: userId }),
      LessonComment.deleteMany({ userId }),
      LessonComment.updateMany({ likes: userId }, { $pull: { likes: userId } }),
      StaffCommentSeen.deleteMany({ userId }),
      InvitationCode.updateMany(
        { usedBy: userId },
        { $set: { isUsed: false, usedBy: null, usedAt: null } }
      ),
    ]);

    return { success: true };
  } catch (err) {
    console.error('[deleteUser] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء حذف المستخدم' };
  }
}
