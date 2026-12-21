'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  getCoursesOverview,
  getCourseStudents,
  type CourseOverview,
  type CourseStudentRow,
} from '@/actions/admin-enrollments';
import { formatDate } from '@/lib/utils';
import { downloadCertificatePdf, downloadCertificatesZip } from '@/lib/certificate';
import { useToast, TopScrollTable } from '@/components/ui';
import Link from 'next/link';
import { ImpersonateButton } from '@/components/features/ImpersonateButton';
import {
  GraduationCap,
  Users,
  CheckCircle2,
  Mail,
  Phone,
  Calendar,
  BarChart3,
  Download,
  Loader2,
  ArrowUpDown,
} from 'lucide-react';

/** خيارات ترتيب جدول الدورات (نظرة عامة) */
type CourseSortBy = 'default' | 'name' | 'enrolledCount' | 'completedCount';
const COURSE_SORT_OPTIONS: { value: CourseSortBy; label: string }[] = [
  { value: 'default', label: 'الافتراضي' },
  { value: 'name', label: 'اسم الدورة (أبجدي)' },
  { value: 'enrolledCount', label: 'عدد الطلاب المسجلين' },
  { value: 'completedCount', label: 'عدد من أنهى الدورة' },
];

/** خيارات ترتيب جدول طلاب الدورة المختارة */
type StudentSortBy = 'default' | 'name' | 'email' | 'phone' | 'grantedAt' | 'percent';
const STUDENT_SORT_OPTIONS: { value: StudentSortBy; label: string }[] = [
  { value: 'default', label: 'الافتراضي' },
  { value: 'name', label: 'الاسم (أبجدي)' },
  { value: 'email', label: 'البريد الإلكتروني' },
  { value: 'phone', label: 'رقم الهاتف' },
  { value: 'grantedAt', label: 'تاريخ التسجيل (الأحدث)' },
  { value: 'percent', label: 'نسبة التقدم' },
];

function sortCourses(courses: CourseOverview[], sortBy: CourseSortBy): CourseOverview[] {
  if (sortBy === 'default') return courses;
  const sorted = [...courses];
  switch (sortBy) {
    case 'name':
      sorted.sort((a, b) => a.courseTitle.localeCompare(b.courseTitle, 'ar'));
      break;
    case 'enrolledCount':
      sorted.sort((a, b) => b.enrolledCount - a.enrolledCount);
      break;
    case 'completedCount':
      sorted.sort((a, b) => b.completedCount - a.completedCount);
      break;
  }
  return sorted;
}

function sortStudents(students: CourseStudentRow[], sortBy: StudentSortBy): CourseStudentRow[] {
  if (sortBy === 'default') return students;
  const sorted = [...students];
  switch (sortBy) {
    case 'name':
      sorted.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
      break;
    case 'email':
      sorted.sort((a, b) => a.email.localeCompare(b.email, 'ar'));
      break;
    case 'phone':
      sorted.sort((a, b) => {
        if (!a.phone && !b.phone) return 0;
        if (!a.phone) return 1;
        if (!b.phone) return -1;
        return a.phone.localeCompare(b.phone, 'ar', { numeric: true });
      });
      break;
    case 'grantedAt':
      sorted.sort((a, b) => new Date(b.grantedAt).getTime() - new Date(a.grantedAt).getTime());
      break;
    case 'percent':
      sorted.sort((a, b) => b.percent - a.percent);
      break;
  }
  return sorted;
}

function StudentAvatar({ name }: { name: string }) {
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft-2)] text-sm font-extrabold text-accent-text">
      {(name || '؟').trim().charAt(0)}
    </span>
  );
}

function ProgressCell({ s }: { s: CourseStudentRow }) {
  const pct = Math.min(100, Math.max(0, s.percent));
  return (
    <div className="w-full min-w-[96px] max-w-[170px]">
      <div className="mb-1 flex items-center justify-between text-xs text-text-muted">
        <span>{s.watchedLessons} من {s.totalLessons}</span>
        <span className="font-bold text-accent-text">{s.percent}%</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-glass)]">
        <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function AdminStudentsPage() {
  const { toast } = useToast();
  const [courses, setCourses] = useState<CourseOverview[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCourseId, setSelectedCourseId] = useState('');

  const [students, setStudents] = useState<CourseStudentRow[]>([]);
  const [studentsLoading, setStudentsLoading] = useState(false);

  const [courseSortBy, setCourseSortBy] = useState<CourseSortBy>('default');
  const [studentSortBy, setStudentSortBy] = useState<StudentSortBy>('default');

  // تنزيل شهادة فردية: userId الطالب الجاري تجهيز شهادته حاليًا (null = لا شيء)
  const [downloadingUserId, setDownloadingUserId] = useState<string | null>(null);
  // تنزيل كل الشهادات دفعة واحدة كملف ZIP
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [downloadAllProgress, setDownloadAllProgress] = useState<{ done: number; total: number } | null>(
    null
  );

  useEffect(() => {
    getCoursesOverview().then((data) => {
      setCourses(data);
      if (data.length > 0) setSelectedCourseId(data[0].courseId);
      setLoading(false);
    });
  }, []);

  const loadStudents = useCallback(async (courseId: string) => {
    if (!courseId) {
      setStudents([]);
      return;
    }
    setStudentsLoading(true);
    const data = await getCourseStudents(courseId);
    setStudents(data);
    setStudentsLoading(false);
  }, []);

  useEffect(() => {
    if (selectedCourseId) loadStudents(selectedCourseId);
  }, [selectedCourseId, loadStudents]);

  const selectedCourse = courses.find((c) => c.courseId === selectedCourseId);
  const totalEnrolled = courses.reduce((sum, c) => sum + c.enrolledCount, 0);
  const totalCompleted = courses.reduce((sum, c) => sum + c.completedCount, 0);
  const completedStudents = students.filter((s) => s.completed);

  const sortedCourses = useMemo(() => sortCourses(courses, courseSortBy), [courses, courseSortBy]);
  const sortedStudents = useMemo(() => sortStudents(students, studentSortBy), [students, studentSortBy]);

  const handleDownloadOne = async (s: CourseStudentRow) => {
    if (downloadingUserId || downloadingAll) return;
    setDownloadingUserId(s.userId);
    try {
      await downloadCertificatePdf({
        studentName: s.name,
        courseTitle: selectedCourse?.courseTitle || '',
        completedAt: s.completedAt,
        certificateCode: s.certificateCode,
      });
    } catch (err) {
      console.error('[admin/students] certificate download failed:', err);
      toast('حدث خطأ أثناء تجهيز الشهادة، برجاء المحاولة مرة أخرى', 'error');
    } finally {
      setDownloadingUserId(null);
    }
  };

  const handleDownloadAll = async () => {
    if (downloadingAll || downloadingUserId || completedStudents.length === 0) return;
    setDownloadingAll(true);
    setDownloadAllProgress({ done: 0, total: completedStudents.length });
    try {
      await downloadCertificatesZip(
        completedStudents.map((s) => ({
          studentName: s.name,
          courseTitle: selectedCourse?.courseTitle || '',
          completedAt: s.completedAt,
          certificateCode: s.certificateCode,
        })),
        `شهادات-${(selectedCourse?.courseTitle || 'الدورة').trim()}.zip`,
        (done, total) => setDownloadAllProgress({ done, total })
      );
    } catch (err) {
      console.error('[admin/students] bulk certificate download failed:', err);
      toast('حدث خطأ أثناء تجهيز الشهادات، برجاء المحاولة مرة أخرى', 'error');
    } finally {
      setDownloadingAll(false);
      setDownloadAllProgress(null);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-1">الطلاب والدورات</h1>
      <p className="text-text-secondary text-sm mb-6">
        كل الطلاب المسجلين في كل دورة، وعدد من أنهى كل دورة بالكامل
      </p>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 mb-8">
        <div className="relative overflow-hidden bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-lg rounded-[var(--radius-lg)] p-5">
          <span className="absolute inset-y-0 right-0 w-1 bg-accent" />
          <Users size={18} className="text-accent mb-3" />
          <p className="text-2xl font-extrabold text-text-primary">{loading ? '—' : totalEnrolled}</p>
          <p className="text-xs text-text-muted mt-1">إجمالي التسجيلات</p>
        </div>
        <div className="relative overflow-hidden bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-lg rounded-[var(--radius-lg)] p-5">
          <span className="absolute inset-y-0 right-0 w-1 bg-accent" />
          <CheckCircle2 size={18} className="text-accent mb-3" />
          <p className="text-2xl font-extrabold text-text-primary">{loading ? '—' : totalCompleted}</p>
          <p className="text-xs text-text-muted mt-1">إجمالي من أنهى دورة</p>
        </div>
        <div className="relative overflow-hidden bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-lg rounded-[var(--radius-lg)] p-5">
          <span className="absolute inset-y-0 right-0 w-1 bg-accent" />
          <GraduationCap size={18} className="text-accent mb-3" />
          <p className="text-2xl font-extrabold text-text-primary">{loading ? '—' : courses.length}</p>
          <p className="text-xs text-text-muted mt-1">عدد الدورات</p>
        </div>
      </div>

      {loading ? (
        <p className="text-text-secondary">جاري التحميل...</p>
      ) : courses.length === 0 ? (
        <p className="text-text-secondary">لا توجد دورات بعد</p>
      ) : (
        <>
          {/* Per-course overview table */}
          <div className="flex items-center justify-end mb-3">
            <div className="relative sm:w-64">
              <ArrowUpDown size={16} className="absolute top-1/2 -translate-y-1/2 right-3 text-text-muted pointer-events-none" />
              <select
                value={courseSortBy}
                onChange={(e) => setCourseSortBy(e.target.value as CourseSortBy)}
                className="w-full p-2.5 pr-10 rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-15 focus:border-accent focus:ring-[3px] focus:ring-accent/20 outline-none transition-all text-sm appearance-none"
              >
                {COURSE_SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>ترتيب حسب: {opt.label}</option>
                ))}
              </select>
            </div>
          </div>
          <TopScrollTable className="mb-8">
            <table className="w-full border-collapse min-w-0">
              <thead>
                <tr className="border-b border-glass-white-10">
                  <th className="text-right p-3 text-sm font-semibold text-text-primary">الدورة</th>
                  <th className="text-center p-3 text-sm font-semibold text-text-primary">الطلاب المسجلين</th>
                  <th className="text-center p-3 text-sm font-semibold text-text-primary">أنهوا الدورة</th>
                </tr>
              </thead>
              <tbody>
                {sortedCourses.map((c) => (
                  <tr
                    key={c.courseId}
                    onClick={() => setSelectedCourseId(c.courseId)}
                    className={`border-b border-glass-white-6 cursor-pointer transition-colors hover:bg-glass-white-4 ${
                      selectedCourseId === c.courseId ? 'bg-accent/10' : ''
                    }`}
                  >
                    <td className="p-3 text-text-primary font-medium">{c.courseTitle}</td>
                    <td className="p-3 text-center text-text-secondary">{c.enrolledCount}</td>
                    <td className="p-3 text-center font-bold text-accent-text">{c.completedCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TopScrollTable>

          {/* Selected course's student list */}
          <div className="bg-[var(--color-bg-secondary)] border border-glass-white-10 rounded-[var(--radius-lg)] p-3 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="min-w-0 font-bold text-text-primary">
                طلاب دورة: {selectedCourse?.courseTitle || '—'}
              </h2>
              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
                <select
                  value={selectedCourseId}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  className="w-full min-w-0 p-2 rounded-md bg-bg-secondary text-text-primary border border-glass-white-15 text-sm outline-none focus:border-accent sm:w-auto sm:max-w-[260px]"
                >
                  {courses.map((c) => (
                    <option key={c.courseId} value={c.courseId}>
                      {c.courseTitle}
                    </option>
                  ))}
                </select>
                <div className="relative w-full sm:w-auto">
                  <ArrowUpDown size={14} className="absolute top-1/2 -translate-y-1/2 right-3 text-text-muted pointer-events-none" />
                  <select
                    value={studentSortBy}
                    onChange={(e) => setStudentSortBy(e.target.value as StudentSortBy)}
                    className="w-full p-2 pr-8 rounded-md bg-bg-secondary text-text-primary border border-glass-white-15 text-sm outline-none focus:border-accent appearance-none"
                  >
                    {STUDENT_SORT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>ترتيب حسب: {opt.label}</option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadAll}
                  disabled={downloadingAll || !!downloadingUserId || completedStudents.length === 0}
                  className="inline-flex w-full items-center justify-center gap-1.5 px-3.5 py-2 rounded-md bg-accent-solid text-white text-sm font-semibold sm:w-auto hover:bg-accent-solid-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  title={
                    completedStudents.length === 0
                      ? 'لا يوجد طلاب أنهوا هذه الدورة بعد'
                      : 'تنزيل شهادات كل الطلاب الذين أنهوا هذه الدورة كملف ZIP'
                  }
                >
                  {downloadingAll ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  {downloadingAll
                    ? `جاري التجهيز... (${downloadAllProgress?.done ?? 0}/${downloadAllProgress?.total ?? completedStudents.length})`
                    : `تحميل كل الشهادات (${completedStudents.length})`}
                </button>
              </div>
            </div>

            {studentsLoading ? (
              <p className="text-text-secondary text-sm">جاري تحميل الطلاب...</p>
            ) : students.length === 0 ? (
              <p className="text-text-secondary text-sm">لا يوجد طلاب مسجلين في هذه الدورة بعد</p>
            ) : (
              <>
                {/* ===== شاشات كبيرة: جدول مضغوط ===== */}
                <div className="hidden overflow-hidden rounded-[var(--radius-md)] border border-glass-white-10 lg:block">
                  <table className="w-full table-fixed border-collapse">
                    <thead>
                      <tr className="border-b border-glass-white-10 bg-glass-white-4">
                        <th className="w-[30%] p-3 text-right text-sm font-semibold text-text-primary">الطالب</th>
                        <th className="w-[17%] p-3 text-right text-sm font-semibold text-text-primary">الهاتف والتسجيل</th>
                        <th className="w-[15%] p-3 text-right text-sm font-semibold text-text-primary">التقدم</th>
                        <th className="w-[16%] p-3 text-right text-sm font-semibold text-text-primary">إنهاء الدورة</th>
                        <th className="w-[22%] p-3 text-center text-sm font-semibold text-text-primary">إجراءات</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedStudents.map((s) => (
                        <tr key={s.userId} className="border-b border-glass-white-6 align-middle transition-colors last:border-b-0 hover:bg-glass-white-4">
                          <td className="p-3">
                            <div className="flex min-w-0 items-center gap-3">
                              <StudentAvatar name={s.name} />
                              <div className="min-w-0 flex-1">
                                <Link
                                  href={`/admin/students/${s.userId}`}
                                  className={`flex items-center gap-1.5 font-semibold transition-colors hover:text-accent-text ${
                                    s.hasReviewed ? 'text-success' : 'text-text-primary'
                                  }`}
                                  title={s.hasReviewed ? 'قام هذا الطالب بتقييم الدورة' : 'لم يقيّم هذا الطالب الدورة بعد'}
                                >
                                  <BarChart3 size={14} className="shrink-0 text-accent" />
                                  <span className="truncate">{s.name}</span>
                                </Link>
                                <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-text-muted" title={s.email}>
                                  <Mail size={12} className="shrink-0" />
                                  <span className="truncate" dir="ltr">{s.email}</span>
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="p-3">
                            <p className="flex items-center gap-1.5 text-sm text-text-secondary">
                              <Phone size={13} className="shrink-0" />
                              <span dir="ltr">{s.phone || '—'}</span>
                            </p>
                            <p className="mt-1 flex items-center gap-1.5 text-xs text-text-muted">
                              <Calendar size={12} className="shrink-0" />
                              {formatDate(s.grantedAt)}
                            </p>
                          </td>
                          <td className="p-3">
                            <ProgressCell s={s} />
                          </td>
                          <td className="p-3">
                            {s.completed ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-success">
                                <CheckCircle2 size={14} />
                                {s.completedAt ? formatDate(s.completedAt) : 'نعم'}
                              </span>
                            ) : (
                              <span className="text-xs text-text-muted">لم ينهِ بعد</span>
                            )}
                          </td>
                          <td className="p-3">
                            <div className="flex flex-wrap items-center justify-center gap-2">
                              {s.completed && (
                                <button
                                  type="button"
                                  onClick={() => handleDownloadOne(s)}
                                  disabled={downloadingAll || !!downloadingUserId}
                                  className="inline-flex items-center gap-1 rounded-md border border-[var(--accent-line)] bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-accent-text transition-colors hover:bg-[var(--accent-soft-2)] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {downloadingUserId === s.userId ? (
                                    <Loader2 size={14} className="animate-spin" />
                                  ) : (
                                    <Download size={14} />
                                  )}
                                  الشهادة
                                </button>
                              )}
                              <ImpersonateButton userId={s.userId} compact />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* ===== موبايل وتابلت: بطاقات ===== */}
                <div className="grid gap-3 sm:grid-cols-2 lg:hidden">
                  {sortedStudents.map((s) => (
                    <div
                      key={s.userId}
                      className="min-w-0 rounded-[var(--radius-md)] border border-glass-white-10 bg-[var(--color-bg-default)] p-4"
                    >
                      <div className="flex items-center gap-3">
                        <StudentAvatar name={s.name} />
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/admin/students/${s.userId}`}
                            className={`flex items-center gap-1.5 font-semibold ${s.hasReviewed ? 'text-success' : 'text-text-primary'}`}
                          >
                            <BarChart3 size={14} className="shrink-0 text-accent" />
                            <span className="truncate">{s.name}</span>
                          </Link>
                          <p className="truncate text-xs text-text-muted" dir="ltr" style={{ textAlign: 'right' }}>{s.email}</p>
                        </div>
                      </div>

                      <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                        <div className="min-w-0">
                          <dt className="text-text-muted">الهاتف</dt>
                          <dd className="truncate text-sm text-text-secondary" dir="ltr" style={{ textAlign: 'right' }}>{s.phone || '—'}</dd>
                        </div>
                        <div className="min-w-0">
                          <dt className="text-text-muted">تاريخ التسجيل</dt>
                          <dd className="truncate text-sm text-text-secondary">{formatDate(s.grantedAt)}</dd>
                        </div>
                        <div className="col-span-2 min-w-0">
                          <dt className="mb-1 text-text-muted">التقدم</dt>
                          <dd><ProgressCell s={s} /></dd>
                        </div>
                        <div className="col-span-2 min-w-0">
                          <dt className="text-text-muted">إنهاء الدورة</dt>
                          <dd className="mt-0.5">
                            {s.completed ? (
                              <span className="inline-flex items-center gap-1 text-sm font-semibold text-success">
                                <CheckCircle2 size={14} />
                                {s.completedAt ? formatDate(s.completedAt) : 'نعم'}
                              </span>
                            ) : (
                              <span className="text-sm text-text-muted">لم ينهِ بعد</span>
                            )}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-4 flex items-center gap-2 border-t border-glass-white-10 pt-3">
                        {s.completed && (
                          <button
                            type="button"
                            onClick={() => handleDownloadOne(s)}
                            disabled={downloadingAll || !!downloadingUserId}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3 py-2 text-sm font-semibold text-accent-text transition-colors hover:bg-[var(--accent-soft-2)] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {downloadingUserId === s.userId ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <Download size={14} />
                            )}
                            الشهادة
                          </button>
                        )}
                        <ImpersonateButton userId={s.userId} compact />
                      </div>
                    </div>
                  ))}
                </div>

                <p className="mt-4 text-center text-xs text-text-muted">
                  إجمالي الطلاب: {students.length} — أنهوا الدورة: {students.filter((s) => s.completed).length}
                </p>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
