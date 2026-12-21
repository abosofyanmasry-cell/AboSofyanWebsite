/**
 * سكريبت تنظيف لمرة واحدة: يمسح أي بيانات "يتيمة" اتخزنت في القاعدة قبل
 * إضافة الحذف المتسلسل (cascade delete) — يعني تسجيلات/تقدّم/رسائل مرتبطة
 * بمستخدم أو دورة اتحذفوا فعليًا من قبل، لكن آثارهم فضلت في جداول تانية
 * (Enrollment, Progress, QuizResult, ActivityLog, Message, GroupMessage,
 * LessonComment, StaffCommentSeen).
 *
 * شغّله مرة واحدة بعد رفع هذا التحديث عشان تتأكد إن أي طالب أو دورة اتحذفت
 * قبل كده يختفي فورًا من كل مكان في الموقع (الطلاب، لوحة الصدارة،
 * الإنجازات، سجل المهارات...). الحذف الجديد (من لوحة التحكم) بقى بينظّف
 * نفسه تلقائيًا، فمش هتحتاج تشغّل السكريبت ده تاني إلا لو رجعت بيانات
 * قديمة من نسخة احتياطية.
 *
 * الاستخدام:
 *   1. تأكد أن ملف .env.local يحتوي على MONGODB_URI
 *   2. من جذر المشروع نفّذ:
 *        node --env-file=.env.local scripts/cleanup-orphans.mjs
 *
 * السكريبت بيطبع تقرير بعدد العناصر اللي اتمسحت في كل جدول، وميغيرش في
 * أي بيانات لمستخدمين أو دورات موجودين فعليًا.
 */

import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('❌ متغيّر البيئة MONGODB_URI غير موجود. تأكد من .env.local');
  process.exit(1);
}

async function main() {
  await mongoose.connect(MONGODB_URI);
  console.log('✅ متصل بقاعدة البيانات');

  const db = mongoose.connection.db;

  const userIds = new Set(
    (await db.collection('users').find({}).project({ _id: 1 }).toArray()).map((u) => String(u._id))
  );
  const courseIds = new Set(
    (await db.collection('courses').find({}).project({ _id: 1 }).toArray()).map((c) => String(c._id))
  );

  console.log(`مستخدمين موجودين حاليًا: ${userIds.size}`);
  console.log(`دورات موجودة حاليًا: ${courseIds.size}`);
  console.log('---');

  async function purge(collectionName, filterFn, describe) {
    const col = db.collection(collectionName);
    const all = await col.find({}).toArray();
    const orphanIds = all.filter(filterFn).map((doc) => doc._id);
    if (orphanIds.length > 0) {
      await col.deleteMany({ _id: { $in: orphanIds } });
    }
    console.log(`${collectionName}: تم حذف ${orphanIds.length} ${describe}`);
  }

  await purge('enrollments', (e) => !userIds.has(String(e.userId)) || !courseIds.has(String(e.courseId)), 'تسجيل يتيم');
  await purge('progresses', (p) => !userIds.has(String(p.userId)) || !courseIds.has(String(p.courseId)), 'سجل تقدّم يتيم');
  await purge('quizresults', (q) => !userIds.has(String(q.userId)) || !courseIds.has(String(q.courseId)), 'نتيجة اختبار يتيمة');
  await purge('activitylogs', (a) => !userIds.has(String(a.userId)), 'سجل نشاط يتيم');
  await purge('messages', (m) => !userIds.has(String(m.studentId)) || !userIds.has(String(m.senderId)), 'رسالة يتيمة');
  await purge('groupmessages', (g) => !userIds.has(String(g.senderId)) || !courseIds.has(String(g.courseId)), 'رسالة جروب يتيمة');
  await purge('lessoncomments', (c) => !userIds.has(String(c.userId)) || !courseIds.has(String(c.courseId)), 'تعليق يتيم');
  await purge('staffcommentseens', (s) => !userIds.has(String(s.userId)), 'سجل مشاهدة تعليقات يتيم');

  // نلغي أكواد الدعوة الغير مفعّلة والمرتبطة بدورة محذوفة
  const invCol = db.collection('invitationcodes');
  const invRes = await invCol.deleteMany({ isUsed: false, courseId: { $nin: Array.from(courseIds) } });
  console.log(`invitationcodes: تم حذف ${invRes.deletedCount} كود دعوة غير مستخدم لدورة محذوفة`);

  console.log('---');
  console.log('✅ التنظيف تم بنجاح');
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('❌ حدث خطأ:', err);
  process.exit(1);
});
