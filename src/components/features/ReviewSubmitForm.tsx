'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { Star } from 'lucide-react';
import { checkEnrollment } from '@/actions/invitation';
import { submitReview } from '@/actions/reviews';
import { Button } from '@/components/ui';

export function ReviewSubmitForm({
  courseId,
  courseSlug,
}: {
  courseId: string;
  courseSlug: string;
}) {
  const { status } = useSession();
  const [enrolled, setEnrolled] = useState(false);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (status === 'authenticated') {
      checkEnrollment(courseSlug).then(setEnrolled);
    }
  }, [status, courseSlug]);

  // Only students who bought/redeemed a code for this course can leave a rating
  if (status !== 'authenticated' || !enrolled) return null;

  if (done) {
    return (
      <div className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-lg rounded-[var(--radius-lg)] p-5 mb-6 text-center">
        <p className="text-success font-semibold">تم إرسال تقييمك، شكراً لك!</p>
      </div>
    );
  }

  const handleSubmit = async () => {
    setError('');
    if (rating === 0) {
      setError('يرجى اختيار عدد النجوم');
      return;
    }
    setSubmitting(true);
    const result = await submitReview(courseId, courseSlug, rating, text);
    setSubmitting(false);
    if (result.success) {
      setDone(true);
    } else {
      setError(result.error || 'حدث خطأ ما');
    }
  };

  return (
    <div className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-lg rounded-[var(--radius-lg)] p-5 mb-6">
      <h3 className="text-text-primary font-semibold mb-3">قيّم هذه الدورة</h3>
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
              size={26}
              className={
                (hoverRating || rating) >= n
                  ? 'fill-accent text-accent'
                  : 'text-text-muted'
              }
            />
          </button>
        ))}
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="شاركنا رأيك في الدورة..."
        rows={3}
        className="w-full p-3 rounded-md bg-bg-secondary text-text-primary border border-glass-white-15 text-sm outline-none focus:border-accent resize-y mb-3"
      />
      {error && <p className="text-error text-sm mb-3">{error}</p>}
      <Button onClick={handleSubmit} disabled={submitting}>
        {submitting ? 'جاري الإرسال...' : 'إرسال التقييم'}
      </Button>
    </div>
  );
}
