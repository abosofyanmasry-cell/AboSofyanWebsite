// ============================================================
// ثوابت وأدوات وضع الصيانة المشتركة — آمنة للعمل داخل Edge Middleware
// (لا تستورد mongoose ولا next/headers)
// ============================================================

export const MAINTENANCE_BYPASS_COOKIE = 'mnt_bypass';
export const MAINTENANCE_DEFAULT_MESSAGE =
  'الموقع في صيانة مؤقتة حاليًا. سنعود قريبًا بإذن الله — شكرًا لصبرك.';
export const MAINTENANCE_MAX_MESSAGE = 2000;

/**
 * توكن «معاينة الموقع أثناء الصيانة» للمدير: SHA-256 لسرّ الجلسة + لاحقة ثابتة.
 * يُكتب في كوكي httpOnly عند المدير فقط، ويتحقق منه الـ middleware.
 */
export async function maintenanceBypassToken(): Promise<string> {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || '';
  if (!secret) return '';
  const data = new TextEncoder().encode(`${secret}:maintenance-bypass`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
