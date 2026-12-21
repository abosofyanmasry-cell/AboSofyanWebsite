'use client';

// ============================================================
// سجل المهارات الحي — رابط دائم واحد للطالب يكبر مع إنجازاته
// بدل شهادة منفصلة لكل دورة، هذه صفحة واحدة تعرض دائمًا آخر تحديث
// ============================================================

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Award, BookOpen, CheckCircle2, Star, TrendingUp, ExternalLink } from 'lucide-react';
import { getSkillRecordByCode, SkillRecordData } from '@/actions/skill-record';
import { formatDate } from '@/lib/utils';

export default function SkillRecordPage() {
  const params = useParams<{ code: string }>();
  const [data, setData] = useState<SkillRecordData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    getSkillRecordByCode(params.code).then((res) => {
      if (!res) setNotFound(true);
      else setData(res);
      setLoading(false);
    });
  }, [params.code]);

  if (loading) {
    return (
      <main className="section py-16 text-center">
        <p className="text-text-secondary">جاري التحميل...</p>
      </main>
    );
  }

  if (notFound || !data) {
    return (
      <main className="section py-16 text-center">
        <p className="text-text-secondary">سجل المهارات غير موجود أو الرابط غير صحيح</p>
      </main>
    );
  }

  const completedCourses = data.courses.filter((c) => c.completed);
  const inProgressCourses = data.courses.filter((c) => !c.completed && c.percent > 0);

  return (
    <main className="section py-12">
      <div className="container max-w-2xl mx-auto">
        {/* Header card */}
        <div className="relative overflow-hidden bg-gradient-to-br from-accent/20 to-transparent border border-accent/30 rounded-[var(--radius-lg)] p-6 mb-6 text-center">
          {data.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={data.avatar}
              alt={data.name}
              className="w-16 h-16 rounded-full object-cover mx-auto mb-3 border-2 border-accent"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-accent/20 text-accent flex items-center justify-center text-xl font-bold mx-auto mb-3">
              {data.name?.[0] || '?'}
            </div>
          )}
          <h1 className="text-2xl font-bold text-text-primary">{data.name}</h1>
          <p className="text-accent font-semibold mt-1">{data.level}</p>
          <p className="text-text-muted text-xs mt-1">
            سجل مهارات حي — يتحدث تلقائيًا مع كل دورة جديدة أو مستوى يُنجزه الطالب
          </p>
          {data.nextLevel && data.pointsToNext !== undefined && data.pointsToNext > 0 && (
            <p className="text-text-secondary text-xs mt-2">
              يتبقى {data.pointsToNext} نقطة للوصول إلى مستوى &quot;{data.nextLevel}&quot;
            </p>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Stat icon={<Star size={18} />} label="النقاط" value={data.points} />
          <Stat icon={<CheckCircle2 size={18} />} label="دورات مكتملة" value={data.coursesCompleted} />
          <Stat icon={<BookOpen size={18} />} label="دروس مشاهَدة" value={data.lessonsWatched} />
          <Stat icon={<TrendingUp size={18} />} label="متوسط الاختبارات" value={`${data.quizAverage}%`} />
        </div>

        {data.currentStreak > 0 && (
          <p className="text-center text-sm text-accent mb-6">
            🔥 متتابع {data.currentStreak} يوم من النشاط (أطول تتابع: {data.longestStreak} يوم)
          </p>
        )}

        {/* Completed courses */}
        <div className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] p-6 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <Award size={20} className="text-accent" />
            <h2 className="text-xl font-semibold text-text-primary">دورات مكتملة</h2>
          </div>
          {completedCourses.length === 0 ? (
            <p className="text-text-secondary text-sm">لا توجد دورات مكتملة بعد</p>
          ) : (
            <ul className="space-y-3">
              {completedCourses.map((c) => (
                <li
                  key={c.courseId}
                  className="flex items-center justify-between gap-3 p-3 rounded-[var(--radius-md)] bg-bg-secondary"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Award size={18} className="text-accent shrink-0" />
                    <div className="min-w-0">
                      <p className="text-text-primary font-medium truncate">{c.courseTitle}</p>
                      {c.completedAt && (
                        <p className="text-text-muted text-xs">اكتملت في {formatDate(c.completedAt)}</p>
                      )}
                    </div>
                  </div>
                  <Link
                    href={`/courses/${c.courseSlug}/certificate`}
                    className="text-xs text-accent shrink-0 flex items-center gap-1 hover:underline"
                  >
                    عرض شهادة الدورة
                    <ExternalLink size={14} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* In progress */}
        {inProgressCourses.length > 0 && (
          <div className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] p-6">
            <div className="flex items-center gap-2 mb-4">
              <BookOpen size={20} className="text-accent" />
              <h2 className="text-xl font-semibold text-text-primary">قيد التقدّم</h2>
            </div>
            <ul className="space-y-3">
              {inProgressCourses.map((c) => (
                <li key={c.courseId} className="p-3 rounded-[var(--radius-md)] bg-bg-secondary">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-text-primary font-medium">{c.courseTitle}</span>
                    <span className="text-xs text-text-muted">{c.percent}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[var(--color-surface-glass)] overflow-hidden">
                    <div className="h-full bg-accent rounded-full transition-all" style={{ width: `${c.percent}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </main>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | number }) {
  return (
    <div className="relative overflow-hidden bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-lg rounded-[var(--radius-lg)] p-4 text-center">
      <span className="text-accent mb-2 flex justify-center">{icon}</span>
      <p className="text-xl font-extrabold text-text-primary">{value}</p>
      <p className="text-xs text-text-muted mt-1">{label}</p>
    </div>
  );
}
