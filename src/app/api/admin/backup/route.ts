// ============================================================
// تنزيل نسخة احتياطية كاملة من قاعدة البيانات (للمدير الرئيسي فقط)
// ملف JSON Lines (سطر لكل مستند) بصيغة MongoDB Extended JSON، فتُحفظ الأنواع
// كما هي (ObjectId / Date / ...) وتعود كل البيانات في مكانها عند الاستعادة.
// يُبثّ البث تدريجيًا (stream) فلا يحمّل القاعدة كلها في الذاكرة.
//
// الصيغة:
//   {"_backup":{...}}                    ← ترويسة
//   {"_collection":"users"}              ← بداية مجموعة
//   {"c":"users","d":{...EJSON...}}      ← مستند
//   {"_end":true,"counts":{"users":N}}   ← خاتمة للتحقق من اكتمال الملف
// ============================================================

import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/mongodb';
import { isCurrentUserOwner } from '@/actions/site-content';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const CHUNK_DOCS = 200;
const CHUNK_BYTES = 512 * 1024;

export async function GET(req: Request) {
  if (!(await isCurrentUserOwner())) {
    return new Response('غير مصرح', { status: 403 });
  }

  try {
    await connectToDatabase();
  } catch {
    return new Response('تعذّر الاتصال بقاعدة البيانات', { status: 500 });
  }

  const db = mongoose.connection.db!;
  const { EJSON } = mongoose.mongo.BSON;

  const all = ((await db.listCollections({}, { nameOnly: true }).toArray()) as { name: string; type?: string }[])
    .filter((c) => !c.name.startsWith('system.') && (c.type ?? 'collection') === 'collection')
    .map((c) => c.name)
    .sort();

  const wantedParam = new URL(req.url).searchParams.get('collections');
  const wanted = wantedParam ? new Set(wantedParam.split(',').map((s) => s.trim()).filter(Boolean)) : null;
  const names = wanted ? all.filter((n) => wanted.has(n)) : all;
  if (names.length === 0) return new Response('لا توجد مجموعات للتصدير', { status: 400 });

  async function* generate(): AsyncGenerator<string> {
    const counts: Record<string, number> = {};
    yield (
      JSON.stringify({
        _backup: {
          format: 'abu-sufyan-backup',
          version: 1,
          createdAt: new Date().toISOString(),
          database: String(mongoose.connection.name),
          collections: names,
        },
      }) + '\n'
    );
    for (const name of names) {
      counts[name] = 0;
      yield JSON.stringify({ _collection: name }) + '\n';
      const cursor = db.collection(name).find({}, { batchSize: 500 });
      let buf = '';
      let n = 0;
      try {
        for await (const doc of cursor) {
          buf += `{"c":${JSON.stringify(name)},"d":${EJSON.stringify(doc, { relaxed: true })}}\n`;
          counts[name]++;
          n++;
          if (n >= CHUNK_DOCS || buf.length >= CHUNK_BYTES) {
            yield buf;
            buf = '';
            n = 0;
          }
        }
      } finally {
        await cursor.close().catch(() => {});
      }
      if (buf) yield buf;
    }
    yield JSON.stringify({ _end: true, counts }) + '\n';
  }

  const it = generate();
  const enc = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { value, done } = await it.next();
        if (done) controller.close();
        else controller.enqueue(enc.encode(value));
      } catch (err) {
        console.error('[backup] stream error', err);
        controller.error(err);
      }
    },
    async cancel() {
      await it.return(undefined);
    },
  });

  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  return new Response(stream, {
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Content-Disposition': `attachment; filename="abosofyan-backup-${stamp}.jsonl"`,
      'Cache-Control': 'no-store',
    },
  });
}
