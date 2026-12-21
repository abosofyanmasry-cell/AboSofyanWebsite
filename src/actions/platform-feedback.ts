'use server';

import { auth } from '@/lib/auth';
import { connectToDatabase } from '@/lib/mongodb';
import { PlatformFeedback } from '@/models/PlatformFeedback';

export interface MyPlatformFeedback {
  rating: number;
  comment: string;
  createdAt: Date;
  updatedAt: Date;
}

/** يعيد تقييم المستخدم الحالي للمنصة (لو موجود) عشان نعرض الفورم معبّى بيه للتعديل. */
export async function getMyPlatformFeedback(): Promise<MyPlatformFeedback | null> {
  const session = await auth();
  if (!session?.user?.id) return null;

  try {
    await connectToDatabase();
    const doc = await PlatformFeedback.findOne({ userId: session.user.id })
      .select('rating comment createdAt updatedAt')
      .lean<MyPlatformFeedback | null>();
    if (!doc) return null;
    return {
      rating: doc.rating,
      comment: doc.comment,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  } catch (err) {
    console.error('[getMyPlatformFeedback] Error:', err);
    return null;
  }
}

/** إرسال أو تحديث تقييم المستخدم العام للمنصة. */
export async function submitPlatformFeedback(
  rating: number,
  comment: string
): Promise<{ success: boolean; error?: string }> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: 'يجب تسجيل الدخول أولاً' };
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { success: false, error: 'التقييم غير صحيح' };
  }

  try {
    await connectToDatabase();

    await PlatformFeedback.findOneAndUpdate(
      { userId: session.user.id },
      {
        userId: session.user.id,
        name: session.user.name || 'مستخدم',
        email: session.user.email || '',
        rating,
        comment: comment.trim(),
        // أي تعديل جديد لازم يوصل لـ n8n تاني حتى لو كان اتبعت قبل كده
        notified: false,
      },
      { upsert: true, new: true }
    );

    return { success: true };
  } catch (err) {
    console.error('[submitPlatformFeedback] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء إرسال التقييم' };
  }
}
