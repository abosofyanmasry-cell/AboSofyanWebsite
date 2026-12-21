'use server';

import { auth } from '@/lib/auth';
import { connectToDatabase } from '@/lib/mongodb';
import { InvitationCode } from '@/models/InvitationCode';
import { Enrollment } from '@/models/Enrollment';
import { Course } from '@/models/Course';
import crypto from 'crypto';

export type InvitationResult = {
  success: boolean;
  error?: string;
  code?: string;
};

function generateCode(): string {
  return crypto.randomBytes(4).toString('hex').toUpperCase();
}

export async function createInvitationCode(courseId: string, courseSlug: string, courseTitle: string): Promise<InvitationResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: 'يجب تسجيل الدخول أولاً' };
  }

  try {
    await connectToDatabase();

    const code = generateCode();

    await InvitationCode.create({
      code,
      courseId,
      courseSlug,
      courseTitle,
      createdBy: session.user.id,
    });

    return { success: true, code };
  } catch (err) {
    console.error('[CreateCode] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء إنشاء الكود' };
  }
}

export async function redeemInvitationCode(code: string): Promise<InvitationResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: 'يجب تسجيل الدخول أولاً' };
  }

  try {
    await connectToDatabase();

    const normalizedCode = code.trim().toUpperCase();
    const invitation = await InvitationCode.findOne({ code: normalizedCode });

    if (!invitation) {
      return { success: false, error: 'كود غير صحيح' };
    }

    if (invitation.isUsed) {
      return { success: false, error: 'هذا الكود مستخدم بالفعل' };
    }

    // نتأكد إن الدورة المرتبطة بالكود لسه موجودة (مش محذوفة) قبل ما نفعّل الكود
    const course = await Course.findById(invitation.courseId).select('_id').lean();
    if (!course) {
      return { success: false, error: 'هذه الدورة لم تعد متاحة' };
    }

    await Enrollment.create({
      userId: session.user.id,
      courseId: invitation.courseId,
      courseSlug: invitation.courseSlug,
      courseTitle: invitation.courseTitle,
    });

    invitation.isUsed = true;
    invitation.usedBy = session.user.id;
    invitation.usedAt = new Date();
    await invitation.save();

    return { success: true };
  } catch (err) {
    console.error('[RedeemCode] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء تفعيل الكود' };
  }
}

export async function checkEnrollment(courseSlug: string): Promise<boolean> {
  const session = await auth();
  if (!session?.user?.id) return false;

  try {
    await connectToDatabase();
    const enrollment = await Enrollment.findOne({
      userId: session.user.id,
      courseSlug,
    });
    return !!enrollment;
  } catch {
    return false;
  }
}

export async function getUserEnrollments(): Promise<
  { courseId: string; courseSlug: string; courseTitle: string; grantedAt: Date }[]
> {
  const session = await auth();
  if (!session?.user?.id) return [];

  try {
    await connectToDatabase();
    const enrollments = (await Enrollment.find({ userId: session.user.id })
      .sort({ grantedAt: -1 })
      .lean()) as unknown as {
      courseId: string;
      courseSlug: string;
      courseTitle: string;
      grantedAt: Date;
    }[];

    if (enrollments.length === 0) return [];

    // نستبعد أي تسجيل قديم لدورة اتحذفت لاحقًا، عشان الطالب ميشوفش دورة
    // محذوفة في إنجازاته أو دوراته حتى لو التسجيل القديم لسه موجود في القاعدة
    const courseIds = enrollments.map((e) => e.courseId);
    const existingCourses = await Course.find({ _id: { $in: courseIds } }).select('_id').lean();
    const existingCourseIds = new Set(existingCourses.map((c) => String(c._id)));

    return enrollments
      .filter((e) => existingCourseIds.has(e.courseId))
      .map((e) => ({
        courseId: e.courseId,
        courseSlug: e.courseSlug,
        courseTitle: e.courseTitle,
        grantedAt: e.grantedAt,
      }));
  } catch {
    return [];
  }
}
