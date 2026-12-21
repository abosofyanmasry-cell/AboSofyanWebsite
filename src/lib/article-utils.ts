// أدوات مشتركة للمقالات (تعمل على السيرفر والعميل)

/** يحوّل أي نص (عربي أو إنجليزي) إلى slug صالح للرابط */
export function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '') // التشكيل
    .replace(/[^a-z0-9\u0600-\u06FF\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 90);
}

/** يزيل رموز Markdown لحساب الكلمات */
export function stripMarkdown(src: string): string {
  return src
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^[#>!\-*\d.\s]+/gm, '')
    .replace(/[*`_]/g, '');
}

export function countWords(src: string): number {
  const text = stripMarkdown(src).trim();
  return text ? text.split(/\s+/).length : 0;
}

/** وقت القراءة بالدقائق (≈ 180 كلمة/دقيقة للعربية) */
export function estimateReadingMinutes(src: string): number {
  return Math.max(1, Math.round(countWords(src) / 180));
}

export interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

/** معرّفات العناوين — تُستخدم في المحتوى وفي فهرس المقال بنفس الطريقة */
export function headingIds(headings: { text: string }[]): string[] {
  const seen = new Map<string, number>();
  return headings.map(({ text }) => {
    const base = slugify(text) || 'section';
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    return n === 0 ? base : `${base}-${n + 1}`;
  });
}

export function extractToc(content: string): TocItem[] {
  const raw: { text: string; level: 2 | 3 }[] = [];
  let inCode = false;
  for (const line of content.split('\n')) {
    if (line.trim().startsWith('```')) inCode = !inCode;
    if (inCode) continue;
    const m = /^(#{1,3})\s+(.+?)\s*$/.exec(line);
    if (m) raw.push({ text: m[2].replace(/[*`]/g, ''), level: m[1].length === 3 ? 3 : 2 });
  }
  const ids = headingIds(raw);
  return raw.map((h, i) => ({ ...h, id: ids[i] }));
}

export function formatArticleDate(iso: string | null): string {
  if (!iso) return '';
  return new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Cairo' }).format(new Date(iso));
}
