import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { connectToDatabase } from '@/lib/mongodb';
import { User } from '@/models/User';

/**
 * نبضة "آخر ظهور": بيستدعيها المتصفح كل فترة قصيرة طول ما المستخدم فاتح
 * الموقع، وكمان لحظة ما يقفل التبويب/يسيب الصفحة (عبر sendBeacon). كده
 * التوقيت المخزّن دايمًا قريب جدًا من اللحظة الحقيقية اللي المستخدم خرج
 * فيها من الموقع، مش بس لحظة تسجيل الدخول.
 */
export async function POST() {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json({ success: false }, { status: 401 });
    }

    // أثناء دخول مدير بحساب طالب لا نحدّث "آخر ظهور" حتى لا نزوّر بيانات الطالب
    if (session?.user?.impersonatedBy) {
      return NextResponse.json({ success: true, skipped: true });
    }

    await connectToDatabase();
    await User.findByIdAndUpdate(userId, { $set: { lastSeenAt: new Date() } });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[heartbeat] Error:', err);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
