'use server';

// ============================================================
// مساحة تخزين قاعدة البيانات — لوحة المدير
//  • نظرة عامة: الحجم المستخدم مقابل الحد، حجم كل مجموعة، منحنى النمو، تنبيهات ذكية
//  • إدارة الفهارس: الناقصة (من الكود) / المكرّرة / غير المستخدمة + إنشاء وحذف
//  • فحص سرعة القاعدة: زمن الاستجابة + خطة تنفيذ أهم الاستعلامات (IXSCAN مقابل COLLSCAN)
//  • أكبر المستندات في أي مجموعة
//  • تنظيف آمن للسجلات القديمة (معاينة ثم حذف على دفعات)
//  • ملفات Cloudinary: عرض كل الملفات + شارة «مستخدم / غير مستخدم» + حذف أي ملف
// كل دالة هنا للمدراء فقط.
// ============================================================

import mongoose from 'mongoose';
import { v2 as cloudinary } from 'cloudinary';
import { connectToDatabase } from '@/lib/mongodb';
import { isCurrentUserAdmin } from '@/actions/site-content';

import { ActivityLog } from '@/models/ActivityLog';
import { Article } from '@/models/Article';
import { ChatBlock } from '@/models/ChatBlock';
import { ChatHiddenMessage } from '@/models/ChatHiddenMessage';
import { ChatImageUsage } from '@/models/ChatImageUsage';
import { ChatReadState } from '@/models/ChatReadState';
import { ChatReport } from '@/models/ChatReport';
import { ConsultationPlan } from '@/models/ConsultationPlan';
import { Course } from '@/models/Course';
import { CourseFeedback } from '@/models/CourseFeedback';
import { DirectMessage } from '@/models/DirectMessage';
import { DiscountCode } from '@/models/DiscountCode';
import { Enrollment } from '@/models/Enrollment';
import { GameAccess } from '@/models/GameAccess';
import { GameScore } from '@/models/GameScore';
import { GroupMemberOverride } from '@/models/GroupMemberOverride';
import { GroupMessage } from '@/models/GroupMessage';
import { ImpersonationLog } from '@/models/ImpersonationLog';
import { InvitationCode } from '@/models/InvitationCode';
import { LessonComment } from '@/models/LessonComment';
import { LessonNote } from '@/models/LessonNote';
import { Message } from '@/models/Message';
import { PaymentOrder } from '@/models/PaymentOrder';
import { Track } from '@/models/Track';
import { PlatformFeedback } from '@/models/PlatformFeedback';
import { Progress } from '@/models/Progress';
import { Quiz } from '@/models/Quiz';
import { QuizResult } from '@/models/QuizResult';
import { Review } from '@/models/Review';
import { SiteContent } from '@/models/SiteContent';
import { StaffCommentSeen } from '@/models/StaffCommentSeen';
import { StorageSnapshot } from '@/models/StorageSnapshot';
import { User } from '@/models/User';

// ─────────────────────────────────────────────────────────────
// أنواع البيانات المُرجَعة للواجهة (كلها JSON بسيط)
// ─────────────────────────────────────────────────────────────
export interface CollectionStatDTO {
  name: string;
  count: number;
  /** حجم البيانات (بالبايت) */
  dataSize: number;
  /** الحجم الفعلي على القرص */
  storageSize: number;
  indexSize: number;
  avgObjSize: number;
  indexCount: number;
  /** نسبة هذه المجموعة من إجمالي (البيانات + الفهارس) */
  share: number;
}

export interface StorageAlertDTO {
  level: 'error' | 'warn' | 'info';
  text: string;
}

export interface GrowthPointDTO {
  date: string;
  used: number;
}

export interface DatabaseStatDTO {
  name: string;
  dataSize: number;
  storageSize: number;
  indexSize: number;
  objects: number;
  collections: number;
  /** قاعدة النظام (admin/local/config) — لا تُحتسب في الإجمالي */
  system: boolean;
  /** القاعدة التي يعمل عليها الموقع */
  current: boolean;
}

export interface StorageOverviewDTO {
  dbName: string;
  /** كل قواعد الـ Cluster (مثل Atlas) */
  databases: DatabaseStatDTO[];
  limitBytes: number;
  /** البيانات + الفهارس */
  usedBytes: number;
  usedPercent: number;
  dataSize: number;
  storageSize: number;
  indexSize: number;
  objects: number;
  collections: CollectionStatDTO[];
  growth: GrowthPointDTO[];
  growthBytesPerDay: number | null;
  daysUntilFull: number | null;
  alerts: StorageAlertDTO[];
  generatedAt: string;
}

export interface IndexInfoDTO {
  collection: string;
  name: string;
  keys: string;
  size: number;
  unique: boolean;
  ttlSeconds: number | null;
  partial: boolean;
  /** معرّف في الكود (Schema) — يُنشأ تلقائيًا عند «إنشاء الفهارس الناقصة» */
  declared: boolean;
  /** مغطّى بفهرس أطول يبدأ بنفس المفاتيح */
  redundantOf: string | null;
  /** عدد مرات استخدامه منذ آخر تشغيل للقاعدة (null = غير متاح) */
  ops: number | null;
  since: string | null;
  droppable: boolean;
}

export interface MissingIndexDTO {
  collection: string;
  keys: string;
  unique: boolean;
}

export interface IndexesReportDTO {
  indexes: IndexInfoDTO[];
  missing: MissingIndexDTO[];
  statsAvailable: boolean;
}

export interface QueryCheckDTO {
  key: string;
  label: string;
  stage: string;
  indexName: string | null;
  docsExamined: number;
  returned: number;
  ms: number;
  level: 'good' | 'warn' | 'bad';
  hasSort: boolean;
  advice: string;
}

export interface LatencyDTO {
  pingMs: number[];
  pingAvgMs: number;
  indexedReadMs: number;
  host: string;
  region: string | null;
  verdict: 'good' | 'warn' | 'bad';
  advice: string;
}

export interface LargestDocDTO {
  id: string;
  label: string;
  size: number;
}

export type StorageCleanupTaskId = 'activity_logs' | 'closed_reports' | 'unpaid_orders' | 'impersonation_logs';

export interface StorageCleanupPreviewDTO {
  count: number;
  estimatedBytes: number;
}

type Result<T> = { success: true; data: T } | { success: false; error: string };

// ─────────────────────────────────────────────────────────────
// سجل الموديلات (لإدارة الفهارس والتحقق من أسماء المجموعات)
// ─────────────────────────────────────────────────────────────
const MODELS: mongoose.Model<any>[] = [
  ActivityLog, Article, ChatBlock, ChatHiddenMessage, ChatImageUsage, ChatReadState, ChatReport,
  ConsultationPlan, Course, CourseFeedback, DirectMessage, DiscountCode, Enrollment, GameAccess,
  GameScore, GroupMemberOverride, GroupMessage, ImpersonationLog, InvitationCode, LessonComment,
  LessonNote, Message, PaymentOrder, PlatformFeedback, Progress, Quiz, QuizResult, Review,
  SiteContent, StaffCommentSeen, StorageSnapshot, User,
] as mongoose.Model<any>[];

const MODEL_BY_COLLECTION = new Map<string, mongoose.Model<any>>(MODELS.map((m) => [m.collection.name, m]));

async function requireAdmin(): Promise<boolean> {
  return isCurrentUserAdmin();
}

const UNAUTHORIZED = { success: false as const, error: 'غير مصرح' };

function getDb(): any {
  const db = mongoose.connection.db;
  if (!db) throw new Error('لا يوجد اتصال بقاعدة البيانات');
  return db;
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

// ─────────────────────────────────────────────────────────────
// قراءة إحصاءات مجموعة واحدة (مع بدائل لو الأمر غير مدعوم في الخطة المجانية)
// ─────────────────────────────────────────────────────────────
interface RawCollStats {
  count: number;
  size: number;
  storageSize: number;
  totalIndexSize: number;
  avgObjSize: number;
  indexSizes: Record<string, number>;
  nindexes: number;
  available: boolean;
}

async function readCollStats(db: any, name: string): Promise<RawCollStats> {
  const shape = (s: any): RawCollStats => ({
    count: Number(s?.count ?? 0),
    size: Number(s?.size ?? 0),
    storageSize: Number(s?.storageSize ?? 0),
    totalIndexSize: Number(s?.totalIndexSize ?? 0),
    avgObjSize: Number(s?.avgObjSize ?? 0),
    indexSizes: (s?.indexSizes as Record<string, number>) ?? {},
    nindexes: Number(s?.nindexes ?? 0),
    available: true,
  });
  try {
    const r = await db.collection(name).aggregate([{ $collStats: { storageStats: {} } }]).toArray();
    if (r[0]?.storageStats) return shape(r[0].storageStats);
  } catch {
    /* نجرّب الأمر القديم */
  }
  try {
    return shape(await db.command({ collStats: name }));
  } catch {
    /* نكتفي بالعدّ */
  }
  let count = 0;
  try {
    count = await db.collection(name).estimatedDocumentCount();
  } catch {
    /* تجاهل */
  }
  return { count, size: 0, storageSize: 0, totalIndexSize: 0, avgObjSize: 0, indexSizes: {}, nindexes: 0, available: false };
}

async function listCollectionNames(db: any): Promise<string[]> {
  const cols = (await db.listCollections({}, { nameOnly: true }).toArray()) as { name: string; type?: string }[];
  return cols
    .filter((c) => !c.name.startsWith('system.') && (c.type ?? 'collection') === 'collection')
    .map((c) => c.name);
}

async function gatherStats(db: any): Promise<{ name: string; s: RawCollStats }[]> {
  const names = await listCollectionNames(db);
  return Promise.all(names.map(async (name) => ({ name, s: await readCollStats(db, name) })));
}


const SYSTEM_DBS = new Set(['admin', 'local', 'config']);

/** إحصاءات كل قواعد الـ Cluster (كما يحسبها Atlas) — لو لا توجد صلاحية نكتفي بالقاعدة الحالية */
async function gatherDatabases(db: any): Promise<DatabaseStatDTO[]> {
  const current = String(mongoose.connection.name);
  let names: string[] = [];
  try {
    const r = await db.admin().listDatabases({ nameOnly: true });
    names = (r?.databases ?? []).map((d: { name: string }) => d.name);
  } catch {
    names = [];
  }
  if (!names.includes(current)) names.unshift(current);

  const out = await Promise.all(
    names.map(async (name): Promise<DatabaseStatDTO> => {
      const system = SYSTEM_DBS.has(name);
      try {
        const st = await mongoose.connection.useDb(name, { useCache: true }).db!.command({ dbStats: 1 });
        return {
          name,
          dataSize: Number(st.dataSize ?? 0),
          storageSize: Number(st.storageSize ?? 0),
          indexSize: Number(st.indexSize ?? 0),
          objects: Number(st.objects ?? 0),
          collections: Number(st.collections ?? 0),
          system,
          current: name === current,
        };
      } catch {
        return { name, dataSize: 0, storageSize: 0, indexSize: 0, objects: 0, collections: 0, system, current: name === current };
      }
    })
  );
  return out.sort((a, b) => b.dataSize + b.indexSize - (a.dataSize + a.indexSize));
}

// ─────────────────────────────────────────────────────────────
// 1) النظرة العامة
// ─────────────────────────────────────────────────────────────
export async function getStorageOverview(): Promise<Result<StorageOverviewDTO>> {
  if (!(await requireAdmin())) return UNAUTHORIZED;
  try {
    await connectToDatabase();
    const db = getDb();
    const all = await gatherStats(db);

    const limitMb = Number(process.env.MONGODB_STORAGE_LIMIT_MB);
    const limitBytes = (Number.isFinite(limitMb) && limitMb > 0 ? limitMb : 512) * 1024 * 1024;

    // الإجمالي لكل قواعد الـ Cluster (غير النظام) ليطابق Atlas
    const databases = await gatherDatabases(db);
    const counted = databases.filter((d) => !d.system);
    const dataSize = counted.reduce((a, d) => a + d.dataSize, 0);
    const storageSize = counted.reduce((a, d) => a + d.storageSize, 0);
    const indexSize = counted.reduce((a, d) => a + d.indexSize, 0);
    const objects = counted.reduce((a, d) => a + d.objects, 0);
    const usedBytes = dataSize + indexSize;
    // نسبة كل مجموعة تُحسب من إجمالي القاعدة الحالية
    const dbTotal = Math.max(1, all.reduce((a, c) => a + c.s.size + c.s.totalIndexSize, 0));
    const totalForShare = dbTotal;

    const collections: CollectionStatDTO[] = all
      .map(({ name, s }) => ({
        name,
        count: s.count,
        dataSize: s.size,
        storageSize: s.storageSize,
        indexSize: s.totalIndexSize,
        avgObjSize: s.avgObjSize,
        indexCount: s.nindexes,
        share: ((s.size + s.totalIndexSize) / totalForShare) * 100,
      }))
      .sort((a, b) => b.dataSize + b.indexSize - (a.dataSize + a.indexSize));

    // لقطة اليوم (مرة واحدة يوميًا، تُحدَّث كلما فُتحت الصفحة)
    try {
      await StorageSnapshot.updateOne(
        { date: todayKey() },
        {
          $set: {
            dataSize,
            storageSize,
            indexSize,
            objects,
            collections: collections.slice(0, 40).map((c) => ({ name: c.name, size: c.dataSize + c.indexSize, count: c.count })),
          },
          $setOnInsert: { createdAt: new Date() },
        },
        { upsert: true }
      );
    } catch (e) {
      console.error('[getStorageOverview] snapshot error:', e);
    }

    const snaps = await StorageSnapshot.find({})
      .sort({ date: -1 })
      .limit(60)
      .select('date dataSize indexSize')
      .lean<{ date: string; dataSize: number; indexSize: number }[]>();
    const growth: GrowthPointDTO[] = snaps.reverse().map((s) => ({ date: s.date, used: s.dataSize + s.indexSize }));

    let growthBytesPerDay: number | null = null;
    let daysUntilFull: number | null = null;
    if (growth.length >= 2) {
      const first = growth[0];
      const last = growth[growth.length - 1];
      const days = Math.max(1, (new Date(last.date).getTime() - new Date(first.date).getTime()) / 86400000);
      growthBytesPerDay = (last.used - first.used) / days;
      if (growthBytesPerDay > 0) daysUntilFull = Math.max(0, Math.floor((limitBytes - usedBytes) / growthBytesPerDay));
    }

    // تنبيهات ذكية
    const usedPercent = (usedBytes / limitBytes) * 100;
    const alerts: StorageAlertDTO[] = [];
    if (usedPercent >= 90) alerts.push({ level: 'error', text: `المساحة المستخدمة ${usedPercent.toFixed(0)}% من الحد — نظّف السجلات القديمة أو ارفع الخطة قبل أن يتوقف الحفظ.` });
    else if (usedPercent >= 75) alerts.push({ level: 'warn', text: `المساحة المستخدمة ${usedPercent.toFixed(0)}% من الحد — يُفضَّل البدء بالتنظيف.` });
    if (daysUntilFull !== null && daysUntilFull <= 60) alerts.push({ level: daysUntilFull <= 14 ? 'error' : 'warn', text: `بمعدل النمو الحالي ستمتلئ المساحة خلال نحو ${daysUntilFull} يومًا.` });
    const top = collections[0];
    if (top && top.share >= 40 && top.dataSize + top.indexSize > 20 * 1024 * 1024) alerts.push({ level: 'info', text: `مجموعة «${top.name}» تستهلك ${top.share.toFixed(0)}% من المساحة — راجع إمكانية حذف قديمها.` });
    if (indexSize > dataSize && indexSize > 10 * 1024 * 1024) alerts.push({ level: 'info', text: 'حجم الفهارس أكبر من حجم البيانات — راجع تبويب «الفهارس» لحذف المكرر وغير المستخدم.' });
    if (all.some((c) => !c.s.available)) alerts.push({ level: 'info', text: 'الخطة الحالية لا تعرض أحجام بعض المجموعات، فالأرقام تقريبية.' });

    return {
      success: true,
      data: {
        dbName: mongoose.connection.name,
        databases,
        limitBytes,
        usedBytes,
        usedPercent,
        dataSize,
        storageSize,
        indexSize,
        objects,
        collections,
        growth,
        growthBytesPerDay,
        daysUntilFull,
        alerts,
        generatedAt: new Date().toISOString(),
      },
    };
  } catch (e) {
    console.error('[getStorageOverview] Error:', e);
    return { success: false, error: 'تعذّر قراءة إحصاءات القاعدة' };
  }
}

// ─────────────────────────────────────────────────────────────
// 2) إدارة الفهارس
// ─────────────────────────────────────────────────────────────
function keySig(key: Record<string, unknown>): string {
  return Object.entries(key)
    .map(([k, v]) => `${k}:${v}`)
    .join(',');
}

function keyLabel(key: Record<string, unknown>): string {
  return Object.entries(key)
    .map(([k, v]) => `${k} ${v === -1 ? '↓' : v === 1 ? '↑' : String(v)}`)
    .join(' + ');
}

function declaredIndexes(model: mongoose.Model<any>): { sig: string; keys: string; unique: boolean }[] {
  return (model.schema.indexes() as [Record<string, unknown>, Record<string, any>][]).map(([fields, opts]) => ({
    sig: keySig(fields),
    keys: keyLabel(fields),
    unique: !!opts?.unique,
  }));
}

async function buildIndexesReport(db: any): Promise<IndexesReportDTO> {
  const names = await listCollectionNames(db);
  const stats = new Map((await Promise.all(names.map(async (n) => [n, await readCollStats(db, n)] as const))));
  const indexes: IndexInfoDTO[] = [];
  const missing: MissingIndexDTO[] = [];
  let statsAvailable = true;

  const collectionsToCheck = Array.from(new Set([...names, ...Array.from(MODEL_BY_COLLECTION.keys())]));

  for (const col of collectionsToCheck) {
    let actual: any[] = [];
    try {
      actual = await db.collection(col).listIndexes().toArray();
    } catch {
      actual = []; // المجموعة غير موجودة بعد
    }

    let usage = new Map<string, { ops: number; since: string | null }>();
    try {
      const rows = await db.collection(col).aggregate([{ $indexStats: {} }]).toArray();
      usage = new Map(
        rows.map(
          (r: any) =>
            [r.name as string, { ops: Number(r.accesses?.ops ?? 0), since: r.accesses?.since ? new Date(r.accesses.since).toISOString() : null }] as [
              string,
              { ops: number; since: string | null },
            ]
        )
      );
    } catch {
      if (actual.length) statsAvailable = false;
    }

    const model = MODEL_BY_COLLECTION.get(col);
    const declared = model ? declaredIndexes(model) : [];
    const declaredSigs = new Set(declared.map((d) => d.sig));
    const actualSigs = new Set(actual.map((i) => keySig(i.key)));
    const sizes = stats.get(col)?.indexSizes ?? {};

    for (const d of declared) {
      if (!actualSigs.has(d.sig)) missing.push({ collection: col, keys: d.keys, unique: d.unique });
    }

    for (const idx of actual) {
      const sig = keySig(idx.key);
      const isId = idx.name === '_id_';
      const ttl = typeof idx.expireAfterSeconds === 'number' ? idx.expireAfterSeconds : null;
      const isText = Object.values(idx.key).some((v) => v === 'text');
      let redundantOf: string | null = null;
      if (!isId && !idx.unique && ttl === null && !idx.partialFilterExpression && !isText) {
        const longer = actual.find(
          (o) => o.name !== idx.name && !o.partialFilterExpression && sig !== keySig(o.key) && keySig(o.key).startsWith(sig + ',')
        );
        if (longer) redundantOf = keyLabel(longer.key);
      }
      const isDeclared = declaredSigs.has(sig);
      indexes.push({
        collection: col,
        name: idx.name,
        keys: keyLabel(idx.key),
        size: Number(sizes[idx.name] ?? 0),
        unique: !!idx.unique,
        ttlSeconds: ttl,
        partial: !!idx.partialFilterExpression,
        declared: isId ? true : isDeclared,
        redundantOf,
        ops: usage.has(idx.name) ? usage.get(idx.name)!.ops : null,
        since: usage.get(idx.name)?.since ?? null,
        droppable: !isId && !idx.unique && ttl === null && !isDeclared,
      });
    }
  }

  indexes.sort((a, b) => b.size - a.size);
  return { indexes, missing, statsAvailable };
}

export async function getIndexesReport(): Promise<Result<IndexesReportDTO>> {
  if (!(await requireAdmin())) return UNAUTHORIZED;
  try {
    await connectToDatabase();
    return { success: true, data: await buildIndexesReport(getDb()) };
  } catch (e) {
    console.error('[getIndexesReport] Error:', e);
    return { success: false, error: 'تعذّر قراءة الفهارس' };
  }
}

/** ينشئ الفهارس المعرّفة في الكود والناقصة في القاعدة (لا يحذف شيئًا أبدًا) */
export async function createMissingIndexes(): Promise<Result<{ created: number; failed: { collection: string; error: string }[] }>> {
  if (!(await requireAdmin())) return UNAUTHORIZED;
  try {
    await connectToDatabase();
    const db = getDb();
    const before = await buildIndexesReport(db);
    const targets = Array.from(new Set(before.missing.map((m) => m.collection)));
    const failed: { collection: string; error: string }[] = [];

    for (const col of targets) {
      const model = MODEL_BY_COLLECTION.get(col);
      if (!model) continue;
      try {
        await model.createCollection().catch(() => undefined); // موجودة مسبقًا = لا مشكلة
        await model.createIndexes();
      } catch (e) {
        failed.push({ collection: col, error: String((e as Error).message || e).slice(0, 240) });
      }
    }

    const after = await buildIndexesReport(db);
    return { success: true, data: { created: Math.max(0, before.missing.length - after.missing.length), failed } };
  } catch (e) {
    console.error('[createMissingIndexes] Error:', e);
    return { success: false, error: 'تعذّر إنشاء الفهارس' };
  }
}

/** حذف فهرس قديم غير معرّف في الكود (لا يُسمح بحذف _id أو الفريد أو TTL أو المعرّف في الكود) */
export async function dropIndex(collection: string, indexName: string): Promise<Result<true>> {
  if (!(await requireAdmin())) return UNAUTHORIZED;
  if (typeof collection !== 'string' || typeof indexName !== 'string') return { success: false, error: 'بيانات غير صالحة' };
  try {
    await connectToDatabase();
    const db = getDb();
    const report = await buildIndexesReport(db);
    const target = report.indexes.find((i) => i.collection === collection && i.name === indexName);
    if (!target) return { success: false, error: 'الفهرس غير موجود' };
    if (!target.droppable) return { success: false, error: 'هذا الفهرس محمي ولا يمكن حذفه من هنا' };
    await db.collection(collection).dropIndex(indexName);
    return { success: true, data: true };
  } catch (e) {
    console.error('[dropIndex] Error:', e);
    return { success: false, error: 'تعذّر حذف الفهرس' };
  }
}

// ─────────────────────────────────────────────────────────────
// 3) فحص السرعة: زمن الاستجابة + خطط تنفيذ الاستعلامات الحرجة
// ─────────────────────────────────────────────────────────────
export async function runLatencyTest(): Promise<Result<LatencyDTO>> {
  if (!(await requireAdmin())) return UNAUTHORIZED;
  try {
    await connectToDatabase();
    const db = getDb();
    const pingMs: number[] = [];
    for (let i = 0; i < 4; i++) {
      const t = performance.now();
      await db.command({ ping: 1 });
      pingMs.push(Math.round(performance.now() - t));
    }
    const warmPings = pingMs.slice(1); // أول نداء قد يحمل تكلفة فتح الاتصال
    const pingAvgMs = Math.round(warmPings.reduce((a, b) => a + b, 0) / warmPings.length);

    const t2 = performance.now();
    await User.findOne({ email: '__latency_probe__@example.invalid' }).select('_id').lean();
    const indexedReadMs = Math.round(performance.now() - t2);

    const verdict: LatencyDTO['verdict'] = pingAvgMs <= 40 ? 'good' : pingAvgMs <= 120 ? 'warn' : 'bad';
    const advice =
      verdict === 'good'
        ? 'زمن الاستجابة ممتاز — البطء (إن وُجد) ليس من بُعد القاعدة.'
        : 'البعد الجغرافي بين سيرفر الموقع وقاعدة البيانات مرتفع، وكل استعلام يدفع هذا الزمن. اجعل منطقة Vercel Functions (Settings ← Functions ← Region) هي نفس منطقة مجموعة MongoDB Atlas (أو أقرب منطقة لها).';

    return {
      success: true,
      data: {
        pingMs,
        pingAvgMs,
        indexedReadMs,
        host: mongoose.connection.host || '—',
        region: process.env.VERCEL_REGION || null,
        verdict,
        advice,
      },
    };
  } catch (e) {
    console.error('[runLatencyTest] Error:', e);
    return { success: false, error: 'تعذّر اختبار الاتصال' };
  }
}

function collectPlan(plan: any, out: { stages: string[]; indexes: string[] }) {
  if (!plan || typeof plan !== 'object') return;
  if (typeof plan.stage === 'string') out.stages.push(plan.stage);
  if (typeof plan.indexName === 'string') out.indexes.push(plan.indexName);
  if (plan.inputStage) collectPlan(plan.inputStage, out);
  if (plan.queryPlan) collectPlan(plan.queryPlan, out);
  if (Array.isArray(plan.inputStages)) plan.inputStages.forEach((p: any) => collectPlan(p, out));
}

interface HotQuery {
  key: string;
  label: string;
  build: () => any;
  fix: string;
}

function hotQueries(): HotQuery[] {
  const sixMonthsAgo = new Date(Date.now() - 180 * 86400000);
  const fiveMinAgo = new Date(Date.now() - 5 * 60000);
  return [
    { key: 'unread_trainer', label: 'رسائل الطلاب غير المقروءة (شارة المدرب — كل 30-45 ثانية)', build: () => Message.find({ senderRole: 'student', readByAdmin: false, deleted: { $ne: true } }), fix: 'أنشئ الفهارس الناقصة (فهرس الرسائل غير المقروءة).' },
    { key: 'last_by_student', label: 'آخر رسالة لكل طالب (صندوق المدرب)', build: () => Message.find({}).sort({ studentId: 1, createdAt: -1 }).limit(50), fix: 'أنشئ الفهارس الناقصة (studentId + createdAt).' },
    { key: 'unread_dm', label: 'الرسائل الخاصة غير المقروءة', build: () => DirectMessage.find({ recipientId: '000000000000000000000000', readAt: { $exists: false }, deleted: { $ne: true } }), fix: 'تأكد من وجود فهرس recipientId + readAt.' },
    { key: 'unread_group', label: 'رسائل الجروبات الجديدة', build: () => GroupMessage.find({ courseId: '000000000000000000000000', createdAt: { $gt: new Date(0) }, senderId: { $ne: 'x' }, deleted: { $ne: true } }), fix: 'تأكد من وجود فهرس courseId + createdAt.' },
    { key: 'admin_role', label: 'فحص صلاحية المدير/المشرف (role)', build: () => User.find({ role: 'manager' }), fix: 'أنشئ الفهارس الناقصة (User.role).' },
    { key: 'online_users', label: 'المتصلون الآن (lastSeenAt)', build: () => User.find({ lastSeenAt: { $gte: fiveMinAgo } }), fix: 'أنشئ الفهارس الناقصة (User.lastSeenAt).' },
    { key: 'enroll_course', label: 'طلاب دورة معيّنة', build: () => Enrollment.find({ courseId: '000000000000000000000000' }), fix: 'أنشئ الفهارس الناقصة (Enrollment.courseId).' },
    { key: 'enroll_recent', label: 'تسجيلات آخر 6 شهور (رسوم لوحة القيادة)', build: () => Enrollment.find({ createdAt: { $gte: sixMonthsAgo } }), fix: 'أنشئ الفهارس الناقصة (Enrollment.createdAt).' },
    { key: 'progress_course', label: 'تقدّم طلاب دورة معيّنة', build: () => Progress.find({ courseId: '000000000000000000000000' }), fix: 'أنشئ الفهارس الناقصة (Progress.courseId).' },
    { key: 'orders_status', label: 'الطلبات حسب الحالة', build: () => PaymentOrder.find({ status: 'pending' }).sort({ createdAt: -1 }), fix: 'تأكد من وجود فهرس status + createdAt.' },
    { key: 'lesson_comments', label: 'تعليقات درس', build: () => LessonComment.find({ courseId: 'x', lessonId: 'y' }).sort({ createdAt: -1 }), fix: 'تأكد من وجود فهرس courseId + lessonId + createdAt.' },
  ];
}

export async function runQueryDiagnostics(): Promise<Result<QueryCheckDTO[]>> {
  if (!(await requireAdmin())) return UNAUTHORIZED;
  try {
    await connectToDatabase();
    const results: QueryCheckDTO[] = [];
    for (const q of hotQueries()) {
      try {
        const exp: any = await q.build().explain('executionStats');
        const out = { stages: [] as string[], indexes: [] as string[] };
        collectPlan(exp?.queryPlanner?.winningPlan, out);
        const es = exp?.executionStats ?? {};
        const docs = Number(es.totalDocsExamined ?? 0);
        const returned = Number(es.nReturned ?? 0);
        const isColl = out.stages.includes('COLLSCAN');
        const hasSort = out.stages.some((s) => s === 'SORT' || s === 'SORT_KEY_GENERATOR');
        const stage = isColl ? 'COLLSCAN' : out.stages.includes('IXSCAN') ? 'IXSCAN' : out.stages[out.stages.length - 1] || '—';

        let level: QueryCheckDTO['level'] = 'good';
        if (isColl) level = docs > 1000 ? 'bad' : 'warn';
        else if (docs > 1000 && docs > returned * 50) level = 'warn';
        if (hasSort && docs > 1000) level = level === 'bad' ? 'bad' : 'warn';

        results.push({
          key: q.key,
          label: q.label,
          stage,
          indexName: out.indexes[0] ?? null,
          docsExamined: docs,
          returned,
          ms: Number(es.executionTimeMillis ?? 0),
          level,
          hasSort,
          advice: level === 'good' ? 'سليم' : q.fix,
        });
      } catch (e) {
        results.push({ key: q.key, label: q.label, stage: 'خطأ', indexName: null, docsExamined: 0, returned: 0, ms: 0, level: 'warn', hasSort: false, advice: String((e as Error).message || e).slice(0, 120) });
      }
    }
    return { success: true, data: results };
  } catch (e) {
    console.error('[runQueryDiagnostics] Error:', e);
    return { success: false, error: 'تعذّر فحص الاستعلامات' };
  }
}

// ─────────────────────────────────────────────────────────────
// 4) أكبر المستندات في مجموعة
// ─────────────────────────────────────────────────────────────
export async function getLargestDocuments(collection: string): Promise<Result<LargestDocDTO[]>> {
  if (!(await requireAdmin())) return UNAUTHORIZED;
  if (typeof collection !== 'string') return { success: false, error: 'اسم غير صالح' };
  try {
    await connectToDatabase();
    const db = getDb();
    // لا نقبل إلا أسماء مجموعات موجودة فعلًا (يمنع أي حقن)
    const names = await listCollectionNames(db);
    if (!names.includes(collection)) return { success: false, error: 'المجموعة غير موجودة' };

    const rows = await db
      .collection(collection)
      .aggregate(
        [
          {
            $project: {
              size: { $bsonSize: '$$ROOT' },
              label: { $ifNull: ['$title', { $ifNull: ['$name', { $ifNull: ['$email', { $ifNull: ['$slug', { $ifNull: ['$senderName', '$studentId'] }] }] }] }] },
            },
          },
          { $sort: { size: -1 } },
          { $limit: 8 },
        ],
        { allowDiskUse: true }
      )
      .toArray();

    return {
      success: true,
      data: rows.map((r: any) => ({ id: String(r._id), label: typeof r.label === 'string' ? r.label.slice(0, 80) : '—', size: Number(r.size ?? 0) })),
    };
  } catch (e) {
    console.error('[getLargestDocuments] Error:', e);
    return { success: false, error: 'تعذّر قراءة المستندات (قد لا تدعم الخطة هذا الأمر)' };
  }
}

// ─────────────────────────────────────────────────────────────
// 5) التنظيف الآمن للسجلات القديمة
// ─────────────────────────────────────────────────────────────
const CLEANUP: Record<StorageCleanupTaskId, { model: mongoose.Model<any>; minDays: number; filter: (cut: Date) => Record<string, unknown> }> = {
  activity_logs: { model: ActivityLog as mongoose.Model<any>, minDays: 60, filter: (cut) => ({ createdAt: { $lt: cut } }) },
  closed_reports: { model: ChatReport as mongoose.Model<any>, minDays: 14, filter: (cut) => ({ status: { $in: ['resolved', 'dismissed'] }, createdAt: { $lt: cut } }) },
  unpaid_orders: { model: PaymentOrder as mongoose.Model<any>, minDays: 7, filter: (cut) => ({ status: { $in: ['pending', 'failed'] }, fulfilled: { $ne: true }, createdAt: { $lt: cut } }) },
  impersonation_logs: { model: ImpersonationLog as mongoose.Model<any>, minDays: 30, filter: (cut) => ({ endedAt: { $exists: true }, startedAt: { $lt: cut } }) },
};

function parseCleanup(task: StorageCleanupTaskId, days: number) {
  const def = CLEANUP[task];
  if (!def) return { error: 'نوع التنظيف غير صالح' as const };
  if (!Number.isInteger(days) || days < def.minDays || days > 3650) {
    return { error: `المدة يجب أن تكون بين ${def.minDays} و3650 يومًا` as const };
  }
  return { def, cut: new Date(Date.now() - days * 86400000) };
}

export async function previewStorageCleanup(task: StorageCleanupTaskId, days: number): Promise<Result<StorageCleanupPreviewDTO>> {
  if (!(await requireAdmin())) return UNAUTHORIZED;
  const p = parseCleanup(task, days);
  if ('error' in p) return { success: false, error: p.error as string };
  try {
    await connectToDatabase();
    const count = await p.def.model.countDocuments(p.def.filter(p.cut));
    const stats = await readCollStats(getDb(), p.def.model.collection.name);
    return { success: true, data: { count, estimatedBytes: Math.round(count * stats.avgObjSize) } };
  } catch (e) {
    console.error('[previewStorageCleanup] Error:', e);
    return { success: false, error: 'تعذّرت المعاينة' };
  }
}

/** يحذف على دفعات ضمن مهلة آمنة. أعد النداء حتى تصبح done=true */
export async function runStorageCleanup(task: StorageCleanupTaskId, days: number): Promise<Result<{ deleted: number; done: boolean }>> {
  if (!(await requireAdmin())) return UNAUTHORIZED;
  const p = parseCleanup(task, days);
  if ('error' in p) return { success: false, error: p.error as string };
  try {
    await connectToDatabase();
    const filter = p.def.filter(p.cut);
    const started = Date.now();
    let deleted = 0;
    let done = false;
    while (Date.now() - started < 6000) {
      const ids = await p.def.model.find(filter).select('_id').limit(1500).lean<{ _id: unknown }[]>();
      if (ids.length === 0) {
        done = true;
        break;
      }
      const res = await p.def.model.deleteMany({ _id: { $in: ids.map((d) => d._id) } });
      deleted += res.deletedCount ?? 0;
      if (ids.length < 1500) {
        done = true;
        break;
      }
    }
    return { success: true, data: { deleted, done } };
  } catch (e) {
    console.error('[runStorageCleanup] Error:', e);
    return { success: false, error: 'تعذّر الحذف' };
  }
}

// ─────────────────────────────────────────────────────────────
// 6) ملفات Cloudinary: عرض + شارة «مستخدم / غير مستخدم» + حذف
//    الملف «مستخدم» = رابطه مذكور في أي مكان من قاعدة البيانات
//    (دورة، مسار، مقال، صورة مستخدم، محتوى الموقع، مرفقات الدردشة...)
// ─────────────────────────────────────────────────────────────
export type StorageFileKind = 'image' | 'audio' | 'video' | 'pdf' | 'file';
type CloudResourceType = 'image' | 'video' | 'raw';

export interface StorageFileDTO {
  /** المفتاح الفريد: resourceType/publicId */
  key: string;
  publicId: string;
  resourceType: CloudResourceType;
  kind: StorageFileKind;
  name: string;
  folder: string;
  format: string;
  bytes: number;
  createdAt: string;
  url: string;
  width: number | null;
  height: number | null;
  used: boolean;
  /** أين يُستخدم الملف (تسميات مختصرة مع عدد مرات الذكر) */
  usedIn: { label: string; count: number }[];
}

export interface StorageFilesReportDTO {
  files: StorageFileDTO[];
  /** وصلنا للحد الأقصى للعرض ولم تُجلب كل الملفات */
  truncated: boolean;
  /** إجمالي ما تحسبه Cloudinary على الحساب (بايت) إن توفّر */
  cloudUsageBytes: number | null;
  generatedAt: string;
}

const CLOUD_RESOURCE_TYPES: CloudResourceType[] = ['image', 'video', 'raw'];
const FILES_MAX_PAGES_PER_TYPE = 6; // 6 × 500 = 3000 ملف لكل نوع
const AUDIO_EXTS = new Set(['webm', 'ogg', 'mp3', 'm4a', 'wav', 'aac', 'opus', 'weba']);
const CLOUD_HOST_RE = /res\.cloudinary\.com/;

function configureCloudinary(): boolean {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) return false;
  cloudinary.config({ cloud_name: CLOUDINARY_CLOUD_NAME, api_key: CLOUDINARY_API_KEY, api_secret: CLOUDINARY_API_SECRET, secure: true });
  return true;
}

function cloudErrorMessage(e: unknown): string {
  const anyE = e as { error?: { message?: string }; message?: string };
  return String(anyE?.error?.message || anyE?.message || e).slice(0, 200);
}

/** يحوّل رابط/جزء رابط Cloudinary إلى مفتاح موحّد resourceType/publicId (يتجاوز التحويلات ورقم الإصدار) */
function toRefKey(resourceType: string, rest: string): string | null {
  const segs = rest.split(/[?#]/)[0].split('/').filter(Boolean);
  const vIdx = segs.findIndex((x) => /^v\d+$/.test(x));
  let parts: string[];
  if (vIdx >= 0) parts = segs.slice(vIdx + 1);
  else {
    let i = 0;
    while (i < segs.length - 1 && segs[i].includes(',')) i++;
    parts = segs.slice(i);
  }
  if (parts.length === 0) return null;
  let id = parts.join('/');
  try {
    id = decodeURIComponent(id);
  } catch {
    /* نبقيه كما هو */
  }
  if (resourceType !== 'raw') id = id.replace(/\.[^/.]+$/, '');
  return id ? `${resourceType}/${id}` : null;
}

const CLOUD_URL_SRC = 'https?:\\/\\/res\\.cloudinary\\.com\\/[^/\\s"\'<>)\\\\]+\\/(image|video|raw)\\/upload\\/([^\\s"\'<>)\\\\]+)';

/** يمشي داخل أي قيمة (نص/مصفوفة/كائن) ويجمع كل روابط Cloudinary */
function collectRefs(value: unknown, out: Set<string>, depth = 0): void {
  if (value == null || depth > 12) return;
  if (typeof value === 'string') {
    if (value.length < 25 || !CLOUD_HOST_RE.test(value)) return;
    const re = new RegExp(CLOUD_URL_SRC, 'g');
    let m: RegExpExecArray | null;
    while ((m = re.exec(value))) {
      const k = toRefKey(m[1], m[2]);
      if (k) out.add(k);
    }
    return;
  }
  if (Array.isArray(value)) {
    for (const v of value) collectRefs(v, out, depth + 1);
    return;
  }
  if (typeof value === 'object') {
    if (value instanceof Date || (value as { _bsontype?: string })._bsontype) return;
    for (const v of Object.values(value as Record<string, unknown>)) collectRefs(v, out, depth + 1);
  }
}

interface RefSource {
  model: mongoose.Model<any>;
  label: string | ((doc: any) => string);
  filter?: Record<string, unknown>;
  projection?: Record<string, 1>;
}

/** المصادر التي قد تحتوي روابط ملفات. المصادر الكبيرة تُفلتر بحقل الرابط فقط لتقليل القراءة. */
function fileSources(): RefSource[] {
  const withUrl = (field: string) => ({ [field]: CLOUD_HOST_RE });
  return [
    { model: Course as mongoose.Model<any>, label: (d) => `دورة: ${String(d.title ?? '').slice(0, 50)}` },
    { model: Track as mongoose.Model<any>, label: (d) => `مسار: ${String(d.title ?? '').slice(0, 50)}` },
    { model: Article as mongoose.Model<any>, label: (d) => `مقال: ${String(d.title ?? '').slice(0, 50)}` },
    { model: SiteContent as mongoose.Model<any>, label: 'محتوى الموقع' },
    { model: ConsultationPlan as mongoose.Model<any>, label: 'باقات الاستشارات' },
    { model: Quiz as mongoose.Model<any>, label: 'الاختبارات' },
    { model: Review as mongoose.Model<any>, label: 'التقييمات' },
    { model: PlatformFeedback as mongoose.Model<any>, label: 'آراء المنصة' },
    { model: CourseFeedback as mongoose.Model<any>, label: 'آراء الدورات' },
    { model: User as mongoose.Model<any>, label: 'صور المستخدمين', filter: withUrl('avatar'), projection: { avatar: 1 } },
    { model: GameScore as mongoose.Model<any>, label: 'لوحة الألعاب', filter: withUrl('avatar'), projection: { avatar: 1 } },
    { model: LessonComment as mongoose.Model<any>, label: 'تعليقات الدروس', filter: withUrl('userAvatar'), projection: { userAvatar: 1 } },
    { model: Message as mongoose.Model<any>, label: 'رسائل المدرب', filter: withUrl('attachmentUrl'), projection: { attachmentUrl: 1 } },
    { model: GroupMessage as mongoose.Model<any>, label: 'رسائل الجروبات', filter: withUrl('attachmentUrl'), projection: { attachmentUrl: 1 } },
    { model: DirectMessage as mongoose.Model<any>, label: 'الرسائل الخاصة', filter: withUrl('attachmentUrl'), projection: { attachmentUrl: 1 } },
    { model: ChatReport as mongoose.Model<any>, label: 'بلاغات الدردشة', filter: withUrl('snapshotAttachmentUrl'), projection: { snapshotAttachmentUrl: 1 } },
  ];
}

/** خريطة: مفتاح الملف ← (تسمية المصدر ← عدد مرات الذكر) */
async function buildUsageMap(): Promise<Map<string, Map<string, number>>> {
  const usage = new Map<string, Map<string, number>>();
  for (const src of fileSources()) {
    try {
      let q = src.model.find(src.filter ?? {});
      if (src.projection) q = q.select(src.projection);
      const cursor = q.lean().cursor();
      for await (const doc of cursor) {
        const refs = new Set<string>();
        collectRefs(doc, refs);
        if (refs.size === 0) continue;
        const label = typeof src.label === 'function' ? src.label(doc) : src.label;
        refs.forEach((key) => {
          const byLabel = usage.get(key) ?? new Map<string, number>();
          byLabel.set(label, (byLabel.get(label) ?? 0) + 1);
          usage.set(key, byLabel);
        });
      }
    } catch (e) {
      console.error('[getStorageFiles] scan failed for', src.model.modelName, e);
    }
  }
  return usage;
}

async function listCloudResources(resourceType: CloudResourceType): Promise<{ items: any[]; truncated: boolean }> {
  const items: any[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < FILES_MAX_PAGES_PER_TYPE; page++) {
    const res: any = await cloudinary.api.resources({
      resource_type: resourceType,
      type: 'upload',
      max_results: 500,
      ...(cursor ? { next_cursor: cursor } : {}),
    });
    items.push(...(res?.resources ?? []));
    cursor = res?.next_cursor;
    if (!cursor) return { items, truncated: false };
  }
  return { items, truncated: true };
}

function fileKind(resourceType: CloudResourceType, ext: string, folder: string): StorageFileKind {
  if (resourceType === 'image') return 'image';
  if (resourceType === 'video') return AUDIO_EXTS.has(ext) || folder.includes('audio') ? 'audio' : 'video';
  return ext === 'pdf' ? 'pdf' : 'file';
}

export async function getStorageFiles(): Promise<Result<StorageFilesReportDTO>> {
  if (!(await requireAdmin())) return UNAUTHORIZED;
  if (!configureCloudinary()) return { success: false, error: 'مفاتيح Cloudinary غير مضبوطة في متغيرات البيئة' };
  try {
    await connectToDatabase();

    const [listed, usage, cloudUsage] = await Promise.all([
      Promise.allSettled(CLOUD_RESOURCE_TYPES.map((t) => listCloudResources(t))),
      buildUsageMap(),
      (cloudinary.api.usage() as Promise<any>).catch(() => null),
    ]);

    if (listed.every((r) => r.status === 'rejected')) {
      return { success: false, error: `تعذّر قراءة الملفات من Cloudinary: ${cloudErrorMessage((listed[0] as PromiseRejectedResult).reason)}` };
    }

    let truncated = false;
    const files: StorageFileDTO[] = [];
    listed.forEach((r, i) => {
      if (r.status !== 'fulfilled') return;
      const resourceType = CLOUD_RESOURCE_TYPES[i];
      if (r.value.truncated) truncated = true;
      for (const it of r.value.items) {
        const publicId = String(it.public_id ?? '');
        if (!publicId) continue;
        const key = `${resourceType}/${publicId}`;
        const slash = publicId.lastIndexOf('/');
        const base = slash >= 0 ? publicId.slice(slash + 1) : publicId;
        const folder = slash >= 0 ? publicId.slice(0, slash) : '';
        const ext = String(it.format || (base.includes('.') ? base.split('.').pop() : '') || '').toLowerCase();
        const refs = usage.get(key);
        files.push({
          key,
          publicId,
          resourceType,
          kind: fileKind(resourceType, ext, folder),
          name: resourceType === 'raw' || !ext ? base : `${base}.${ext}`,
          folder,
          format: ext,
          bytes: Number(it.bytes ?? 0),
          createdAt: it.created_at ? new Date(it.created_at).toISOString() : '',
          url: String(it.secure_url ?? it.url ?? ''),
          width: typeof it.width === 'number' ? it.width : null,
          height: typeof it.height === 'number' ? it.height : null,
          used: !!refs,
          usedIn: refs ? Array.from(refs.entries()).map(([label, count]) => ({ label, count })) : [],
        });
      }
    });

    files.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const rawUsage = cloudUsage?.storage?.usage;
    return {
      success: true,
      data: {
        files,
        truncated,
        cloudUsageBytes: typeof rawUsage === 'number' ? rawUsage : null,
        generatedAt: new Date().toISOString(),
      },
    };
  } catch (e) {
    console.error('[getStorageFiles] Error:', e);
    return { success: false, error: 'تعذّر قراءة الملفات' };
  }
}

/** حذف ملفات من Cloudinary (مستخدمة أو غير مستخدمة — القرار للمدير) */
export async function deleteStorageFiles(
  items: { publicId: string; resourceType: string }[]
): Promise<Result<{ deletedKeys: string[]; failedKeys: string[] }>> {
  if (!(await requireAdmin())) return UNAUTHORIZED;
  if (!Array.isArray(items) || items.length === 0) return { success: false, error: 'لم يتم تحديد ملفات' };
  if (items.length > 300) return { success: false, error: 'الحد الأقصى 300 ملف في المرة الواحدة' };
  if (!configureCloudinary()) return { success: false, error: 'مفاتيح Cloudinary غير مضبوطة في متغيرات البيئة' };

  const byType = new Map<CloudResourceType, string[]>();
  for (const it of items) {
    if (typeof it?.publicId !== 'string' || !it.publicId || !CLOUD_RESOURCE_TYPES.includes(it.resourceType as CloudResourceType)) {
      return { success: false, error: 'بيانات ملف غير صالحة' };
    }
    const t = it.resourceType as CloudResourceType;
    byType.set(t, [...(byType.get(t) ?? []), it.publicId]);
  }

  const deletedKeys: string[] = [];
  const failedKeys: string[] = [];
  try {
    for (const [type, ids] of Array.from(byType.entries())) {
      for (let i = 0; i < ids.length; i += 100) {
        const chunk = ids.slice(i, i + 100);
        try {
          const res: any = await cloudinary.api.delete_resources(chunk, { resource_type: type, type: 'upload', invalidate: true });
          const map: Record<string, string> = res?.deleted ?? {};
          for (const id of chunk) {
            // not_found = الملف محذوف أصلًا، فنعتبره منتهيًا
            if (map[id] === 'deleted' || map[id] === 'not_found') deletedKeys.push(`${type}/${id}`);
            else failedKeys.push(`${type}/${id}`);
          }
        } catch (e) {
          console.error('[deleteStorageFiles] chunk failed:', cloudErrorMessage(e));
          chunk.forEach((id) => failedKeys.push(`${type}/${id}`));
        }
      }
    }
    if (deletedKeys.length === 0) return { success: false, error: 'تعذّر حذف الملفات من Cloudinary' };
    return { success: true, data: { deletedKeys, failedKeys } };
  } catch (e) {
    console.error('[deleteStorageFiles] Error:', e);
    return { success: false, error: 'تعذّر حذف الملفات' };
  }
}
