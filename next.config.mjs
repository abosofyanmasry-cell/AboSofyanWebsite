const isProd = process.env.NODE_ENV === 'production';

// ─────────────────────────────────────────────────────────────
// Content-Security-Policy
// المصادر مبنية على ما يستخدمه الموقع فعليًا:
//  • Bunny Stream (دروس الفيديو)  • YouTube/Vimeo (فيديوهات ترويجية)
//  • Cloudinary (صور/ملفات)       • Meta Pixel
//  • mp3quran.net (مشغّل القرآن)  • Paymob (الدفع)  • Google (تسجيل الدخول)
// 'unsafe-inline' للسكربت ضروري حاليًا لأن Next.js وسكربتات layout.tsx inline.
// لو أضفت خدمة خارجية جديدة (تحليلات/خطوط/فيديو) أضف نطاقها هنا وإلا سيحجبها المتصفح.
// ─────────────────────────────────────────────────────────────
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isProd ? '' : " 'unsafe-eval'"} https://connect.facebook.net`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://res.cloudinary.com https://lh3.googleusercontent.com https://img.youtube.com https://i.ytimg.com https://www.facebook.com",
  "font-src 'self' data:",
  "media-src 'self' blob: data: https://res.cloudinary.com https://*.mp3quran.net",
  "connect-src 'self' https://www.facebook.com https://connect.facebook.net",
  "frame-src 'self' https://iframe.mediadelivery.net https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com https://accept.paymob.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://accounts.google.com https://accept.paymob.com",
  "frame-ancestors 'self'",
  ...(isProd ? ['upgrade-insecure-requests'] : []),
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // الميكروفون مسموح لنفس الموقع فقط (تسجيل الرسائل الصوتية في الدردشة)
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=(), usb=(), interest-cohort=()' },
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  ...(isProd
    ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' }]
    : []),
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false, // لا نكشف أن الموقع Next.js
  images: {
    formats: ['image/webp'], // AVIF يستهلك CPU أكثر بكثير عند الترميز
    deviceSizes: [640, 768, 1024, 1280, 1536],
    minimumCacheTTL: 60,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
    ],
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      // مسارات الـ API لا تُخزَّن مؤقتًا في المتصفح/الـ CDN
      { source: '/api/:path*', headers: [{ key: 'Cache-Control', value: 'no-store' }] },
    ];
  },
};

export default nextConfig;
