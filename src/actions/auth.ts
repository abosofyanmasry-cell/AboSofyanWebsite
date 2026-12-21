'use server';

import { z } from 'zod';
import { connectToDatabase } from '@/lib/mongodb';
import { User } from '@/models/User';
import { hashPassword, verifyPassword } from '@/lib/password';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import { rateLimit, getClientIp, isSafeImageUrl } from '@/lib/security';

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'الاسم الكامل مطلوب').max(80, 'الاسم طويل جدًا'),
    email: z.string().trim().email('البريد الإلكتروني غير صحيح').max(254, 'البريد الإلكتروني طويل جدًا'),
    password: z
      .string()
      .min(8, 'كلمة المرور يجب أن تكون 8 أحرف على الأقل')
      .max(128, 'كلمة المرور طويلة جدًا')
      .refine((v) => /[A-Za-z\u0600-\u06FF]/.test(v) && /\d/.test(v), {
        message: 'كلمة المرور يجب أن تحتوي على حروف وأرقام',
      }),
    confirmPassword: z.string().min(1, 'تأكيد كلمة المرور مطلوب'),
    agreeTerms: z
      .string()
      .transform((val) => val === 'on' || val === 'true')
      .refine((val) => val, { message: 'الرجاء الموافقة على الشروط' }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'كلمة المرور غير متطابقة',
    path: ['confirmPassword'],
  });

export type RegisterFormState = {
  success: boolean;
  error?: string;
  errors?: Record<string, string[]>;
};

export async function registerUser(
  prevState: RegisterFormState | null,
  formData: FormData
): Promise<RegisterFormState> {
  const raw = {
    fullName: formData.get('fullName') as string,
    email: formData.get('email') as string,
    password: formData.get('password') as string,
    confirmPassword: formData.get('confirmPassword') as string,
    agreeTerms: formData.get('agreeTerms') as string,
  };

  // حماية من إنشاء حسابات بالجملة: 5 حسابات/ساعة لكل IP
  const ip = getClientIp(await headers());
  if (!rateLimit(`register:${ip}`, 5, 60 * 60 * 1000).ok) {
    return { success: false, error: 'محاولات كثيرة، حاول مرة أخرى بعد قليل' };
  }

  const result = registerSchema.safeParse(raw);

  if (!result.success) {
    return {
      success: false,
      errors: result.error.flatten().fieldErrors,
    };
  }

  try {
    await connectToDatabase();

    const existingUser = await User.findOne({ email: result.data.email.toLowerCase() });
    if (existingUser) {
      return {
        success: false,
        error: 'البريد الإلكتروني مسجل بالفعل',
      };
    }

    const hashedPassword = await hashPassword(result.data.password);

    await User.create({
      name: result.data.fullName,
      email: result.data.email.toLowerCase(),
      password: hashedPassword,
    });

    return { success: true };
  } catch (err) {
    console.error('[Register] Error:', err);
    return {
      success: false,
      error: 'حدث خطأ أثناء إنشاء الحساب',
    };
  }
}

export async function getMyProfile(): Promise<{ name: string; email: string; phone?: string; avatar?: string } | null> {
  const session = await auth();
  if (!session?.user?.id) return null;

  try {
    await connectToDatabase();
    const user = (await User.findById(session.user.id)
      .select('name email phone avatar')
      .lean()) as { name?: string; email?: string; phone?: string; avatar?: string } | null;
    if (!user) return null;
    return {
      name: user.name ?? '',
      email: user.email ?? '',
      phone: user.phone,
      avatar: user.avatar,
    };
  } catch (err) {
    console.error('[getMyProfile] Error:', err);
    return null;
  }
}

// ─── Update Profile (Dashboard) ────────────────────────────────

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'الاسم مطلوب').max(80, 'الاسم طويل جدًا'),
  email: z.string().trim().email('البريد الإلكتروني غير صحيح').max(254, 'البريد الإلكتروني طويل جدًا'),
  phone: z
    .string()
    .trim()
    .max(20, 'رقم الهاتف طويل جدًا')
    .regex(/^[+\d\s()-]*$/, 'رقم الهاتف غير صحيح')
    .optional(),
  password: z
    .string()
    .min(8, 'كلمة المرور يجب أن تكون 8 أحرف على الأقل')
    .max(128, 'كلمة المرور طويلة جدًا')
    .optional()
    .or(z.literal('')),
  currentPassword: z.string().max(128, 'كلمة المرور طويلة جدًا').optional(),
});

export type UpdateProfileState = {
  success: boolean;
  error?: string;
  errors?: Record<string, string>;
  email?: string;
};

export async function updateProfile(data: {
  name: string;
  email: string;
  phone?: string;
  password?: string;
  currentPassword?: string;
}): Promise<UpdateProfileState> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: 'يجب تسجيل الدخول أولاً' };
  }

  if (!rateLimit(`profile:${session.user.id}`, 10, 15 * 60 * 1000).ok) {
    return { success: false, error: 'محاولات كثيرة، حاول مرة أخرى بعد قليل' };
  }

  const result = updateProfileSchema.safeParse(data);
  if (!result.success) {
    const errors: Record<string, string> = {};
    for (const issue of result.error.issues) {
      errors[String(issue.path[0])] = issue.message;
    }
    return { success: false, errors };
  }

  try {
    await connectToDatabase();

    const normalizedEmail = result.data.email.trim().toLowerCase();

    // ── Ensure the new email isn't already used by another account ──
    const existing = await User.findOne({ email: normalizedEmail }).select('_id').lean();
    if (existing && String((existing as { _id: unknown })._id) !== session.user.id) {
      return {
        success: false,
        errors: { email: 'هذا البريد الإلكتروني مستخدم بالفعل' },
      };
    }

    // ── تغيير الإيميل أو كلمة المرور يتطلب كلمة المرور الحالية ──
    const me = (await User.findById(session.user.id).select('email password').lean()) as {
      email: string;
      password?: string;
    } | null;
    if (!me) return { success: false, error: 'الحساب غير موجود' };

    const sensitive = normalizedEmail !== me.email || Boolean(result.data.password);
    if (sensitive && me.password) {
      const current = result.data.currentPassword;
      if (!current || !(await verifyPassword(current, me.password))) {
        return {
          success: false,
          errors: { currentPassword: 'كلمة المرور الحالية غير صحيحة' },
        };
      }
    }

    const update: { name: string; email: string; phone?: string; password?: string } = {
      name: result.data.name,
      email: normalizedEmail,
      phone: result.data.phone,
    };

    if (result.data.password) {
      update.password = await hashPassword(result.data.password);
    }

    await User.findByIdAndUpdate(session.user.id, update);

    return { success: true, email: normalizedEmail };
  } catch (err) {
    console.error('[updateProfile] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء حفظ التغييرات' };
  }
}

// ─── Update Avatar (Dashboard) ─────────────────────────────────

export async function updateMyAvatar(avatarUrl: string): Promise<{ success: boolean; error?: string }> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: 'يجب تسجيل الدخول أولاً' };
  }

  // نقبل فقط روابط https من Cloudinary/Google (يمنع حقن روابط تتبّع أو محتوى خارجي)
  if (!isSafeImageUrl(avatarUrl)) {
    return { success: false, error: 'رابط الصورة غير مسموح' };
  }

  try {
    await connectToDatabase();
    await User.findByIdAndUpdate(session.user.id, { avatar: avatarUrl });
    return { success: true };
  } catch (err) {
    console.error('[updateMyAvatar] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء حفظ الصورة' };
  }
}

