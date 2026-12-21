'use server';

import { auth } from '@/lib/auth';
import { connectToDatabase } from '@/lib/mongodb';
import { User } from '@/models/User';
import { Course } from '@/models/Course';
import { Enrollment } from '@/models/Enrollment';
import { GroupMemberOverride } from '@/models/GroupMemberOverride';
import { getActiveChatTrainerEmail } from '@/actions/managers';
import { isCurrentUserAdmin } from '@/actions/site-content';
import { effectiveMemberIds } from '@/lib/group-access';

// ============================================================
// إدارة عضوية جروب الدورة — للمدرب/المدير الرئيسي فقط
// الإزالة والإضافة تخصّ الجروب فقط ولا تغيّر اشتراك الطالب في الدورة نفسها
// ============================================================

type ActionResult = { success: boolean; error?: string };

export interface AddableStudentDTO {
  id: string;
  name: string;
  email: string;
  avatar?: string;
}

async function requireStaff(): Promise<boolean> {
  const session = await auth();
  if (!session?.user?.id) return false;
  // كل المدراء (المدير الرئيسي + المدراء المعيّنون)
  return isCurrentUserAdmin();
}

/** إزالة طالب من جروب الدورة حتى لو كان مشتركًا في الدورة */
export async function removeGroupMember(courseId: string, userId: string): Promise<ActionResult> {
  if (!(await requireStaff())) return { success: false, error: 'غير مصرح' };
  try {
    await connectToDatabase();
    const course = await Course.findById(courseId).select('_id').lean();
    if (!course) return { success: false, error: 'الدورة غير موجودة' };

    const trainerEmail = await getActiveChatTrainerEmail();
    const target = await User.findById(userId).select('email').lean<{ email: string } | null>();
    if (!target) return { success: false, error: 'الطالب غير موجود' };
    if (trainerEmail && target.email?.toLowerCase() === trainerEmail) {
      return { success: false, error: 'لا يمكن إزالة المدرب من الجروب' };
    }

    const enrolled = await Enrollment.exists({ userId, courseId });
    if (enrolled) {
      await GroupMemberOverride.updateOne({ courseId, userId }, { $set: { mode: 'removed' } }, { upsert: true });
    } else {
      // أُضيف يدويًا من قبل → نلغي الإضافة
      await GroupMemberOverride.deleteOne({ courseId, userId });
    }
    return { success: true };
  } catch (err) {
    console.error('[removeGroupMember] Error:', err);
    return { success: false, error: 'حدث خطأ، حاول مرة أخرى' };
  }
}

/** إضافة طالب لجروب الدورة (أو إعادته لو كان مُزالًا) حتى لو لم يشترك في الدورة */
export async function addGroupMember(courseId: string, userId: string): Promise<ActionResult> {
  if (!(await requireStaff())) return { success: false, error: 'غير مصرح' };
  try {
    await connectToDatabase();
    const course = await Course.findById(courseId).select('_id').lean();
    if (!course) return { success: false, error: 'الدورة غير موجودة' };
    const target = await User.findById(userId).select('_id role').lean<{ role?: string } | null>();
    if (!target) return { success: false, error: 'الطالب غير موجود' };

    const enrolled = await Enrollment.exists({ userId, courseId });
    if (enrolled) {
      await GroupMemberOverride.deleteOne({ courseId, userId });
    } else {
      await GroupMemberOverride.updateOne({ courseId, userId }, { $set: { mode: 'added' } }, { upsert: true });
    }
    return { success: true };
  } catch (err) {
    console.error('[addGroupMember] Error:', err);
    return { success: false, error: 'حدث خطأ، حاول مرة أخرى' };
  }
}

/** بحث بالاسم أو الإيميل عن طلاب يمكن إضافتهم (ليسوا أعضاء حاليًا) */
export async function searchAddableStudents(courseId: string, query: string): Promise<AddableStudentDTO[]> {
  if (!(await requireStaff())) return [];
  const q = query.trim().slice(0, 60);
  if (q.length < 2) return [];
  try {
    await connectToDatabase();
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const memberIds = await effectiveMemberIds(courseId);
    const trainerEmail = await getActiveChatTrainerEmail();
    const users = await User.find({
      _id: { $nin: memberIds },
      role: { $nin: ['manager', 'supervisor'] },
      ...(trainerEmail ? { email: { $ne: trainerEmail } } : {}),
      $or: [{ name: { $regex: escaped, $options: 'i' } }, { email: { $regex: escaped, $options: 'i' } }],
    })
      .select('name email avatar')
      .limit(10)
      .lean<{ _id: unknown; name: string; email: string; avatar?: string }[]>();
    return users.map((u) => ({
      id: (u._id as { toString(): string }).toString(),
      name: u.name,
      email: u.email,
      avatar: u.avatar,
    }));
  } catch (err) {
    console.error('[searchAddableStudents] Error:', err);
    return [];
  }
}

/** الطلاب المُزالون من جروب الدورة (المشتركون في الدورة لكن أزالهم المدير) */
export async function getRemovedMembers(courseId: string): Promise<AddableStudentDTO[]> {
  if (!(await requireStaff())) return [];
  try {
    await connectToDatabase();
    const rows = await GroupMemberOverride.find({ courseId, mode: 'removed' }).lean<{ userId: string }[]>();
    if (rows.length === 0) return [];
    const users = await User.find({ _id: { $in: rows.map((r) => r.userId) } })
      .select('name email avatar')
      .lean<{ _id: unknown; name: string; email: string; avatar?: string }[]>();
    return users.map((u) => ({
      id: (u._id as { toString(): string }).toString(),
      name: u.name,
      email: u.email,
      avatar: u.avatar,
    }));
  } catch (err) {
    console.error('[getRemovedMembers] Error:', err);
    return [];
  }
}
