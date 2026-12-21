'use server';

import { revalidatePath } from 'next/cache';
import { v2 as cloudinary } from 'cloudinary';
import { auth } from '@/lib/auth';
import { connectToDatabase } from '@/lib/mongodb';
import { Message } from '@/models/Message';
import { GroupMessage } from '@/models/GroupMessage';
import { DirectMessage } from '@/models/DirectMessage';
import { ChatReport } from '@/models/ChatReport';
import { ChatHiddenMessage } from '@/models/ChatHiddenMessage';
import { ChatImageUsage } from '@/models/ChatImageUsage';
import { isCurrentUserAdmin } from '@/actions/site-content';

// ============================================================
// حذف سجل الدردشة نهائيًا لمدة محددة — للمدرب/المدير الرئيسي فقط
// حذف فعلي من قاعدة البيانات + حذف ملفات الصور/الصوت/PDF من Cloudinary
// بدون أرشيف أو نسخة احتياطية أو أي نسخة محفوظة (Cache)
// ============================================================

export type CleanupScope = 'trainer' | 'groups' | 'peers' | 'reports' | 'imageUsage';

export interface CleanupOptions {
  scopes: CleanupScope[];
  /** حذف ما أُنشئ قبل هذا التاريخ (ISO) — مطلوب */
  before: string;
  /** (اختياري) حذف ما أُنشئ بعد هذا التاريخ — لتحديد مدة بين تاريخين */
  after?: string;
  /** (اختياري) تحديد جروب دورة واحدة عند اختيار الجروبات */
  courseId?: string;
}

export interface CleanupCounts {
  trainer: number;
  groups: number;
  peers: number;
  reports: number;
  imageUsage: number;
}

export interface CleanupResult {
  success: boolean;
  error?: string;
  counts?: CleanupCounts;
  /** true = انتهى الحذف بالكامل، false = تبقّى سجلات (أعد التنفيذ) */
  done?: boolean;
}

const BATCH_PER_COLLECTION = 800;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

async function requireStaff(): Promise<boolean> {
  const session = await auth();
  if (!session?.user?.id) return false;
  // كل المدراء (المدير الرئيسي + المدراء المعيّنون)
  return isCurrentUserAdmin();
}

function buildFilter(opts: CleanupOptions, extra: Record<string, unknown> = {}) {
  const range: Record<string, Date> = { $lt: new Date(opts.before) };
  if (opts.after) range.$gt = new Date(opts.after);
  return { createdAt: range, ...extra };
}

function validate(opts: CleanupOptions): string | null {
  if (!opts || !Array.isArray(opts.scopes) || opts.scopes.length === 0) return 'اختر نوع السجلات المراد حذفها';
  const valid: CleanupScope[] = ['trainer', 'groups', 'peers', 'reports', 'imageUsage'];
  if (opts.scopes.some((s) => !valid.includes(s))) return 'نوع سجلات غير صالح';
  const before = new Date(opts.before);
  if (Number.isNaN(before.getTime())) return 'تاريخ النهاية غير صالح';
  if (opts.after) {
    const after = new Date(opts.after);
    if (Number.isNaN(after.getTime())) return 'تاريخ البداية غير صالح';
    if (after >= before) return 'تاريخ البداية يجب أن يسبق تاريخ النهاية';
  }
  return null;
}

/** يستخرج (resource_type, public_id) من رابط Cloudinary لحذف الملف فعليًا */
function parseCloudinaryUrl(url: string): { publicId: string; resourceType: 'image' | 'video' | 'raw' } | null {
  const m = url.match(/res\.cloudinary\.com\/[^/]+\/(image|video|raw)\/upload\/(?:v\d+\/)?(.+)$/);
  if (!m) return null;
  const resourceType = m[1] as 'image' | 'video' | 'raw';
  let publicId = decodeURIComponent(m[2].split('?')[0]);
  if (resourceType !== 'raw') publicId = publicId.replace(/\.[^/.]+$/, '');
  return { publicId, resourceType };
}

async function destroyAssets(urls: string[]): Promise<void> {
  const unique = Array.from(new Set(urls.filter(Boolean)));
  for (let i = 0; i < unique.length; i += 5) {
    await Promise.all(
      unique.slice(i, i + 5).map(async (u) => {
        const parsed = parseCloudinaryUrl(u);
        if (!parsed) return;
        try {
          await cloudinary.uploader.destroy(parsed.publicId, { resource_type: parsed.resourceType, invalidate: true });
        } catch (err) {
          console.error('[chat-cleanup] destroy asset failed:', parsed.publicId, err);
        }
      })
    );
  }
}

/** معاينة: عدد السجلات التي ستُحذف بدون حذف شيء */
export async function previewChatCleanup(opts: CleanupOptions): Promise<CleanupResult> {
  if (!(await requireStaff())) return { success: false, error: 'غير مصرح' };
  const err = validate(opts);
  if (err) return { success: false, error: err };
  try {
    await connectToDatabase();
    const groupExtra = opts.courseId ? { courseId: opts.courseId } : {};
    const [trainer, groups, peers, reports, imageUsage] = await Promise.all([
      opts.scopes.includes('trainer') ? Message.countDocuments(buildFilter(opts)) : 0,
      opts.scopes.includes('groups') ? GroupMessage.countDocuments(buildFilter(opts, groupExtra)) : 0,
      opts.scopes.includes('peers') ? DirectMessage.countDocuments(buildFilter(opts)) : 0,
      opts.scopes.includes('reports') ? ChatReport.countDocuments(buildFilter(opts)) : 0,
      opts.scopes.includes('imageUsage') ? ChatImageUsage.countDocuments(buildFilter(opts)) : 0,
    ]);
    return { success: true, counts: { trainer, groups, peers, reports, imageUsage } };
  } catch (e) {
    console.error('[previewChatCleanup] Error:', e);
    return { success: false, error: 'حدث خطأ أثناء المعاينة' };
  }
}

type Deletable = {
  find: (f: object) => { select: (s: string) => { limit: (n: number) => { lean: () => Promise<unknown[]> } } };
  deleteMany: (f: object) => Promise<{ deletedCount?: number }>;
};

async function purgeMessages(
  model: Deletable,
  kind: 'dm' | 'group' | 'peer',
  filter: object
): Promise<number> {
  const docs = (await model.find(filter).select('_id attachmentUrl').limit(BATCH_PER_COLLECTION).lean()) as {
    _id: unknown;
    attachmentUrl?: string;
  }[];
  if (docs.length === 0) return 0;
  const ids = docs.map((d) => String(d._id));
  await destroyAssets(docs.map((d) => d.attachmentUrl || ''));
  const res = await model.deleteMany({ _id: { $in: ids } });
  await ChatHiddenMessage.deleteMany({ kind, messageId: { $in: ids } });
  // بلاغات مرتبطة بهذه الرسائل
  await ChatReport.deleteMany({ kind, messageId: { $in: ids } });
  return res.deletedCount ?? ids.length;
}

/** تنفيذ الحذف النهائي (دفعة واحدة — أعد الاستدعاء حتى يعود done=true) */
export async function runChatCleanup(opts: CleanupOptions): Promise<CleanupResult> {
  if (!(await requireStaff())) return { success: false, error: 'غير مصرح' };
  const err = validate(opts);
  if (err) return { success: false, error: err };

  try {
    await connectToDatabase();
    const counts: CleanupCounts = { trainer: 0, groups: 0, peers: 0, reports: 0, imageUsage: 0 };
    let remaining = 0;

    if (opts.scopes.includes('trainer')) {
      counts.trainer = await purgeMessages(Message as unknown as Deletable, 'dm', buildFilter(opts));
      remaining += await Message.countDocuments(buildFilter(opts));
    }
    if (opts.scopes.includes('groups')) {
      const f = buildFilter(opts, opts.courseId ? { courseId: opts.courseId } : {});
      counts.groups = await purgeMessages(GroupMessage as unknown as Deletable, 'group', f);
      remaining += await GroupMessage.countDocuments(f);
    }
    if (opts.scopes.includes('peers')) {
      counts.peers = await purgeMessages(DirectMessage as unknown as Deletable, 'peer', buildFilter(opts));
      remaining += await DirectMessage.countDocuments(buildFilter(opts));
    }
    if (opts.scopes.includes('reports')) {
      const res = await ChatReport.deleteMany(buildFilter(opts));
      counts.reports = res.deletedCount ?? 0;
    }
    if (opts.scopes.includes('imageUsage')) {
      const res = await ChatImageUsage.deleteMany(buildFilter(opts));
      counts.imageUsage = res.deletedCount ?? 0;
    }

    // لا نحتفظ بأي نسخة: نُبطل كل الصفحات المرتبطة بالدردشة
    revalidatePath('/chat');
    revalidatePath('/admin/messages');
    revalidatePath('/admin/groups');
    revalidatePath('/admin/chat-reports');

    return { success: true, counts, done: remaining === 0 };
  } catch (e) {
    console.error('[runChatCleanup] Error:', e);
    return { success: false, error: 'حدث خطأ أثناء الحذف' };
  }
}
