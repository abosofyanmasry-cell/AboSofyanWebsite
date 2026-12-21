'use client';

import { formatDate } from '@/lib/utils';

export interface CertificateData {
  studentName: string;
  courseTitle: string;
  completedAt?: Date | string | null;
  certificateCode?: string | null;
}

/** استيراد آمن لدالة saveAs من مكتبة file-saver: بعض أدوات التجميع (bundlers)
 * تُرجع الدالة نفسها كـ default بينما أخرى تُرجعها كخاصية .saveAs، لذا نتحقق
 * من كلا الاحتمالين بدلاً من الاعتماد على استيراد مُهيكل ثابت قد يفشل بصمت. */
async function getSaveAs(): Promise<(blob: Blob, filename: string) => void> {
  const mod = (await import('file-saver')) as unknown as {
    saveAs?: (blob: Blob, filename: string) => void;
    default?: ((blob: Blob, filename: string) => void) & { saveAs?: (blob: Blob, filename: string) => void };
  };
  const fn = mod.saveAs || mod.default?.saveAs || mod.default;
  if (typeof fn !== 'function') throw new Error('تعذّر تحميل مكتبة حفظ الملفات (file-saver)');
  return fn;
}

/** استيراد آمن لمُنشئ JSZip، بنفس منطق getSaveAs أعلاه. */
async function getJSZip(): Promise<new () => import('jszip')> {
  const mod = (await import('jszip')) as unknown as {
    default?: new () => import('jszip');
  } & (new () => import('jszip'));
  const Ctor = (mod.default || mod) as new () => import('jszip');
  if (typeof Ctor !== 'function') throw new Error('تعذّر تحميل مكتبة ضغط الملفات (JSZip)');
  return Ctor;
}

/* ------------------------------------------------------------------ */
/*  تصميم الشهادة (يُرسم بالكامل على Canvas — لا توجد صورة خلفية)      */
/* ------------------------------------------------------------------ */

/** الأبعاد المنطقية للشهادة (نسبة 280×198 مم الأفقية) */
const W = 1600;
const H = 1131;
const SCALE = 2; // دقة طباعة عالية → 3200×2262 بكسل
const BAND_W = 96; // عرض الشريط الجانبي الأيمن
const PAD = 110; // هامش المحتوى

const C = {
  bg: '#F8F6FF',
  navy: '#140B3A',
  purple: '#6A1FD0',
  purpleSoft: '#8B4DE8',
  orange: '#F97316',
  ink: '#1B1340',
  muted: '#6B6785',
  line: '#E4DFF5',
};

const MONO = "ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace";

let cachedLogo: HTMLImageElement | null = null;

/** تحميل شعار أبو سفيان. إن فشل التحميل لأي سبب نكمل بدون الشعار بدل إفشال الشهادة. */
function loadLogo(): Promise<HTMLImageElement | null> {
  if (cachedLogo) return Promise.resolve(cachedLogo);
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      cachedLogo = img;
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = '/images/certificate/logo.png';
  });
}

/** يستخرج اسم عائلة خط "Cairo" الفعلي المُحمَّل في الصفحة عبر عنصر مخفي مؤقت،
 * لضمان توفره حتى في صفحات لا تحتوي أصلاً على عنصر بصنف font-heading. */
async function getHeadingFontFamily(): Promise<string> {
  if (typeof document === 'undefined') return 'sans-serif';
  if ('fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // تجاهل — سنستخدم القيمة الافتراضية للخط
    }
  }
  const probe = document.createElement('span');
  probe.className = 'font-heading';
  probe.style.position = 'absolute';
  probe.style.visibility = 'hidden';
  probe.style.pointerEvents = 'none';
  document.body.appendChild(probe);
  const fontFamily = window.getComputedStyle(probe).fontFamily || 'sans-serif';
  document.body.removeChild(probe);
  return fontFamily;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/** علّاقة ملابس (Hanger) — رمز براند الملابس */
function strokeHanger(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  ctx.beginPath();
  // الخطّاف
  ctx.moveTo(cx, cy - 0.16 * s);
  ctx.lineTo(cx, cy - 0.27 * s);
  ctx.arc(cx + 0.06 * s, cy - 0.27 * s, 0.06 * s, Math.PI, Math.PI * 2.55);
  // الجسم (مثلث بزوايا مستديرة)
  ctx.moveTo(cx, cy - 0.16 * s);
  ctx.lineTo(cx - 0.52 * s, cy + 0.14 * s);
  ctx.quadraticCurveTo(cx - 0.58 * s, cy + 0.18 * s, cx - 0.52 * s, cy + 0.2 * s);
  ctx.lineTo(cx + 0.52 * s, cy + 0.2 * s);
  ctx.quadraticCurveTo(cx + 0.58 * s, cy + 0.18 * s, cx + 0.52 * s, cy + 0.14 * s);
  ctx.closePath();
  ctx.stroke();
}

/** تيشيرت (T-shirt) */
function strokeShirt(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(cx - 0.18 * s, cy - 0.4 * s);
  ctx.quadraticCurveTo(cx, cy - 0.27 * s, cx + 0.18 * s, cy - 0.4 * s);
  ctx.lineTo(cx + 0.5 * s, cy - 0.24 * s);
  ctx.lineTo(cx + 0.4 * s, cy + 0.02 * s);
  ctx.lineTo(cx + 0.27 * s, cy - 0.05 * s);
  ctx.lineTo(cx + 0.27 * s, cy + 0.4 * s);
  ctx.lineTo(cx - 0.27 * s, cy + 0.4 * s);
  ctx.lineTo(cx - 0.27 * s, cy - 0.05 * s);
  ctx.lineTo(cx - 0.4 * s, cy + 0.02 * s);
  ctx.lineTo(cx - 0.5 * s, cy - 0.24 * s);
  ctx.closePath();
  ctx.stroke();
}

/** إبرة وخيط (Needle & thread) */
function strokeNeedle(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  ctx.beginPath();
  ctx.ellipse(cx, cy - 0.45 * s, 0.035 * s, 0.09 * s, 0, 0, Math.PI * 2);
  ctx.moveTo(cx - 0.035 * s, cy - 0.42 * s);
  ctx.lineTo(cx, cy + 0.5 * s);
  ctx.lineTo(cx + 0.035 * s, cy - 0.42 * s);
  ctx.stroke();
  // الخيط
  ctx.beginPath();
  ctx.moveTo(cx, cy - 0.54 * s);
  ctx.bezierCurveTo(cx + 0.35 * s, cy - 0.7 * s, cx + 0.5 * s, cy - 0.1 * s, cx + 0.15 * s, cy + 0.05 * s);
  ctx.bezierCurveTo(cx - 0.2 * s, cy + 0.2 * s, cx - 0.3 * s, cy + 0.45 * s, cx - 0.05 * s, cy + 0.6 * s);
  ctx.stroke();
}

function drawWatermark(ctx: CanvasRenderingContext2D) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = C.purple;

  // علّاقة ضخمة على اليسار (بديل الرمز الكبير في الخلفية)
  ctx.globalAlpha = 0.07;
  ctx.lineWidth = 26;
  strokeHanger(ctx, 330, 560, 760);

  // تيشيرت في الأعلى (بين الشارة والشعار)
  ctx.globalAlpha = 0.06;
  ctx.lineWidth = 9;
  strokeShirt(ctx, 480, 165, 200);

  // إبرة وخيط في الأعلى
  ctx.globalAlpha = 0.06;
  ctx.lineWidth = 10;
  strokeNeedle(ctx, 1010, 220, 230);

  // علّاقة صغيرة بجوار الإبرة
  ctx.globalAlpha = 0.05;
  ctx.lineWidth = 8;
  strokeHanger(ctx, 740, 150, 150);
  ctx.restore();
}

function drawSideBand(ctx: CanvasRenderingContext2D, fontFamily: string) {
  const x = W - BAND_W;
  const g = ctx.createLinearGradient(x, 0, x + BAND_W, H);
  g.addColorStop(0, C.purple);
  g.addColorStop(1, C.navy);
  ctx.fillStyle = g;
  ctx.fillRect(x, 0, BAND_W, H);

  // نقطتان زخرفيتان (أعلى وأسفل)
  ctx.fillStyle = C.orange;
  [70, H - 70].forEach((y) => {
    ctx.beginPath();
    ctx.arc(x + BAND_W / 2, y, 9, 0, Math.PI * 2);
    ctx.fill();
  });

  // النص الرأسي CERTIFICATE OF COMPLETION بمسافات بين الأحرف
  const label = 'CERTIFICATE OF COMPLETION';
  ctx.save();
  ctx.translate(x + BAND_W / 2, H / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `700 24px ${fontFamily}`;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  const spacing = 9;
  const chars = Array.from(label);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
  let cx = -total / 2;
  chars.forEach((ch, i) => {
    ctx.fillText(ch, cx, 0);
    cx += widths[i] + spacing;
  });
  ctx.restore();
}

/** توقيع بخط عادي واضح: "أبو سفيان" */
function drawSignature(ctx: CanvasRenderingContext2D, cx: number, baseY: number, fontFamily: string) {
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = C.navy;
  ctx.font = `700 46px ${fontFamily}`;
  ctx.fillText('أبو سفيان', cx, baseY - 4);
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 110, baseY + 8);
  ctx.lineTo(cx + 110, baseY + 8);
  ctx.stroke();
  ctx.restore();
}

/** يصغّر الخط تدريجياً حتى يناسب النص العرض المتاح (لأسماء الطلاب الطويلة) */
function fitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  weight: number,
  startPx: number,
  minPx: number,
  maxWidth: number,
  fontFamily: string
): number {
  let size = startPx;
  while (size > minPx) {
    ctx.font = `${weight} ${size}px ${fontFamily}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  return size;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const attempt = current ? `${current} ${word}` : word;
    if (ctx.measureText(attempt).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = attempt;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [text];
}

/** يرسم شهادة إتمام كاملة على Canvas بدقة طباعة عالية. نفس الدالة تُستخدم في صفحة
 * الطالب، صفحة التحقق العامة، ولوحة المدير (تنزيل فردي أو ZIP)، فيظهر التصميم
 * الجديد تلقائياً لكل الطلاب الحاليين والجدد بدون أي تعديل في قاعدة البيانات. */
export async function buildCertificateCanvas(data: CertificateData): Promise<HTMLCanvasElement> {
  const [logo, fontFamily] = await Promise.all([loadLogo(), getHeadingFontFamily()]);

  const studentName = (data.studentName || 'الطالب').trim();
  const courseTitle = (data.courseTitle || '').trim();
  const completedAt = data.completedAt ? new Date(data.completedAt) : null;
  const certificateCode = data.certificateCode || null;

  const canvas = document.createElement('canvas');
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('تعذّر إنشاء سياق الرسم');
  ctx.scale(SCALE, SCALE);

  // الخلفية
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  drawWatermark(ctx);
  drawSideBand(ctx, fontFamily);

  const right = W - BAND_W - PAD; // الحافة اليمنى للمحتوى (RTL)
  const left = PAD;
  const contentW = right - left;

  ctx.direction = 'rtl';
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'right';

  // ---- الرأس: الشعار + اسم البراند (يمين) / شارة "شهادة إتمام دورة" (يسار) ----
  const logoH = 118;
  if (logo && logo.naturalWidth > 0) {
    const logoW = (logo.naturalWidth / logo.naturalHeight) * logoH;
    ctx.drawImage(logo, right - logoW, 62, logoW, logoH);
    ctx.fillStyle = C.navy;
    ctx.font = `800 54px ${fontFamily}`;
    ctx.fillText('أبو سفيان', right - logoW - 22, 138);
  } else {
    ctx.fillStyle = C.navy;
    ctx.font = `800 58px ${fontFamily}`;
    ctx.fillText('أبو سفيان', right, 138);
  }

  const pillW = 270;
  const pillH = 58;
  roundRect(ctx, left, 92, pillW, pillH, pillH / 2);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = C.purple;
  ctx.stroke();
  ctx.fillStyle = C.purple;
  ctx.textAlign = 'center';
  ctx.font = `700 27px ${fontFamily}`;
  ctx.fillText('شهادة إتمام دورة', left + pillW / 2, 92 + pillH / 2 + 10);

  // ---- المحتوى الرئيسي (محاذاة لليمين مثل النموذج) ----
  ctx.textAlign = 'right';
  let y = 330;

  ctx.fillStyle = C.muted;
  ctx.font = `400 34px ${fontFamily}`;
  ctx.fillText('تُمنح هذه الشهادة إلى', right, y);

  y += 118;
  const nameSize = fitFont(ctx, studentName, 800, 104, 44, contentW, fontFamily);
  ctx.font = `800 ${nameSize}px ${fontFamily}`;
  ctx.fillStyle = C.ink;
  ctx.fillText(studentName, right, y);

  // خط فاصل متدرّج تحت الاسم
  y += 34;
  const lg = ctx.createLinearGradient(right - 260, 0, right, 0);
  lg.addColorStop(0, 'rgba(249,115,22,0)');
  lg.addColorStop(1, C.orange);
  ctx.fillStyle = lg;
  ctx.fillRect(right - 260, y, 260, 5);

  y += 74;
  ctx.fillStyle = C.muted;
  ctx.font = `400 34px ${fontFamily}`;
  ctx.fillText('تقديرًا لإتمام جميع متطلبات دورة', right, y);

  y += 40;
  const titleFont = `800 62px ${fontFamily}`;
  ctx.font = titleFont;
  const titleLines = wrapLines(ctx, courseTitle, contentW).slice(0, 2);
  ctx.fillStyle = C.purple;
  titleLines.forEach((line, i) => {
    y += 76;
    ctx.fillText(line, right, y);
    if (i === titleLines.length - 1) y += 0;
  });

  // ---- البطاقة السفلية: التاريخ | التوقيع | مفتاح الشهادة ----
  const cardH = 168;
  const cardY = H - 96 - cardH;
  ctx.save();
  ctx.shadowColor = 'rgba(40,20,100,0.12)';
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 10;
  roundRect(ctx, left, cardY, contentW, cardH, 30);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  const colW = contentW / 3;
  // الأعمدة من اليمين لليسار: التاريخ، التوقيع، مفتاح الشهادة
  const colRight = [right, right - colW, right - 2 * colW];
  const colCenter = colRight.map((x) => x - colW / 2);

  ctx.strokeStyle = C.line;
  ctx.lineWidth = 2;
  [colRight[1], colRight[2]].forEach((x) => {
    ctx.beginPath();
    ctx.moveTo(x, cardY + 32);
    ctx.lineTo(x, cardY + cardH - 32);
    ctx.stroke();
  });

  ctx.textAlign = 'center';

  // 1) التاريخ
  ctx.direction = 'rtl';
  ctx.fillStyle = C.muted;
  ctx.font = `400 25px ${fontFamily}`;
  ctx.fillText('تاريخ الإصدار', colCenter[0], cardY + 62);
  ctx.fillStyle = C.ink;
  ctx.font = `800 33px ${fontFamily}`;
  ctx.fillText(completedAt ? formatDate(completedAt) : '—', colCenter[0], cardY + 114);

  // 2) التوقيع: المدير التنفيذي أبو سفيان
  drawSignature(ctx, colCenter[1], cardY + 92, fontFamily);
  ctx.fillStyle = C.muted;
  ctx.font = `400 23px ${fontFamily}`;
  ctx.fillText('المدير التنفيذي', colCenter[1], cardY + 138);

  // 3) مفتاح الشهادة
  ctx.direction = 'rtl';
  ctx.fillStyle = C.muted;
  ctx.font = `400 25px ${fontFamily}`;
  ctx.fillText('مفتاح الشهادة', colCenter[2], cardY + 62);
  ctx.direction = 'ltr';
  ctx.fillStyle = C.ink;
  const keyText = certificateCode || '—';
  let keySize = 32;
  ctx.font = `700 ${keySize}px ${MONO}`;
  while (ctx.measureText(keyText).width > colW - 50 && keySize > 16) {
    keySize -= 1;
    ctx.font = `700 ${keySize}px ${MONO}`;
  }
  ctx.fillText(keyText, colCenter[2], cardY + 114);
  ctx.direction = 'rtl';

  return canvas;
}

/** ينشئ ملف PDF (بصيغة Blob) لشهادة إتمام واحدة، جاهز للتنزيل المباشر أو للإضافة
 * إلى أرشيف ZIP عند تنزيل عدة شهادات دفعة واحدة. */
export async function buildCertificatePdfBlob(data: CertificateData): Promise<Blob> {
  const canvas = await buildCertificateCanvas(data);
  const { jsPDF } = await import('jspdf');
  const imgData = canvas.toDataURL('image/png', 1.0);
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [280, 198],
  });
  pdf.addImage(imgData, 'PNG', 0, 0, 280, 198);
  return pdf.output('blob');
}

/** اسم ملف آمن (بدون رموز قد تُفسد أنظمة الملفات) لشهادة طالب/دورة معيّنين. */
export function certificateFileName(studentName: string, courseTitle: string): string {
  const safe = (s: string) => s.trim().replace(/[\\/:*?"<>|]/g, '').slice(0, 60) || 'شهادة';
  return `شهادة-${safe(studentName)}-${safe(courseTitle)}.pdf`;
}

/** ينشئ ويُنزّل شهادة PDF واحدة مباشرة على جهاز المستخدم. */
export async function downloadCertificatePdf(data: CertificateData): Promise<void> {
  const blob = await buildCertificatePdfBlob(data);
  const saveAs = await getSaveAs();
  saveAs(blob, certificateFileName(data.studentName, data.courseTitle));
}

/** ينشئ أرشيف ZIP يحتوي على شهادات PDF لعدة طلاب دفعة واحدة، ويُنزّله مباشرة. */
export async function downloadCertificatesZip(
  items: CertificateData[],
  zipFileName: string,
  onProgress?: (done: number, total: number) => void
): Promise<void> {
  const [JSZipCtor, saveAs] = await Promise.all([getJSZip(), getSaveAs()]);
  const zip = new JSZipCtor();

  const usedNames = new Set<string>();
  let done = 0;
  for (const item of items) {
    const blob = await buildCertificatePdfBlob(item);
    let name = certificateFileName(item.studentName, item.courseTitle);
    let counter = 2;
    while (usedNames.has(name)) {
      name = `${name.replace(/\.pdf$/, '')}-${counter}.pdf`;
      counter += 1;
    }
    usedNames.add(name);
    zip.file(name, blob);
    done += 1;
    onProgress?.(done, items.length);
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  saveAs(zipBlob, zipFileName);
}
