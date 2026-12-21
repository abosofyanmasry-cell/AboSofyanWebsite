'use client';

// ============================================================
// PaymentConfirmModal — يظهر قبل تحويل المستخدم إلى واتساب عند
// شراء دورة أو حجز استشارة، ويطلب منه تحويل المبلغ عبر فودافون
// كاش أولاً. المبلغ يُمرَّر من السعر الحالي فعليًا (لا يُكتب ثابتًا).
// ============================================================

import { Wallet, MessageCircle } from 'lucide-react';
import { Modal, Button } from '@/components/ui';
import { formatPrice } from '@/lib/utils';
import { VODAFONE_CASH_NUMBER } from '@/lib/constants';

export interface PaymentConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** السعر الحالي للكورس أو الاستشارة — يُجلب ديناميكيًا من مصدر السعر الفعلي */
  amount: number;
  /** العملة اللي المبلغ ده معروض بيها (جنيه للزوار داخل مصر، دولار لغيرهم) */
  currency?: 'EGP' | 'USD';
  /** رابط واتساب الجاهز (يحتوي على تفاصيل الطلب) الذي سيتم فتحه بعد الضغط على زر التواصل */
  whatsappLink: string;
  /** يُستدعى قبل فتح واتساب مباشرة — تُستخدم مثلاً لتسجيل استخدام كود خصم مُطبَّق */
  onConfirm?: () => void;
}

function PaymentConfirmModal({ isOpen, onClose, amount, currency = 'EGP', whatsappLink, onConfirm }: PaymentConfirmModalProps) {
  const handleWhatsAppClick = () => {
    onConfirm?.();
    window.open(whatsappLink, '_blank', 'noopener,noreferrer');
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="sm" title="تأكيد الدفع">
      <div className="space-y-5">
        {/* المبلغ المطلوب — يُجلب تلقائيًا من السعر الحالي */}
        <div className="flex items-center justify-between gap-3 bg-[var(--color-bg-secondary)] border border-glass-white-10 rounded-[var(--radius-md)] p-4">
          <span className="text-sm text-text-secondary">المبلغ المطلوب</span>
          <span className="text-xl font-bold text-accent">{formatPrice(amount, currency)}</span>
        </div>

        {/* رسالة التحويل */}
        <div className="bg-[var(--color-bg-secondary)] border border-glass-white-10 rounded-[var(--radius-md)] p-4">
          <div className="flex items-start gap-2.5">
            <Wallet className="w-5 h-5 text-accent shrink-0 mt-0.5" />
            {currency === 'USD' ? (
              <p className="text-sm text-text-primary leading-relaxed">
                 تواصل معي عبر واتساب لتحديد طريقة الدفع.
              </p>
            ) : (
              <p className="text-sm text-text-primary leading-relaxed">
                يرجى تحويل قيمة الكورس أو الاستشارة أولاً على رقم فودافون كاش:
                <br />
                <span dir="ltr" className="inline-block mt-1 font-bold text-accent text-base tracking-wide">
                  {VODAFONE_CASH_NUMBER}
                </span>
              </p>
            )}
          </div>
        </div>

        {/* تعليمات ما بعد التحويل */}
        <p className="text-sm text-text-secondary leading-relaxed">
          {currency === 'USD'
            ? 'بعد الاتفاق على وسيلة الدفع، اضغط على زر (التواصل عبر واتساب) لإتمام الطلب.'
            : 'بعد إتمام التحويل، التقط Screenshot لإيصال التحويل ثم اضغط على زر (التواصل عبر واتساب) لإرساله مباشرة.'}
        </p>

        {/* زر التواصل عبر واتساب */}
        <Button
          variant="primary"
          size="lg"
          className="w-full"
          icon={<MessageCircle size={18} />}
          onClick={handleWhatsAppClick}
        >
          التواصل عبر واتساب
        </Button>
      </div>
    </Modal>
  );
}

export { PaymentConfirmModal };
