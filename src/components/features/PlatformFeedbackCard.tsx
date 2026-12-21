'use client';

import { useEffect, useState } from 'react';
import { Star, MessageSquareHeart } from 'lucide-react';
import { getMyPlatformFeedback, submitPlatformFeedback } from '@/actions/platform-feedback';
import { Button, useToast } from '@/components/ui';

export function PlatformFeedbackCard({
  initial,
}: {
  /** تقييم المستخدم الحالي إن جُلب على السيرفر (null = لا تقييم سابق). عند عدم تمريره يُجلب من المتصفح كالسابق. */
  initial?: { rating: number; comment: string } | null;
}) {
  const { toast } = useToast();
  const hasInitial = initial !== undefined;
  const [loading, setLoading] = useState(!hasInitial);
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState(initial?.comment ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [alreadyRated, setAlreadyRated] = useState(!!initial);
  const [error, setError] = useState('');

  useEffect(() => {
    if (hasInitial) return;
    getMyPlatformFeedback().then((existing) => {
      if (existing) {
        setRating(existing.rating);
        setComment(existing.comment);
        setAlreadyRated(true);
      }
      setLoading(false);
    });
  }, [hasInitial]);

  const handleSubmit = async () => {
    setError('');
    if (rating === 0) {
      setError('يرجى اختيار عدد النجوم');
      return;
    }
    setSubmitting(true);
    const result = await submitPlatformFeedback(rating, comment);
    setSubmitting(false);

    if (result.success) {
      setAlreadyRated(true);
      toast(alreadyRated ? 'تم تحديث تقييمك، شكراً لك!' : 'تم إرسال تقييمك، شكراً لك!', 'success');
    } else {
      setError(result.error || 'حدث خطأ ما');
    }
  };

  return (
    <div className="bg-[var(--color-bg-secondary)] border border-glass-white-10 rounded-[var(--radius-lg)] p-5 md:p-6">
      <div className="flex items-center gap-2 mb-4">
        <MessageSquareHeart size={20} className="text-accent" />
        <h2 className="text-xl font-semibold text-text-primary">قيّم تجربتك مع المنصة</h2>
      </div>

      {loading ? (
        <p className="text-text-secondary text-sm">جاري التحميل...</p>
      ) : (
        <>
          <p className="text-sm text-text-secondary mb-4">
            {alreadyRated
              ? 'شكراً لتقييمك، تقدر تعدّله في أي وقت.'
              : 'رأيك يهمنا لتطوير المنصة باستمرار.'}
          </p>

          <div className="flex items-center gap-1 mb-3">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRating(n)}
                onMouseEnter={() => setHoverRating(n)}
                onMouseLeave={() => setHoverRating(0)}
                className="p-0.5"
                aria-label={`${n} نجوم`}
              >
                <Star
                  size={28}
                  className={
                    (hoverRating || rating) >= n ? 'fill-accent text-accent' : 'text-text-muted'
                  }
                />
              </button>
            ))}
          </div>

          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="شاركنا ملاحظاتك أو اقتراحاتك حول المنصة (اختياري)..."
            rows={3}
            className="w-full p-3 rounded-md bg-bg-secondary text-text-primary border border-glass-white-15 text-sm outline-none focus:border-accent resize-y mb-3"
          />

          {error && <p className="text-error text-sm mb-3">{error}</p>}

          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'جاري الإرسال...' : alreadyRated ? 'تحديث التقييم' : 'إرسال التقييم'}
          </Button>
        </>
      )}
    </div>
  );
}
