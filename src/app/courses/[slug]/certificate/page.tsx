'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { getCourseBySlug } from '@/lib/mock-data';
import { checkEnrollment } from '@/actions/invitation';
import { getMyProgress } from '@/actions/progress';
import { Skeleton, useToast } from '@/components/ui';
import { Award, Download, ArrowRight, Loader2 } from 'lucide-react';
import { buildCertificateCanvas, downloadCertificatePdf } from '@/lib/certificate';
import type { Course } from '@/types';

export default function CertificatePage({
  params,
}: {
  params: { slug: string };
}) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { toast } = useToast();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [eligible, setEligible] = useState(false);
  const [completedAt, setCompletedAt] = useState<Date | null>(null);
  const [certificateCode, setCertificateCode] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState(false);

  useEffect(() => {
    async function load() {
      const c = await getCourseBySlug(params.slug);
      setCourse(c);

      if (status === 'authenticated' && c) {
        const isEnrolled = await checkEnrollment(params.slug);
        if (isEnrolled) {
          const progress = await getMyProgress(c._id);
          const totalLessons = c.curriculum.reduce((sum, s) => sum + s.lessons.length, 0);
          const completedAll =
            totalLessons > 0 &&
            c.curriculum.every((section) =>
              section.lessons.every((lesson) => progress.watchedLessonIds.includes(lesson._id))
            );
          setEligible(completedAll);
          setCompletedAt(progress.completedAt ? new Date(progress.completedAt) : new Date());
          setCertificateCode(progress.certificateCode || null);
        }
      }

      setLoading(false);
    }
    if (status !== 'loading') load();
  }, [params.slug, status]);

  const studentName = (session?.user?.name || 'الطالب').trim();
  const courseName = course?.title.trim() || '';

  // يرسم الشهادة بنفس الدالة المستخدمة في التحميل (lib/certificate.ts)
  // فتكون المعاينة مطابقة تماماً لملف الـ PDF الناتج.
  useEffect(() => {
    if (!eligible || !course) return;
    let alive = true;
    setPreviewError(false);
    buildCertificateCanvas({
      studentName,
      courseTitle: courseName,
      completedAt,
      certificateCode,
    })
      .then((canvas) => {
        if (alive) setPreviewUrl(canvas.toDataURL('image/png'));
      })
      .catch((err) => {
        console.error('[certificate] preview failed:', err);
        if (alive) setPreviewError(true);
      });
    return () => {
      alive = false;
    };
  }, [eligible, course, studentName, courseName, completedAt, certificateCode]);

  if (loading || status === 'loading') {
    return (
      <main className="section py-16">
        <div className="container max-w-3xl">
          <Skeleton variant="rectangular" className="h-96 rounded-[var(--radius-lg)]" />
        </div>
      </main>
    );
  }

  if (!course) {
    return (
      <main className="section py-16">
        <div className="container text-center text-text-secondary">الدورة غير موجودة</div>
      </main>
    );
  }

  if (status === 'unauthenticated' || !eligible) {
    return (
      <main className="section py-16">
        <div className="container max-w-lg text-center">
          <Award className="w-12 h-12 text-text-muted mx-auto mb-4" />
          <p className="text-text-primary text-lg font-semibold mb-2">
            الشهادة غير متاحة بعد
          </p>
          <p className="text-text-muted text-sm mb-6">
            يجب إكمال مشاهدة جميع دروس الدورة أولاً للحصول على شهادة الإتمام
          </p>
          <button
            onClick={() => router.push(`/courses/${params.slug}/watch`)}
            className="text-accent hover:underline inline-flex items-center gap-1"
          >
            العودة إلى الدورة
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </main>
    );
  }

  const handleDownloadPdf = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      await downloadCertificatePdf({
        studentName,
        courseTitle: courseName,
        completedAt,
        certificateCode,
      });
    } catch (err) {
      console.error('[certificate] PDF generation failed:', err);
      toast('حدث خطأ أثناء تجهيز ملف PDF، برجاء المحاولة مرة أخرى', 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <main className="section py-10 print:py-0 print:bg-white">
      <div className="container max-w-4xl">
        <div className="flex items-center justify-between mb-6 print:hidden">
          <button
            onClick={() => router.push(`/courses/${params.slug}/watch`)}
            className="text-text-muted hover:text-text-primary text-sm flex items-center gap-1"
          >
            <ArrowRight className="w-4 h-4" />
            العودة للدورة
          </button>
          <button
            onClick={handleDownloadPdf}
            disabled={downloading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-[var(--radius-md)] bg-accent text-white hover:bg-accent-600 disabled:opacity-60 transition-colors text-sm"
          >
            {downloading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            {downloading ? 'جاري التجهيز...' : 'تحميل PDF'}
          </button>
        </div>

        {/* الشهادة — صورة مُولَّدة من نفس دالة الرسم المستخدمة في ملف PDF */}
        <div
          id="certificate"
          className="relative w-full overflow-hidden rounded-[var(--radius-md)] print:rounded-none shadow-xl print:shadow-none bg-white"
          style={{ aspectRatio: '1600 / 1131', colorScheme: 'light' }}
        >
          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewUrl}
              alt={`شهادة إتمام دورة ${courseName}`}
              className="absolute inset-0 w-full h-full select-none pointer-events-none"
            />
          ) : previewError ? (
            <div className="absolute inset-0 grid place-items-center text-sm text-text-muted">
              تعذّر عرض الشهادة، جرّب تحميل ملف PDF مباشرة
            </div>
          ) : (
            <Skeleton variant="rectangular" className="absolute inset-0 w-full h-full" />
          )}
        </div>

        {/* تلميح التحقق — يظهر على الشاشة فقط (ليس جزءاً من الشهادة المطبوعة) */}
        {certificateCode && (
          <p className="mt-3 text-center text-xs text-text-muted print:hidden">
            يمكن التحقق من صحة هذه الشهادة عبر صفحة{' '}
            <a href="/verify-certificate" className="text-accent hover:underline">
              التحقق من الشهادة
            </a>{' '}
            باستخدام مفتاح الشهادة أعلاه
          </p>
        )}
      </div>
    </main>
  );
}
