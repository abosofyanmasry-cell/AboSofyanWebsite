// ============================================================
// Server Action — Contact Form Submission (Mock)
// ============================================================

'use server';

import { headers } from 'next/headers';
import { z } from 'zod';
import { rateLimit, getClientIp } from '@/lib/security';

const contactSchema = z.object({
  name: z.string().trim().min(2, 'الاسم يجب أن يكون أكثر من حرفين').max(80, 'الاسم طويل جدًا'),
  email: z.string().trim().email('البريد الإلكتروني غير صحيح').max(254),
  phone: z.string().trim().max(20).optional(),
  subject: z.string().trim().min(2, 'الرجاء اختيار الموضوع').max(120),
  message: z.string().trim().min(10, 'الرسالة يجب أن تكون أكثر من 10 أحرف').max(2000, 'الرسالة طويلة جدًا'),
});

export type ContactFormState = {
  success: boolean;
  error?: string;
  errors?: Record<string, string[]>;
};

export async function submitContactForm(
  prevState: ContactFormState | null,
  formData: FormData
): Promise<ContactFormState> {
  // حماية من السبام: 5 رسائل/ساعة لكل IP
  const ip = getClientIp(await headers());
  if (!rateLimit(`contact:${ip}`, 5, 60 * 60 * 1000).ok) {
    return { success: false, error: 'عدد الرسائل كبير، حاول مرة أخرى بعد قليل' };
  }

  // Simulate network delay
  await new Promise((resolve) => setTimeout(resolve, 1000));

  const raw = {
    name: formData.get('name') as string,
    email: formData.get('email') as string,
    phone: formData.get('phone') as string,
    subject: formData.get('subject') as string,
    message: formData.get('message') as string,
  };

  const result = contactSchema.safeParse(raw);

  if (!result.success) {
    return {
      success: false,
      errors: result.error.flatten().fieldErrors,
    };
  }

  // MOCK: Log to console instead of saving to database
  // (لا نسجّل البيانات الشخصية في اللوجز)
  console.log('[Mock] Contact form submitted, subject:', result.data.subject);

  return { success: true };
}
