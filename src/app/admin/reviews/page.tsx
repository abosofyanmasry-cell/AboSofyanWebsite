'use client';

import { useEffect, useState } from 'react';
import {
  getAllReviewsAdmin,
  setReviewVisibility,
  deleteReviewAdmin,
  recalcAllCourseRatings,
  type AdminReview,
} from '@/actions/reviews';
import { Star, Eye, EyeOff, Home, Trash2, RefreshCw } from 'lucide-react';
import { formatDate, cn } from '@/lib/utils';

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [recalculating, setRecalculating] = useState(false);
  const [recalcMsg, setRecalcMsg] = useState('');

  useEffect(() => {
    getAllReviewsAdmin().then((data) => {
      setReviews(data);
      setLoading(false);
    });
  }, []);

  const handleRecalcAll = async () => {
    setRecalculating(true);
    setRecalcMsg('');
    const result = await recalcAllCourseRatings();
    setRecalculating(false);
    setRecalcMsg(
      result.success
        ? `تم تحديث تقييمات ${result.updated} دورة بنجاح ✓`
        : 'حدث خطأ أثناء إعادة الحساب'
    );
  };

  const toggleApproved = async (review: AdminReview) => {
    const next = !review.approved;
    setReviews((prev) => prev.map((r) => (r._id === review._id ? { ...r, approved: next } : r)));
    await setReviewVisibility(review._id, { approved: next });
  };

  const toggleHomepage = async (review: AdminReview) => {
    const next = !review.showOnHomepage;
    setReviews((prev) => prev.map((r) => (r._id === review._id ? { ...r, showOnHomepage: next } : r)));
    await setReviewVisibility(review._id, { showOnHomepage: next });
  };

  const handleDelete = async (id: string) => {
    setReviews((prev) => prev.filter((r) => r._id !== id));
    setDeleteConfirm(null);
    await deleteReviewAdmin(id);
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-2">تقييمات الطلاب</h1>
      <p className="text-text-secondary text-sm mb-4">
        تحكم في ظهور تقييمات الطلاب على صفحة كل دورة، وحدد أي تقييمات تظهر في الصفحة الرئيسية.
      </p>

      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={handleRecalcAll}
          disabled={recalculating}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs rounded-md border border-glass-white-15 text-text-primary hover:bg-glass-white-6 transition-colors disabled:opacity-50"
        >
          <RefreshCw size={13} className={recalculating ? 'animate-spin' : ''} />
          {recalculating ? 'جاري إعادة الحساب...' : 'إعادة حساب تقييمات كل الدورات'}
        </button>
        {recalcMsg && <span className="text-xs text-text-secondary">{recalcMsg}</span>}
      </div>

      {loading ? (
        <p className="text-text-secondary">جاري التحميل...</p>
      ) : reviews.length === 0 ? (
        <p className="text-text-secondary">لا توجد تقييمات من الطلاب بعد.</p>
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => (
            <div
              key={r._id}
              className="bg-[var(--color-bg-secondary)] border border-glass-white-10 rounded-[var(--radius-md)] p-4"
            >
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="min-w-0 flex-1 basis-full sm:basis-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="font-semibold text-text-primary text-sm">{r.name}</span>
                    <span className="text-text-muted text-xs">{formatDate(new Date(r.createdAt))}</span>
                  </div>
                  <div className="flex items-center gap-0.5 mb-2">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        size={14}
                        className={n <= r.rating ? 'fill-accent text-accent' : 'text-text-muted'}
                      />
                    ))}
                  </div>
                  <p className="text-text-secondary text-sm break-words whitespace-pre-line">{r.text}</p>
                  <p className="text-text-muted text-xs mt-1 break-words">{r.courseSlug}</p>
                </div>

                <div className="flex items-center gap-2 flex-wrap shrink-0">
                  <button
                    onClick={() => toggleApproved(r)}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-md border transition-colors',
                      r.approved
                        ? 'border-success/30 text-success bg-success/10'
                        : 'border-glass-white-15 text-text-muted hover:bg-glass-white-6'
                    )}
                    title={r.approved ? 'مرئي على صفحة الدورة - اضغط للإخفاء' : 'مخفي - اضغط للإظهار'}
                  >
                    {r.approved ? <Eye size={13} /> : <EyeOff size={13} />}
                    {r.approved ? 'ظاهر' : 'مخفي'}
                  </button>

                  <button
                    onClick={() => toggleHomepage(r)}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-md border transition-colors',
                      r.showOnHomepage
                        ? 'border-accent/30 text-accent bg-accent/10'
                        : 'border-glass-white-15 text-text-muted hover:bg-glass-white-6'
                    )}
                    title="إظهار/إخفاء في الصفحة الرئيسية"
                  >
                    <Home size={13} />
                    الرئيسية
                  </button>

                  {deleteConfirm === r._id ? (
                    <>
                      <button
                        onClick={() => handleDelete(r._id)}
                        className="px-2.5 py-1.5 text-xs bg-[#b91c1c] text-white rounded-md hover:bg-[#991b1b] transition-colors"
                      >
                        تأكيد الحذف
                      </button>
                      <button
                        onClick={() => setDeleteConfirm(null)}
                        className="px-2.5 py-1.5 text-xs text-text-secondary hover:bg-glass-white-8 rounded-md transition-colors"
                      >
                        إلغاء
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => setDeleteConfirm(r._id)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-error hover:bg-error/10 rounded-md transition-colors"
                    >
                      <Trash2 size={13} />
                      حذف
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
