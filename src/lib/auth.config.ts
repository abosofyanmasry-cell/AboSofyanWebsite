import type { NextAuthConfig } from 'next-auth';

// نجبر النظام يستخدم أسماء كوكيز ثابتة و attributes ثابتة بدل ما NextAuth
// يحدّدها تلقائيًا (heuristic) بناءً على البروتوكول اللي بيشوفه في كل
// request. خلف Vercel/أي proxy، ممكن الـ heuristic ده يختلف من request
// لتاني (أحيانًا https وأحيانًا http داخليًا)، فيتكوّن اسم كوكي مختلف
// (__Secure-authjs.session-token مقابل authjs.session-token) في كل مرة.
// النتيجة: تسجيل الخروج بيمسح كوكي باسم معين، لكن الكوكي الفعلي اللي
// شغال معاه المتصفح اسمه مختلف شوية فيفضل موجود = تسجيل دخول تلقائي
// فوري بعد تسجيل الخروج. تثبيت الإعدادات هنا بيقفل الاحتمال ده تمامًا.
const useSecureCookies = process.env.NODE_ENV === 'production';
const cookiePrefix = useSecureCookies ? '__Secure-' : '';

export const authConfig = {
  trustHost: true,
  // الجلسة 7 أيام فقط (الافتراضي 30 يومًا) — تُجدَّد تلقائيًا مع النشاط كل 24 ساعة
  session: { strategy: 'jwt', maxAge: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
  pages: {
    signIn: '/',
  },
  useSecureCookies,
  cookies: {
    sessionToken: {
      name: `${cookiePrefix}authjs.session-token`,
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: useSecureCookies,
      },
    },
    callbackUrl: {
      name: `${cookiePrefix}authjs.callback-url`,
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: useSecureCookies,
      },
    },
    csrfToken: {
      // ملحوظة: توكن الـ CSRF لازم يكون __Host- مش __Secure- حسب مواصفات Auth.js
      name: `${useSecureCookies ? '__Host-' : ''}authjs.csrf-token`,
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: useSecureCookies,
      },
    },
  },
  providers: [],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.avatar = (user as { avatar?: string }).avatar;
      }
      // يسمح بتحديث الصورة/الاسم في الجلسة فورًا بعد التعديل بدون تسجيل خروج/دخول
      if (trigger === 'update' && session?.avatar !== undefined) {
        token.avatar = session.avatar;
      }
      if (trigger === 'update' && session?.name !== undefined) {
        token.name = session.name;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.avatar = token.avatar as string | undefined;
        session.user.impersonatedBy = token.impersonatorId
          ? { id: token.impersonatorId, name: token.impersonatorName ?? '' }
          : undefined;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
