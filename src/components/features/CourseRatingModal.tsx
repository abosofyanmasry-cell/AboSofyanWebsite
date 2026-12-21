'use client';

// ============================================================
// CourseRatingModal — نافذة كبيرة بتظهر بعد إنهاء أي درس في أي دورة
// كطريقة سهلة ومنفصلة لتقييم الدورة كاملة (مش الدرس بمفرده) بسرعة،
// من غير الخروج من شاشة المشاهدة. التقييم واحد لكل طالب لكل دورة
// (بيتحدّث لو قيّم تاني بعد درس تاني)، وبيتبعت لنظام n8n زي تقييمات
// المنصة العامة بالظبط.
// ============================================================

import { useEffect, useState } from 'react';
import { Star, PartyPopper, X } from 'lucide-react';
import { getMyCourseFeedback, submitCourseFeedback } from '@/actions/course-feedback';
import { Button, useToast } from '@/components/ui';

interface CourseRatingModalProps {
  isOpen: boolean;
  onClose: () => void;
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  lastLessonId: string;
  lastLessonTitle: string;
  /** بيتنادى بعد نجاح إرسال التقييم — يسمح للصفحة الأم إنها توقف عرض النافذة تاني */
  onRated?: () => void;
}

export function CourseRatingModal({
  isOpen,
  onClose,
  courseId,
  courseSlug,
  courseTitle,
  lastLessonId,
  lastLessonTitle,
  onRated,
}: CourseRatingModalProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [alreadyRated, setAlreadyRated] = useState(false);
  const [error, setError] = useState('');

  // كل ما النافذة تفتح، نجيب آخر تقييم للطالب على الدورة دي (لو موجود) عشان
  // يقدر يعدّله بسرعة بدل ما يبدأ من الصفر في كل مرة
  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    setSubmitted(false);
    setError('');
    getMyCourseFeedback(courseId).then((existing) => {
      if (existing) {
        setRating(existing.rating);
        setComment(existing.comment);
        setAlreadyRated(true);
      } else {
        setRating(0);
        setComment('');
        setAlreadyRated(false);
      }
      setHoverRating(0);
      setLoading(false);
    });
  }, [isOpen, courseId]);

  if (!isOpen) return null;

  const handleSubmit = async () => {
    setError('');
    if (rating === 0) {
      setError('يرجى اختيار عدد النجوم');
      return;
    }
    setSubmitting(true);
    const result = await submitCourseFeedback(
      courseId,
      courseSlug,
      courseTitle,
      lastLessonId,
      lastLessonTitle,
      rating,
      comment
    );
    setSubmitting(false);

    if (result.success) {
      setSubmitted(true);
      setAlreadyRated(true);
      onRated?.();
      toast('شكراً لتقييمك!', 'success');
    } else {
      setError(result.error || 'حدث خطأ ما');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      dir="rtl"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg bg-[var(--color-bg-secondary)] border border-glass-white-15 rounded-[var(--radius-lg)] shadow-2xl p-6 sm:p-8 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 left-4 text-text-muted hover:text-text-primary p-1 rounded-full hover:bg-glass-white-8 transition-colors"
          aria-label="إغلاق"
        >
          <X size={20} />
        </button>

        {loading ? (
          <div className="py-10">
            <p className="text-text-secondary text-sm">جاري التحميل...</p>
          </div>
        ) : submitted ? (
          <div className="py-6">
            <PartyPopper size={48} className="text-accent mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-text-primary mb-2">شكراً لك!</h2>
            <p className="text-text-secondary mb-6">تم تسجيل تقييمك للدورة بنجاح.</p>
            <Button onClick={onClose}>متابعة</Button>
          </div>
        ) : (
          <>
            <PartyPopper size={40} className="text-accent mx-auto mb-3" />
            <h2 className="text-2xl font-bold text-text-primary mb-1">أحسنت! أنهيت الدرس 🎉</h2>
            <p className="text-text-secondary text-sm mb-1 truncate">{courseTitle}</p>
            <p className="text-text-muted text-sm mb-6">
              {alreadyRated ? 'قيّمت الدورة قبل كده، تقدر تعدّل تقييمك بسرعة' : 'قيّم الدورة بسرعة قبل ما تكمل'}
            </p>

            <div className="flex items-center justify-center gap-1.5 mb-4">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  onMouseEnter={() => setHoverRating(n)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="p-1"
                  aria-label={`${n} نجوم`}
                >
                  <Star
                    size={36}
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
              placeholder="اكتب رأيك في الدورة (اختياري)..."
              rows={3}
              className="w-full p-3 rounded-md bg-bg-primary text-text-primary border border-glass-white-15 text-sm outline-none focus:border-accent resize-y mb-3 text-right"
            />

            {error && <p className="text-error text-sm mb-3">{error}</p>}

            <div className="flex items-center justify-center gap-3">
              <Button onClick={handleSubmit} disabled={submitting}>
                {submitting ? 'جاري الإرسال...' : alreadyRated ? 'تحديث التقييم' : 'إرسال التقييم'}
              </Button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm text-text-secondary hover:bg-glass-white-8 rounded-md transition-colors"
              >
                لاحقاً
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
