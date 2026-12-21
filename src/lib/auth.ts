import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import Google from 'next-auth/providers/google';
import { authConfig } from '@/lib/auth.config';
import { rateLimit, getClientIp } from '@/lib/security';

export const { handlers, signIn, signOut, auth, unstable_update } = NextAuth({
  ...authConfig,
  callbacks: {
    ...authConfig.callbacks,
    async jwt(params) {
      const token = await authConfig.callbacks.jwt(params);
      // الدخول/الخروج من حساب طالب — التحقق من الصلاحية يتم داخل applyImpersonation
      // على السيرفر (لا نثق بأي قيمة قادمة من المتصفح)
      if (params.trigger === 'update' && params.session && 'impersonate' in params.session) {
        const { applyImpersonation } = await import('@/lib/impersonation');
        return applyImpersonation(token, (params.session as { impersonate?: unknown }).impersonate);
      }
      return token;
    },
    async signIn({ user, account, profile }) {
      // نقبل دخول Google فقط لو Google نفسه أكّد ملكية الإيميل
      if (account?.provider === 'google' && (profile as { email_verified?: boolean } | undefined)?.email_verified !== true) {
        return false;
      }

      const { connectToDatabase } = await import('@/lib/mongodb');
      const { User } = await import('@/models/User');
      await connectToDatabase();

      if (account?.provider === 'google' && user.email) {
        const email = user.email.toLowerCase();
        let dbUser = await User.findOne({ email });

        if (!dbUser) {
          dbUser = await User.create({
            name: user.name || 'مستخدم',
            email,
            avatar: user.image || undefined,
            provider: 'google',
            lastSeenAt: new Date(),
          });
        } else {
          if (!dbUser.avatar && user.image) {
            dbUser.avatar = user.image;
          }
          dbUser.lastSeenAt = new Date();
          await dbUser.save();
        }

        // نستبدل معرّف وصورة Google بمعرّف وصورة قاعدة بياناتنا حتى تُستخدم في jwt callback
        user.id = dbUser._id.toString();
        (user as { avatar?: string }).avatar = dbUser.avatar;
      } else if (user.id) {
        // تسجيل دخول بالبريد وكلمة المرور — نحدّث آخر ظهور كمان
        await User.findByIdAndUpdate(user.id, { $set: { lastSeenAt: new Date() } });
      }
      return true;
    },
  },
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    }),
    Credentials({
      credentials: {
        email: { label: 'البريد الإلكتروني', type: 'email' },
        password: { label: 'كلمة المرور', type: 'password' },
      },
      async authorize(credentials, request) {
        if (!credentials?.email || !credentials?.password) return null;
        if (typeof credentials.email !== 'string' || typeof credentials.password !== 'string') return null;

        const email = credentials.email.toLowerCase().trim();
        const password = credentials.password;
        // حدود منطقية (الطول الكبير = استهلاك CPU)
        if (email.length > 254 || password.length > 128) return null;

        // ── حماية من تخمين كلمات المرور (Brute-force) ──
        // 8 محاولات/15 دقيقة لكل إيميل، و40 محاولة/15 دقيقة لكل IP
        const ip = getClientIp(request.headers);
        const win = 15 * 60 * 1000;
        if (!rateLimit(`login:email:${email}`, 8, win).ok) return null;
        if (!rateLimit(`login:ip:${ip}`, 40, win).ok) return null;

        try {
          const { verifyPassword, needsRehash, hashPassword, fakeVerify } = await import('@/lib/password');
          const { connectToDatabase } = await import('@/lib/mongodb');
          const { User } = await import('@/models/User');

          await connectToDatabase();

          const user = await User.findOne({ email });
          if (!user || !user.password) {
            await fakeVerify(password); // نفس زمن الحالة الصحيحة
            return null;
          }

          const isValid = await verifyPassword(password, user.password);
          if (!isValid) return null;

          // ترقية الهاش القديم — فشلها لا يمنع تسجيل الدخول
          if (needsRehash(user.password)) {
            try {
              await User.updateOne(
                { _id: user._id, password: user.password },
                { $set: { password: await hashPassword(password) } }
              );
            } catch (err) {
              console.error('[login] rehash failed:', err);
            }
          }

          return {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            avatar: user.avatar,
          };
        } catch {
          return null;
        }
      },
    }),
  ],
});
