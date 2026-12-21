import NextAuth from 'next-auth';
import { NextResponse, type NextRequest, type NextFetchEvent } from 'next/server';
import { authConfig } from '@/lib/auth.config';
import { MAINTENANCE_BYPASS_COOKIE, maintenanceBypassToken } from '@/lib/maintenance-shared';

// Kept as a literal (not imported from '@/lib/currency') so this Edge-runtime
// middleware never pulls in next/headers, which that module depends on.
const VISITOR_CURRENCY_COOKIE = 'visitor_currency';

const { auth } = NextAuth(authConfig);

// فك تشفير JWT (auth) مكلف — نستخدمه فقط في المسارات المحمية، وليس في كل صفحة عامة.
const protectedHandler = auth((req) => {
  if (!req.auth) return NextResponse.redirect(new URL('/', req.url));
  return NextResponse.next();
});

// ── وضع الصيانة ──
// الـ middleware (Edge) لا يستطيع قراءة MongoDB، فنسأل /api/maintenance (مخزَّن في كاش Next)
// ونحتفظ بالنتيجة في ذاكرة الـ instance 15 ثانية، فالتكلفة طلب واحد كل 15ث تقريبًا.
// لو تعذّر الفحص نُبقي آخر حالة معروفة (والافتراضي: الموقع شغّال) حتى لا يتعطل الموقع بسبب الفحص نفسه.
const MAINTENANCE_TTL_MS = 15_000;
let maintenanceState = { enabled: false, exp: 0 };
let maintenanceInflight: Promise<boolean> | null = null;
let bypassTokenCache: string | null = null;

async function isMaintenanceOn(origin: string): Promise<boolean> {
  const now = Date.now();
  if (now < maintenanceState.exp) return maintenanceState.enabled;
  if (!maintenanceInflight) {
    maintenanceInflight = (async () => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 2000);
      try {
        const r = await fetch(`${origin}/api/maintenance`, { cache: 'no-store', signal: ctrl.signal });
        if (r.ok) {
          const j = (await r.json()) as { enabled?: boolean };
          maintenanceState = { enabled: !!j.enabled, exp: Date.now() + MAINTENANCE_TTL_MS };
        } else {
          maintenanceState = { ...maintenanceState, exp: Date.now() + 5_000 };
        }
      } catch {
        maintenanceState = { ...maintenanceState, exp: Date.now() + 5_000 };
      } finally {
        clearTimeout(timer);
        maintenanceInflight = null;
      }
      return maintenanceState.enabled;
    })();
  }
  return maintenanceInflight;
}

export default async function middleware(req: NextRequest, ev: NextFetchEvent) {
  const pathname = req.nextUrl.pathname;

  // لوحة المدير وشاشة الصيانة نفسها تعملان دائمًا؛ باقي الموقع يُحوَّل لشاشة الصيانة عند تفعيلها
  const isAdminPath = pathname.startsWith('/admin');
  if (!isAdminPath && !pathname.startsWith('/maintenance') && (await isMaintenanceOn(req.nextUrl.origin))) {
    bypassTokenCache ??= await maintenanceBypassToken();
    const bypass = !!bypassTokenCache && req.cookies.get(MAINTENANCE_BYPASS_COOKIE)?.value === bypassTokenCache;
    if (!bypass) {
      const url = req.nextUrl.clone();
      url.pathname = '/maintenance';
      url.search = '';
      return NextResponse.rewrite(url, { headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
    }
  }

  if (pathname.startsWith('/dashboard') || isAdminPath) {
    return (protectedHandler as unknown as (r: NextRequest, e: NextFetchEvent) => Response | Promise<Response>)(req, ev);
  }

  // ── Visitor currency detection ──
  // Egypt → EGP, anywhere else → USD. نكتب الكوكي فقط لو غير موجودة أو تغيّرت قيمتها
  // (بدل كتابتها مع كل طلب). محليًا (بدون الهيدر) لا نلمس الكوكي.
  const country = req.headers.get('x-vercel-ip-country');
  if (country) {
    const currency = country === 'EG' ? 'EGP' : 'USD';
    if (req.cookies.get(VISITOR_CURRENCY_COOKIE)?.value !== currency) {
      const res = NextResponse.next();
      res.cookies.set(VISITOR_CURRENCY_COOKIE, currency, {
        path: '/',
        maxAge: 60 * 60 * 24 * 30, // 30 days
        sameSite: 'lax',
      });
      return res;
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/admin/:path*', '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|webp|avif|svg|ico|mp4|webm|woff|woff2|ttf|otf|css|js|map|txt|xml|json)$).*)'],
};
