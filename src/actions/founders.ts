// ============================================================
// Server Action — Founder Registration (Mock)
// ============================================================

'use server';

import { z } from 'zod';

const founderSchema = z.object({
  fullName: z.string().min(2, 'الاسم الكامل مطلوب'),
  mobile: z.string().min(8, 'رقم الهاتف مطلوب'),
  company: z.string().min(2, 'اسم الشركة مطلوب'),
  linkedIn: z.string().optional(),
  email: z.string().email('البريد الإلكتروني غير صحيح'),
    selectedPackage: z.enum(['go-through', 'deep-in'], {
    error: 'الرجاء اختيار الباقة',
  }),
});

export type FounderFormState = {
  success: boolean;
  error?: string;
  errors?: Record<string, string[]>;
  whatsappUrl?: string;
};

export async function registerFounder(
  prevState: FounderFormState | null,
  formData: FormData
): Promise<FounderFormState> {
  // Simulate network delay
  await new Promise((resolve) => setTimeout(resolve, 1200));

  const raw = {
    fullName: formData.get('fullName') as string,
    mobile: formData.get('mobile') as string,
    company: formData.get('company') as string,
    linkedIn: formData.get('linkedIn') as string,
    email: formData.get('email') as string,
    selectedPackage: formData.get('selectedPackage') as string,
  };

  const result = founderSchema.safeParse(raw);

  if (!result.success) {
    console.log('[Mock] Founder registration validation failed:', result.error.flatten().fieldErrors);
    return {
      success: false,
      errors: result.error.flatten().fieldErrors,
    };
  }

  // MOCK: Log to console instead of saving to database
  console.log('[Mock] Founder registration:', JSON.stringify(result.data, null, 2));

  // Generate WhatsApp redirect URL with registration details
  const packageLabel =
    result.data.selectedPackage === 'go-through' ? 'Go Through - 15,500 ج.م' : 'Deep In - 19,200 ج.م';
  const message = `تسجيل جديد في برنامج For Founders:
الاسم: ${result.data.fullName}
الهاتف: ${result.data.mobile}
الشركة: ${result.data.company}
البريد: ${result.data.email}
الباقة: ${packageLabel}`;

  const whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '+201080044424';
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;

  return { success: true, whatsappUrl };
}
