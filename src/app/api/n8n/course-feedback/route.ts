// ============================================================
// API خاص بـ n8n (Polling) — تقييمات الدورات السريعة (بعد إنهاء أي درس فيها)
// GET  /api/n8n/course-feedback  -> يرجع التقييمات اللي لسه ما اتبعتش
// POST /api/n8n/course-feedback  -> يعلّم تقييمات معينة كـ "تم إرسالها"
//
// نفس أسلوب /api/n8n/platform-feedback بالظبط — محمي بمفتاح سري (N8N_API_SECRET)
// لازم يتبعت في الهيدر:
//   x-n8n-secret: <القيمة>
// ============================================================

import { connectToDatabase } from '@/lib/mongodb';
import { safeEqual, isObjectIdString } from '@/lib/security';
import { CourseFeedback } from '@/models/CourseFeedback';

function isAuthorized(req: Request): boolean {
  const secret = process.env.N8N_API_SECRET;
  if (!secret) return false; // لو المفتاح مش متظبط في .env نرفض كل الطلبات كإجراء أمان
  return safeEqual(req.headers.get('x-n8n-secret'), secret); // مقارنة بزمن ثابت
}

// ── GET: جلب التقييمات الجديدة (notified: false) ──
export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    await connectToDatabase();
    const docs = await CourseFeedback.find({ notified: false })
      .sort({ createdAt: 1 })
      .lean();

    const items = docs.map((d) => ({
      id: String(d._id),
      name: d.name,
      email: d.email,
      courseId: d.courseId,
      courseSlug: d.courseSlug,
      courseTitle: d.courseTitle,
      lastLessonId: d.lastLessonId,
      lastLessonTitle: d.lastLessonTitle,
      rating: d.rating,
      comment: d.comment,
      createdAt: d.createdAt,
    }));

    return Response.json({ items });
  } catch (err) {
    console.error('[GET /api/n8n/course-feedback] Error:', err);
    return Response.json({ error: 'Server error' }, { status: 500 });
  }
}

// ── POST: تعليم تقييمات كـ notified بعد ما n8n يبعتها فعليًا ──
// Body: { ids: string[] }
export async function POST(req: Request) {
  if (!isAuthorized(req)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => null);
    const ids: unknown = body?.ids;

    if (!Array.isArray(ids) || ids.length === 0) {
      return Response.json({ error: 'ids array is required' }, { status: 400 });
    }

    // نقبل فقط معرّفات ObjectId نصية (يمنع حقن عوامل Mongo مثل {$ne:null}) وبحد أقصى 500
    if (ids.length > 500 || !ids.every(isObjectIdString)) {
      return Response.json({ error: 'invalid ids' }, { status: 400 });
    }

    await connectToDatabase();
    const result = await CourseFeedback.updateMany(
      { _id: { $in: ids } },
      { $set: { notified: true } }
    );

    return Response.json({ success: true, matched: result.matchedCount });
  } catch (err) {
    console.error('[POST /api/n8n/course-feedback] Error:', err);
    return Response.json({ error: 'Server error' }, { status: 500 });
  }
}
