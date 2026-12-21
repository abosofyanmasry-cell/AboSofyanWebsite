'use client';

// ============================================================
// BuyNowButton — زر «اشترِ الآن / سجّل الآن» لكل دورة على حدة (بدون سلة).
// • دورة مدفوعة  → نافذة دفع للدورة: كود خصم + محفظة إلكترونية (Paymob) + واتساب.
// • دورة مجانية → «سجّل الآن» تسجّل الطالب مباشرة.
// • غير مسجّل دخول → يفتح نافذة تسجيل الدخول أولًا.
// ============================================================

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { MessageCircle, ShoppingBag, Smartphone, UserPlus, Tag, CheckCircle2 } from 'lucide-react';
import { Button, Modal, PriceDisplay } from '@/components/ui';
import { useAuthUIStore } from '@/store/auth-ui';
import { usePromo } from '@/components/layout/PromoProvider';
import { PaymentConfirmModal } from './PaymentConfirmModal';
import { CouponInput } from './CouponInput';
import { applyDiscountCode, registerDiscountCodeUsage } from '@/actions/discount-codes';
import { startWalletCheckout, enrollInFreeCourse } from '@/actions/payments';
import { getWhatsAppLink } from '@/lib/whatsapp';
import { formatPrice } from '@/lib/utils';
import type { Course } from '@/types';

// يُفعَّل بعد ضبط مفاتيح Paymob في متغيرات البيئة
const PAYMOB_WALLETS_ENABLED = process.env.NEXT_PUBLIC_PAYMOB_WALLETS_ENABLED === 'true';

interface AppliedDiscount {
  codeId: string;
  code: string;
  amount: number;
  finalTotal: number;
}

export interface BuyNowButtonProps {
  /** الدورة بسعرها الأصلي (الخصم الموسمي يُطبَّق هنا عند العرض والدفع) */
  course: Course;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  /** نص مخصص للزر (الافتراضي: اشترِ الآن / سجّل الآن) */
  label?: string;
}

export function BuyNowButton({ course: rawCourse, size = 'md', className, label }: BuyNowButtonProps) {
  const { data: session } = useSession();
  const router = useRouter();
  const { openLoginModal } = useAuthUIStore();
  const promo = usePromo();
  const course = useMemo(() => promo.applyToPrice(rawCourse._id, rawCourse), [promo, rawCourse]);

  const isFree = !(rawCourse.price > 0);
  const currency = (course.currency || 'EGP') as 'EGP' | 'USD';

  const [open, setOpen] = useState(false);
  const [whatsappOpen, setWhatsappOpen] = useState(false);
  const [couponState, setCouponState] = useState<'idle' | 'applying' | 'valid' | 'invalid'>('idle');
  const [couponError, setCouponError] = useState('');
  const [discount, setDiscount] = useState<AppliedDiscount | null>(null);
  const [walletLoading, setWalletLoading] = useState(false);
  const [freeLoading, setFreeLoading] = useState(false);
  const [error, setError] = useState('');

  const total = discount ? discount.finalTotal : course.price;

  const handleClick = async () => {
    if (!session) {
      openLoginModal();
      return;
    }
    setError('');
    if (isFree) {
      setFreeLoading(true);
      const res = await enrollInFreeCourse(rawCourse._id);
      setFreeLoading(false);
      if (res.success) {
        router.push(`/courses/${res.slug || rawCourse.slug}/watch`);
        router.refresh();
      } else {
        setError(res.error || 'تعذر التسجيل في الدورة');
        setOpen(true);
      }
      return;
    }
    setOpen(true);
  };

  const handleApplyCoupon = async (code: string) => {
    setCouponState('applying');
    setCouponError('');
    const result = await applyDiscountCode(code, [
      { price: course.price, originalPrice: course.originalPrice || rawCourse.price, quantity: 1 },
    ]);
    if (result.success && result.codeId && result.discountAmount !== undefined && result.finalTotal !== undefined) {
      setDiscount({
        codeId: result.codeId,
        code: code.trim().toUpperCase(),
        amount: result.discountAmount,
        finalTotal: result.finalTotal,
      });
      setCouponState('valid');
    } else {
      setDiscount(null);
      setCouponError(result.error || 'كود غير صالح');
      setCouponState('invalid');
    }
  };

  const handleWallet = async () => {
    setWalletLoading(true);
    setError('');
    try {
      const result = await startWalletCheckout({ courseIds: [rawCourse._id], discountCode: discount?.code });
      if (result.success && result.checkoutUrl) {
        window.location.href = result.checkoutUrl;
        return;
      }
      setError(result.error || 'تعذر بدء عملية الدفع');
    } catch {
      setError('حدث خطأ غير متوقع، حاول مرة أخرى');
    }
    setWalletLoading(false);
  };

  const whatsappLink = getWhatsAppLink(
    [
      'طلب جديد:',
      `${course.title} - ${formatPrice(course.price, currency)}`,
      discount ? `\nكود الخصم: ${discount.code} (-${formatPrice(discount.amount, currency)})` : '',
      `\nالإجمالي: ${formatPrice(total, currency)}`,
    ]
      .filter(Boolean)
      .join('\n')
  );

  return (
    <>
      <Button
        variant="primary"
        size={size}
        className={className}
        loading={freeLoading}
        icon={isFree ? <UserPlus className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
        onClick={handleClick}
      >
        {label ?? (isFree ? 'سجّل الآن' : 'اشترِ الآن')}
      </Button>

      <Modal isOpen={open} onClose={() => setOpen(false)} size="sm" title={`شراء: ${course.title}`}>
        <div className="space-y-4">
          <div className="rounded-[var(--radius-md)] border border-glass-white-10 bg-[var(--color-bg-secondary)] p-4">
            <p className="mb-2 line-clamp-2 text-sm font-bold text-text-primary">{course.title}</p>
            <PriceDisplay price={total} originalPrice={discount ? course.price : course.originalPrice} currency={currency} size="lg" />
            {discount && (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-success">
                <CheckCircle2 className="h-4 w-4" /> تم تطبيق الكود {discount.code} — وفّرت {formatPrice(discount.amount, currency)}
              </p>
            )}
          </div>

          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-text-secondary">
              <Tag className="h-3.5 w-3.5" /> عندك كود خصم؟
            </p>
            <CouponInput onApply={handleApplyCoupon} state={couponState} errorMessage={couponError} />
          </div>

          {PAYMOB_WALLETS_ENABLED && currency === 'EGP' && (
            <div className="space-y-1.5">
              <Button variant="primary" size="lg" className="w-full" icon={<Smartphone size={18} />} loading={walletLoading} onClick={handleWallet}>
                ادفع بالمحفظة الإلكترونية
              </Button>
              <p className="text-center text-xs leading-relaxed text-text-muted">
                فودافون كاش • اتصالات كاش • أورنج كاش • WE Pay — تُفعَّل الدورة تلقائيًا بعد الدفع
              </p>
            </div>
          )}

          <Button
            variant={PAYMOB_WALLETS_ENABLED && currency === 'EGP' ? 'outline' : 'primary'}
            size="lg"
            className="w-full"
            icon={<MessageCircle size={18} />}
            onClick={() => setWhatsappOpen(true)}
          >
            اطلب عبر واتساب
          </Button>

          {error && (
            <p className="text-center text-sm text-error" role="alert">
              {error}
            </p>
          )}
        </div>
      </Modal>

      <PaymentConfirmModal
        isOpen={whatsappOpen}
        onClose={() => setWhatsappOpen(false)}
        amount={total}
        currency={currency}
        whatsappLink={whatsappLink}
        onConfirm={() => {
          if (discount) registerDiscountCodeUsage(discount.codeId);
          setOpen(false);
        }}
      />
    </>
  );
}
