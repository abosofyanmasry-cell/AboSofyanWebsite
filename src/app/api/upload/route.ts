import { NextRequest, NextResponse } from 'next/server';
import { v2 as cloudinary } from 'cloudinary';
import { auth } from '@/lib/auth';
import { rateLimit } from '@/lib/security';

export const runtime = 'nodejs';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const AUDIO_TYPES = ['audio/webm', 'audio/ogg', 'audio/mpeg', 'audio/mp4', 'audio/wav', 'audio/x-m4a', 'audio/mp3'];
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'application/pdf', ...AUDIO_TYPES];
const MAX_SIZE_BYTES = 15 * 1024 * 1024; // 15 ميجابايت

/**
 * يتعرّف على نوع الملف الحقيقي من أول بايتات (magic bytes) بدل الاعتماد على
 * file.type الذي يرسله المتصفح، لأن المهاجم يقدر يزوّره بسهولة.
 */
function sniffMime(b: Buffer): string | null {
  if (b.length < 12) return null;
  const ascii = (s: number, e: number) => b.subarray(s, e).toString('latin1');

  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && ascii(1, 4) === 'PNG') return 'image/png';
  if (ascii(0, 4) === 'GIF8') return 'image/gif';
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp';
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WAVE') return 'audio/wav';
  if (ascii(0, 5) === '%PDF-') return 'application/pdf';
  if (ascii(0, 4) === 'OggS') return 'audio/ogg';
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return 'audio/webm';
  if (ascii(0, 3) === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return 'audio/mpeg';
  if (ascii(4, 8) === 'ftyp') {
    const brand = ascii(8, 12);
    if (brand.startsWith('avif') || brand.startsWith('avis')) return 'image/avif';
    return 'audio/mp4'; // M4A / MP4 audio
  }
  return null;
}

/** أنواع الصوت المتقاربة تُعتبر نفس العائلة عند المقارنة مع ما أعلنه المتصفح */
function sameFamily(declared: string, sniffed: string): boolean {
  if (declared === sniffed) return true;
  const audio = (m: string) => m.startsWith('audio/');
  return audio(declared) && audio(sniffed);
}

export async function POST(req: NextRequest) {
  try {
    // ── 1) لازم تسجيل دخول (كان مفتوحًا للجميع = رفع مجاني على حساب Cloudinary) ──
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json({ error: 'يجب تسجيل الدخول أولاً' }, { status: 401 });
    }

    // ── 2) تحديد المعدل: 30 رفع كل 10 دقائق لكل مستخدم ──
    const rl = rateLimit(`upload:${userId}`, 30, 10 * 60 * 1000);
    if (!rl.ok) {
      return NextResponse.json(
        { error: 'محاولات رفع كثيرة، حاول بعد قليل' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
      );
    }

    // ── 3) رفض مبكر للطلبات الضخمة قبل قراءتها في الذاكرة ──
    const declaredLength = Number(req.headers.get('content-length') ?? 0);
    if (declaredLength > MAX_SIZE_BYTES + 512 * 1024) {
      return NextResponse.json({ error: 'حجم الملف كبير جدًا (الحد الأقصى 15 ميجابايت)' }, { status: 413 });
    }

    const formData = await req.formData();
    const file = formData.get('file');

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json({ error: 'لم يتم إرسال أي ملف' }, { status: 400 });
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: 'نوع الملف غير مدعوم. الأنواع المسموحة: JPG, PNG, WEBP, GIF, AVIF, PDF' },
        { status: 400 }
      );
    }

    if (file.size > MAX_SIZE_BYTES) {
      return NextResponse.json({ error: 'حجم الملف كبير جدًا (الحد الأقصى 15 ميجابايت)' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // ── 4) فحص المحتوى الحقيقي ──
    const realType = sniffMime(buffer);
    if (!realType || !ALLOWED_TYPES.includes(realType) || !sameFamily(file.type, realType)) {
      return NextResponse.json({ error: 'محتوى الملف لا يطابق نوعه' }, { status: 400 });
    }

    const isPdf = realType === 'application/pdf';
    const isAudio = realType.startsWith('audio/');
    const base64 = `data:${realType};base64,${buffer.toString('base64')}`;

    const originalName = 'name' in file ? (file as File).name : '';
    const baseName =
      (originalName ? originalName.replace(/\.[^/.]+$/, '') : 'file')
        .replace(/[^a-zA-Z0-9أ-ي_-]+/g, '-')
        .slice(0, 60) || 'file';
    const publicId = isPdf ? `${baseName}-${Date.now()}.pdf` : undefined;

    const result = await cloudinary.uploader.upload(base64, {
      folder: isAudio ? 'courses/chat-audio' : 'courses',
      resource_type: isPdf ? 'raw' : isAudio ? 'video' : 'image',
      ...(publicId ? { public_id: publicId, use_filename: false, unique_filename: false } : {}),
    });

    return NextResponse.json({ success: true, url: result.secure_url });
  } catch (err) {
    console.error('[Upload] Error:', err);
    return NextResponse.json({ error: 'حدث خطأ أثناء رفع الملف' }, { status: 500 });
  }
}
