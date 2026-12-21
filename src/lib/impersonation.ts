import mongoose from 'mongoose';
import type { JWT } from 'next-auth/jwt';
import { connectToDatabase } from '@/lib/mongodb';
import { User } from '@/models/User';
import { ImpersonationLog } from '@/models/ImpersonationLog';

interface LeanUser {
  _id: unknown;
  name?: string;
  email?: string;
  avatar?: string;
  role?: string;
}

const ownerEmail = () => process.env.ADMIN_EMAIL?.toLowerCase().trim();

/**
 * من يحق له الدخول بحساب طالب؟ المدير الرئيسي، أي مدير (role: manager)،
 * ومدرب الدردشة النشط. المشرفون (supervisor) والطلاب لا يحق لهم.
 * يعتمد على معرّف المستخدم الحقيقي من قاعدة البيانات (وليس من المتصفح).
 */
export async function canImpersonate(realUserId: string): Promise<boolean> {
  if (!mongoose.isValidObjectId(realUserId)) return false;
  await connectToDatabase();
  const real = await User.findById(realUserId).select('email role').lean<LeanUser | null>();
  if (!real?.email) return false;

  const email = real.email.toLowerCase().trim();
  if (email === ownerEmail()) return true;
  if (real.role === 'manager') return true;

  const { getActiveChatTrainerEmail } = await import('@/actions/managers');
  const trainerEmail = await getActiveChatTrainerEmail();
  return !!trainerEmail && trainerEmail === email;
}

export type ImpersonationCheck =
  | { ok: true; target: { id: string; name: string; email: string; avatar?: string }; actor: { id: string; email: string } }
  | { ok: false; error: string };

/** يتحقق من الصلاحية ومن أن الحساب المستهدف طالب عادي (لا مدير ولا مشرف ولا المالك) */
export async function checkImpersonation(realUserId: string, targetId: string): Promise<ImpersonationCheck> {
  if (!(await canImpersonate(realUserId))) {
    return { ok: false, error: 'غير مصرح لك بالدخول بحساب طالب' };
  }
  if (!mongoose.isValidObjectId(targetId)) {
    return { ok: false, error: 'معرّف الطالب غير صالح' };
  }
  if (targetId === realUserId) {
    return { ok: false, error: 'لا يمكنك الدخول بحسابك نفسه' };
  }

  await connectToDatabase();
  const [target, actor] = await Promise.all([
    User.findById(targetId).select('name email avatar role').lean<LeanUser | null>(),
    User.findById(realUserId).select('email').lean<LeanUser | null>(),
  ]);
  if (!target || !target.email || !actor?.email) {
    return { ok: false, error: 'لم يتم العثور على هذا الطالب' };
  }
  if (target.role && target.role !== 'user') {
    return { ok: false, error: 'لا يمكن الدخول بحساب مدير أو مشرف' };
  }
  if (target.email.toLowerCase().trim() === ownerEmail()) {
    return { ok: false, error: 'لا يمكن الدخول بحساب المدير الرئيسي' };
  }

  return {
    ok: true,
    target: { id: targetId, name: target.name ?? '', email: target.email, avatar: target.avatar },
    actor: { id: realUserId, email: actor.email },
  };
}

/**
 * تُستدعى من jwt callback عند trigger === 'update'.
 *  - request = { userId } → بدء/تبديل الدخول بحساب طالب (بعد التحقق من الصلاحية)
 *  - request = null       → الرجوع لحساب المدير الحقيقي
 * أي طلب غير صالح يُتجاهل ويرجع التوكن كما هو.
 */
export async function applyImpersonation(token: JWT, request: unknown): Promise<JWT> {
  try {
    const realId = token.impersonatorId ?? token.id;
    if (!realId) return token;

    // ── الخروج: نرجع لهوية المدير المحفوظة داخل التوكن المشفّر ──
    if (request === null) {
      if (!token.impersonatorId) return token;
      await connectToDatabase();
      const real = await User.findById(token.impersonatorId)
        .select('name email avatar')
        .lean<LeanUser | null>();
      if (!real) return token;

      await ImpersonationLog.updateMany(
        { actorId: token.impersonatorId, endedAt: { $exists: false } },
        { $set: { endedAt: new Date() } }
      );

      token.id = token.impersonatorId;
      token.name = real.name;
      token.email = real.email;
      token.avatar = real.avatar;
      token.picture = real.avatar;
      delete token.impersonatorId;
      delete token.impersonatorName;
      return token;
    }

    // ── الدخول / التبديل ──
    const targetId = (request as { userId?: unknown } | undefined)?.userId;
    if (typeof targetId !== 'string') return token;

    const check = await checkImpersonation(realId, targetId);
    if (!check.ok) return token;

    if (!token.impersonatorId) {
      token.impersonatorId = realId;
      token.impersonatorName = token.name ?? '';
    } else {
      // تبديل من طالب لآخر: نغلق السجل السابق
      await ImpersonationLog.updateMany(
        { actorId: realId, endedAt: { $exists: false } },
        { $set: { endedAt: new Date() } }
      );
    }

    await ImpersonationLog.create({
      actorId: realId,
      actorEmail: check.actor.email,
      targetId: check.target.id,
      targetEmail: check.target.email,
    });

    token.id = check.target.id;
    token.name = check.target.name;
    token.email = check.target.email;
    token.avatar = check.target.avatar;
    token.picture = check.target.avatar;
    return token;
  } catch (err) {
    console.error('[applyImpersonation] Error:', err);
    return token;
  }
}
