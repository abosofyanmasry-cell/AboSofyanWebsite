'use server';

import { auth } from '@/lib/auth';
import { connectToDatabase } from '@/lib/mongodb';
import { User, IUser } from '@/models/User';
import { SiteContent } from '@/models/SiteContent';
import { isCurrentUserOwner, isCurrentUserAdmin } from '@/actions/site-content';

export interface ManagerDTO {
  _id: string;
  name: string;
  email: string;
  addedAt: Date;
}

/**
 * قائمة المدراء الإضافيين — لا يستطيع رؤيتها إلا المدير الرئيسي (صاحب
 * ADMIN_EMAIL). أي مدير إضافي يحاول استدعاء هذه الدالة يحصل على مصفوفة
 * فارغة، فلا يعرف بوجود مدراء آخرين ولا حتى بوجود هذه الميزة أصلًا.
 */
export async function getManagers(): Promise<ManagerDTO[]> {
  const isOwner = await isCurrentUserOwner();
  if (!isOwner) return [];

  try {
    await connectToDatabase();
    const managers = await User.find({ role: 'manager' })
      .select('name email createdAt')
      .sort({ createdAt: -1 })
      .lean();

    return (managers as unknown as IUser[]).map((m) => ({
      _id: (m._id as unknown as { toString(): string }).toString(),
      name: m.name,
      email: m.email,
      addedAt: m.createdAt,
    }));
  } catch (err) {
    console.error('[getManagers] Error:', err);
    return [];
  }
}

/**
 * إضافة مدير جديد بالبريد الإلكتروني. إن كان لديه حساب بالفعل (سجّل دخول
 * من قبل) تُمنح صلاحياته فورًا. إن لم يكن لديه حساب بعد، يُنشأ له حساب
 * "معلّق" فارغ، وحين يسجّل الدخول لاحقًا (عبر Google بنفس البريد) يجد
 * حسابه جاهزًا بصلاحيات المدير دون أي إعداد إضافي.
 */
export async function addManager(
  email: string
): Promise<{ success: boolean; error?: string }> {
  const isOwner = await isCurrentUserOwner();
  if (!isOwner) {
    return { success: false, error: 'غير مصرح لك بإضافة مدراء' };
  }

  const normalizedEmail = email.toLowerCase().trim();
  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    return { success: false, error: 'البريد الإلكتروني غير صالح' };
  }

  const ownerEmail = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  if (normalizedEmail === ownerEmail) {
    return { success: false, error: 'هذا البريد هو بريد المدير الرئيسي بالفعل' };
  }

  try {
    await connectToDatabase();
    const existing = await User.findOne({ email: normalizedEmail });

    if (existing) {
      if (existing.role === 'manager') {
        return { success: false, error: 'هذا المستخدم مدير بالفعل' };
      }
      existing.role = 'manager';
      await existing.save();
      return { success: true };
    }

    await User.create({
      name: normalizedEmail.split('@')[0],
      email: normalizedEmail,
      role: 'manager',
      provider: 'pending',
    });
    return { success: true };
  } catch (err) {
    console.error('[addManager] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء إضافة المدير' };
  }
}

/** إلغاء صلاحيات مدير — يبقى الحساب نفسه لكن يعود مستخدمًا عاديًا */
export async function removeManager(
  userId: string
): Promise<{ success: boolean; error?: string }> {
  const isOwner = await isCurrentUserOwner();
  if (!isOwner) {
    return { success: false, error: 'غير مصرح لك بإزالة مدراء' };
  }

  try {
    await connectToDatabase();
    await User.updateOne({ _id: userId, role: 'manager' }, { $set: { role: 'user' } });
    return { success: true };
  } catch (err) {
    console.error('[removeManager] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء إزالة المدير' };
  }
}

// ============================================================
// مدرب الدردشة — الشخص الوحيد الذي يظهر للطلاب ويقدر يرد عليهم في
// الدردشة وجروبات الدورات. يختاره المدير الرئيسي فقط من بين نفسه أو
// أحد المدراء الإضافيين. باقي المدراء لا يظهرون للطلاب ولا يقدرون
// يفتحوا صفحات الدردشة حتى لو كانت لهم صلاحيات كاملة في باقي اللوحة.
// ============================================================

export interface ChatTrainerOptionDTO {
  email: string;
  name: string;
  isActive: boolean;
}

/** خيارات مدرب الدردشة (المدير الرئيسي + كل المدراء) — للمدير الرئيسي فقط */
export async function getChatTrainerOptions(): Promise<ChatTrainerOptionDTO[]> {
  const isOwner = await isCurrentUserOwner();
  if (!isOwner) return [];

  try {
    await connectToDatabase();
    const ownerEmail = process.env.ADMIN_EMAIL?.toLowerCase().trim();
    const session = await auth();

    const [siteContent, ownerUser, managers] = await Promise.all([
      SiteContent.findOne({ key: 'main' }).select('chatTrainerEmail').lean<{ chatTrainerEmail?: string } | null>(),
      ownerEmail ? User.findOne({ email: ownerEmail }).select('name email').lean<{ name?: string; email?: string } | null>() : null,
      User.find({ role: 'manager' }).select('name email').sort({ createdAt: -1 }).lean(),
    ]);

    const activeEmail = siteContent?.chatTrainerEmail || ownerEmail;
    const options: ChatTrainerOptionDTO[] = [];

    if (ownerEmail) {
      options.push({
        email: ownerEmail,
        name: ownerUser?.name || session?.user?.name || 'المدير الرئيسي',
        isActive: activeEmail === ownerEmail,
      });
    }

    for (const m of managers as unknown as IUser[]) {
      options.push({
        email: m.email,
        name: m.name,
        isActive: activeEmail === m.email,
      });
    }

    return options;
  } catch (err) {
    console.error('[getChatTrainerOptions] Error:', err);
    return [];
  }
}

/** تحديد مدرب الدردشة — للمدير الرئيسي فقط، ولازم يكون البريد لنفسه أو لأحد المدراء */
export async function setChatTrainer(email: string): Promise<{ success: boolean; error?: string }> {
  const isOwner = await isCurrentUserOwner();
  if (!isOwner) {
    return { success: false, error: 'غير مصرح لك بتحديد مدرب الدردشة' };
  }

  const normalizedEmail = email.toLowerCase().trim();
  const ownerEmail = process.env.ADMIN_EMAIL?.toLowerCase().trim();

  try {
    await connectToDatabase();
    if (normalizedEmail !== ownerEmail) {
      const manager = await User.findOne({ email: normalizedEmail, role: 'manager' }).select('_id').lean();
      if (!manager) {
        return { success: false, error: 'هذا البريد ليس مدير رئيسي ولا مدير مُضاف' };
      }
    }

    await SiteContent.findOneAndUpdate(
      { key: 'main' },
      { $set: { chatTrainerEmail: normalizedEmail } },
      { upsert: true, setDefaultsOnInsert: true }
    );
    trainerCache = null; // تطبيق التغيير فورًا
    return { success: true };
  } catch (err) {
    console.error('[setChatTrainer] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء تحديد مدرب الدردشة' };
  }
}

/**
 * هل المستخدم الحالي هو مدرب الدردشة النشط؟ يُستخدم بدل isCurrentUserAdmin
 * في كل ما يخص الدردشة وجروبات الدورات تحديدًا، حتى لا يظهر أو يقدر يرد
 * أي مدير غير المُعيَّن لهذه المهمة. الافتراضي (قبل أي اختيار) هو المدير
 * الرئيسي نفسه.
 */
export async function isCurrentUserChatTrainer(): Promise<boolean> {
  const session = await auth();
  const userEmail = session?.user?.email?.toLowerCase().trim();
  if (!userEmail) return false;

  const activeEmail = await getActiveChatTrainerEmail();
  return !!activeEmail && activeEmail === userEmail;
}

// كاش 15 ثانية لبريد مدرب الدردشة (يُسأل عنه في كل إشعار/شارة/محادثة). يُمسح فور تغيير المدرب في نفس الـ instance.
const TRAINER_CACHE_TTL_MS = 15_000;
let trainerCache: { email: string | undefined; exp: number } | null = null;

/** بريد مدرب الدردشة النشط حاليًا */
export async function getActiveChatTrainerEmail(): Promise<string | undefined> {
  try {
    if (trainerCache && trainerCache.exp > Date.now()) return trainerCache.email;
    await connectToDatabase();
    const ownerEmail = process.env.ADMIN_EMAIL?.toLowerCase().trim();
    const siteContent = await SiteContent.findOne({ key: 'main' })
      .select('chatTrainerEmail')
      .lean<{ chatTrainerEmail?: string } | null>();
    const email = siteContent?.chatTrainerEmail || ownerEmail;
    trainerCache = { email, exp: Date.now() + TRAINER_CACHE_TTL_MS };
    return email;
  } catch (err) {
    console.error('[getActiveChatTrainerEmail] Error:', err);
    return process.env.ADMIN_EMAIL?.toLowerCase().trim();
  }
}

/** اسم مدرب الدردشة النشط حاليًا — لعرضه للطالب في رأس شاشة الدردشة */
export async function getActiveChatTrainerName(): Promise<string> {
  try {
    await connectToDatabase();
    const activeEmail = await getActiveChatTrainerEmail();
    if (!activeEmail) return 'المدرب';

    const trainer = await User.findOne({ email: activeEmail }).select('name').lean<{ name?: string } | null>();
    return trainer?.name || 'المدرب';
  } catch (err) {
    console.error('[getActiveChatTrainerName] Error:', err);
    return 'المدرب';
  }
}

// ============================================================
// مشرفو التعليقات (supervisor) — على عكس المدراء، أي مدير (بما فيهم
// المدير الرئيسي) يقدر يضيف مشرفين، وقائمة المشرفين مشتركة يراها كل
// المدراء معًا (مش سرّية زي قائمة المدراء). المشرف له صلاحية واحدة فقط:
// الدخول لكل الدورات ومتابعة تعليقات الدروس — حذفها أو الإعجاب بها —
// واستقبال إشعار بأي تعليق جديد. لا صلاحيات له في باقي لوحة التحكم.
// ============================================================

export interface SupervisorDTO {
  _id: string;
  name: string;
  email: string;
  addedAt: Date;
}

/** قائمة المشرفين — مرئية لأي مدير أو المدير الرئيسي */
export async function getSupervisors(): Promise<SupervisorDTO[]> {
  const isAdmin = await isCurrentUserAdmin();
  if (!isAdmin) return [];

  try {
    await connectToDatabase();
    const supervisors = await User.find({ role: 'supervisor' })
      .select('name email createdAt')
      .sort({ createdAt: -1 })
      .lean();

    return (supervisors as unknown as IUser[]).map((s) => ({
      _id: (s._id as unknown as { toString(): string }).toString(),
      name: s.name,
      email: s.email,
      addedAt: s.createdAt,
    }));
  } catch (err) {
    console.error('[getSupervisors] Error:', err);
    return [];
  }
}

/**
 * إضافة مشرف جديد بالبريد الإلكتروني — يقدر يضيفه أي مدير أو المدير الرئيسي.
 * نفس منطق إضافة المدراء: لو له حساب بالفعل تُمنح صلاحيته فورًا، وإلا يُنشأ
 * له حساب معلّق يفعّل تلقائيًا عند أول تسجيل دخول بنفس البريد.
 */
export async function addSupervisor(
  email: string
): Promise<{ success: boolean; error?: string }> {
  const isAdmin = await isCurrentUserAdmin();
  if (!isAdmin) {
    return { success: false, error: 'غير مصرح لك بإضافة مشرفين' };
  }

  const normalizedEmail = email.toLowerCase().trim();
  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    return { success: false, error: 'البريد الإلكتروني غير صالح' };
  }

  const ownerEmail = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  if (normalizedEmail === ownerEmail) {
    return { success: false, error: 'هذا البريد هو بريد المدير الرئيسي بالفعل' };
  }

  try {
    await connectToDatabase();
    const existing = await User.findOne({ email: normalizedEmail });

    if (existing) {
      if (existing.role === 'manager') {
        return { success: false, error: 'هذا المستخدم مدير بالفعل وله صلاحيات أشمل' };
      }
      if (existing.role === 'supervisor') {
        return { success: false, error: 'هذا المستخدم مشرف بالفعل' };
      }
      existing.role = 'supervisor';
      await existing.save();
      return { success: true };
    }

    await User.create({
      name: normalizedEmail.split('@')[0],
      email: normalizedEmail,
      role: 'supervisor',
      provider: 'pending',
    });
    return { success: true };
  } catch (err) {
    console.error('[addSupervisor] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء إضافة المشرف' };
  }
}

/** إلغاء صلاحيات مشرف — يقدر يفعلها أي مدير أو المدير الرئيسي */
export async function removeSupervisor(
  userId: string
): Promise<{ success: boolean; error?: string }> {
  const isAdmin = await isCurrentUserAdmin();
  if (!isAdmin) {
    return { success: false, error: 'غير مصرح لك بإزالة مشرفين' };
  }

  try {
    await connectToDatabase();
    await User.updateOne({ _id: userId, role: 'supervisor' }, { $set: { role: 'user' } });
    return { success: true };
  } catch (err) {
    console.error('[removeSupervisor] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء إزالة المشرف' };
  }
}
