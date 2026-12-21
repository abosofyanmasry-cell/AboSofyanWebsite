// ============================================================
// استعادة نسخة احتياطية على دفعات (للمدير الرئيسي فقط)
// الواجهة تقرأ الملف وتُرسله على دفعات صغيرة (أقل من حد 4.5MB لطلبات Vercel):
//   { collection, mode, begin: true }          ← بداية مجموعة (في وضع replace يُفرَّغ أولًا)
//   { collection, docs: [EJSON...] }           ← دفعة مستندات (upsert بالـ _id — آمن للإعادة)
//   { done: true }                             ← نهاية: إبطال الكاش
// ============================================================

import mongoose from 'mongoose';
import { revalidatePath, revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { isCurrentUserOwner } from '@/actions/site-content';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const NAME_RE = /^[A-Za-z0-9_.-]{1,100}$/;
const MAX_DOCS = 5000;

function bad(error: string, status = 400) {
  return NextResponse.json({ ok: false, error }, { status });
}

export async function POST(req: Request) {
  if (!(await isCurrentUserOwner())) return bad('غير مصرح', 403);

  let body: {
    collection?: string;
    mode?: 'merge' | 'replace';
    begin?: boolean;
    done?: boolean;
    docs?: unknown[];
  };
  try {
    body = await req.json();
  } catch {
    return bad('طلب غير صالح');
  }

  if (body.done) {
    revalidateTag('site-content');
    revalidateTag('maintenance');
    revalidatePath('/', 'layout');
    return NextResponse.json({ ok: true });
  }

  const name = String(body.collection ?? '');
  if (!NAME_RE.test(name) || name.startsWith('system.')) return bad('اسم مجموعة غير صالح');

  try {
    await connectToDatabase();
    const coll = mongoose.connection.db!.collection(name);

    if (body.begin) {
      if (body.mode === 'replace') await coll.deleteMany({});
      return NextResponse.json({ ok: true });
    }

    if (!Array.isArray(body.docs)) return bad('لا توجد مستندات');
    if (body.docs.length > MAX_DOCS) return bad('عدد المستندات في الدفعة كبير');
    if (body.docs.length === 0) return NextResponse.json({ ok: true, upserted: 0, modified: 0, failed: 0 });

    const { EJSON } = mongoose.mongo.BSON;
    const docs = (body.docs as Record<string, unknown>[])
      .map((d) => EJSON.deserialize(d, { relaxed: true }) as Record<string, unknown>)
      .filter((d) => d && d._id !== undefined);

    const ops = docs.map((d) => ({
      replaceOne: { filter: { _id: d._id }, replacement: d, upsert: true },
    }));
    const skipped = (body.docs.length as number) - docs.length;

    try {
      const r = await coll.bulkWrite(ops as never[], { ordered: false });
      return NextResponse.json({
        ok: true,
        upserted: r.upsertedCount,
        modified: r.modifiedCount,
        failed: skipped,
      });
    } catch (err) {
      const e = err as { writeErrors?: unknown[]; result?: { upsertedCount?: number; modifiedCount?: number }; message?: string };
      const failedOps = Array.isArray(e.writeErrors) ? e.writeErrors.length : ops.length;
      return NextResponse.json({
        ok: true,
        upserted: e.result?.upsertedCount ?? 0,
        modified: e.result?.modifiedCount ?? 0,
        failed: failedOps + skipped,
        error: String(e.message ?? '').slice(0, 200),
      });
    }
  } catch (err) {
    console.error('[restore] error', err);
    return bad('فشلت الاستعادة: ' + String((err as Error).message).slice(0, 200), 500);
  }
}
