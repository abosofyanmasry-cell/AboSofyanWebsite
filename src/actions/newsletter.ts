// ============================================================
// Server Action — Newsletter Subscription (Mock)
// ============================================================

'use server';

import { headers } from 'next/headers';
import { z } from 'zod';
import { rateLimit, getClientIp } from '@/lib/security';

const newsletterSchema = z.object({
  email: z.string().trim().email('البريد الإلكتروني غير صحيح').max(254),
});

export type NewsletterFormState = {
  success: boolean;
  error?: string;
  errors?: Record<string, string[]>;
};

export async function subscribeNewsletter(
  prevState: NewsletterFormState | null,
  formData: FormData
): Promise<NewsletterFormState> {
  const ip = getClientIp(await headers());
  if (!rateLimit(`newsletter:${ip}`, 5, 60 * 60 * 1000).ok) {
    return { success: false, error: 'محاولات كثيرة، حاول مرة أخرى بعد قليل' };
  }

  // Simulate network delay
  await new Promise((resolve) => setTimeout(resolve, 800));

  const raw = {
    email: formData.get('email') as string,
  };

  const result = newsletterSchema.safeParse(raw);

  if (!result.success) {
    return {
      success: false,
      errors: result.error.flatten().fieldErrors,
    };
  }

  // MOCK: Log to console instead of saving to database
  // (لا نسجّل الإيميل في اللوجز)
  console.log('[Mock] Newsletter subscription received');

  return { success: true };
}
