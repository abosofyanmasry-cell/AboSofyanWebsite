'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { Award, Download, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui';
import { checkEnrollment } from '@/actions/invitation';
import { getMyProgress } from '@/actions/progress';
import { downloadCertificatePdf } from '@/lib/certificate';

interface CourseCertificateCardProps {
  courseId: string;
  courseTitle: string;
  /** معرّفات كل دروس الدورة — تُستخدم لمعرفة هل أنهى الطالب الدورة كاملة */
  lessonIds: string[];
}

/**
 * بطاقة "شهادة إتمام" في صفحة الدورة. للزائر العادي تعرض الوصف المعتاد،
 * وللطالب الذي أنهى كل الدروس تتحول إلى بطاقة جاهزة مع زر تحميل الشهادة مباشرة.
 */
export function CourseCertificateCard({ courseId, courseTitle, lessonIds }: CourseCertificateCardProps) {
  const { data: session, status } = useSession();
  const { toast } = useToast();
  const [completed, setCompleted] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const slugSafeIds = lessonIds.join('|');

  useEffect(() => {
    let alive = true;
    if (status !== 'authenticated' || lessonIds.length === 0) {
      setCompleted(false);
      return;
    }
    (async () => {
      try {
        const progress = await getMyProgress(courseId);
        const done = lessonIds.every((id) => progress.watchedLessonIds.includes(id));
        if (alive) setCompleted(done);
      } catch {
        if (alive) setCompleted(false);
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, courseId, slugSafeIds]);

  const handleDownload = async () => {
    if (downloading || !completed) return;
    setDownloading(true);
    try {
      // أحدث تاريخ إتمام ومفتاح شهادة من الخادم (يُنشأ المفتاح تلقائياً إن لم يوجد)
      const progress = await getMyProgress(courseId);
      await downloadCertificatePdf({
        studentName: (session?.user?.name || 'الطالب').trim(),
        courseTitle: courseTitle.trim(),
        completedAt: progress.completedAt ?? new Date(),
        certificateCode: progress.certificateCode ?? null,
      });
    } catch (err) {
      console.error('[CourseCertificateCard] download failed:', err);
      toast('حدث خطأ أثناء تجهيز الشهادة، برجاء المحاولة مرة أخرى', 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="surface-card group flex flex-wrap items-center gap-3 p-4">
      <span className="icon-tile h-11 w-11 shrink-0">
        <Award className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1 leading-tight">
        <b className="block text-sm text-text-primary">شهادة إتمام</b>
        <span className="text-xs text-text-muted">
          {completed ? 'أتممت الدورة — شهادتك جاهزة' : 'بعد إنهاء الدورة'}
        </span>
      </span>
      {completed && (
        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-emerald-700 px-3 py-2 text-sm font-bold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
        >
          {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          {downloading ? 'جاري التجهيز...' : 'تحميل الشهادة'}
        </button>
      )}
    </div>
  );
}
