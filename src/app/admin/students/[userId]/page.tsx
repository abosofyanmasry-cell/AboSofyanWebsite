'use client';

// ============================================================
// تحليل الطالب — لوحة المدير: تفصيل كامل لنقاط القوة والضعف
// بما في ذلك الأسئلة المحدّدة التي أخطأ فيها الطالب (وليس فقط اسم الدرس)
// ============================================================

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ImpersonateButton } from '@/components/features/ImpersonateButton';
import {
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Star,
  BookOpen,
  CheckCircle2,
  Target,
  Flame,
  ListChecks,
  XCircle,
} from 'lucide-react';
import { getStudentAnalytics, StudentAnalytics } from '@/actions/admin-student-analytics';

type Tab = 'strengths' | 'weaknesses' | 'questions';

export default function AdminStudentAnalyticsPage() {
  const params = useParams<{ userId: string }>();
  const [data, setData] = useState<StudentAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('weaknesses');

  useEffect(() => {
    getStudentAnalytics(params.userId).then((res) => {
      setData(res);
      setLoading(false);
    });
  }, [params.userId]);

  if (loading) {
    return <p className="text-text-secondary">جاري التحميل...</p>;
  }

  if (!data) {
    return <p className="text-text-secondary">تعذّر العثور على بيانات هذا الطالب</p>;
  }

  const tabs: { id: Tab; label: string; count: number; icon: React.ReactNode }[] = [
    { id: 'weaknesses', label: 'نقاط الضعف', count: data.weaknesses.length, icon: <TrendingDown size={15} /> },
    { id: 'strengths', label: 'نقاط القوة', count: data.strengths.length, icon: <TrendingUp size={15} /> },
    { id: 'questions', label: 'الأسئلة الخاطئة', count: data.wrongQuestions.length, icon: <ListChecks size={15} /> },
  ];

  return (
    <div>
      <Link
        href="/admin/students"
        className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-accent-text transition-colors mb-4"
      >
        <ArrowRight size={16} />
        العودة للطلاب والدورات
      </Link>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">{data.name}</h1>
          <p className="text-text-secondary text-sm">{data.email}</p>
        </div>
        <ImpersonateButton userId={params.userId} />
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
        <SummaryCard icon={<Star size={18} />} label="النقاط" value={data.points} />
        <SummaryCard icon={<BookOpen size={18} />} label="دورات مسجّلة" value={data.coursesEnrolled} />
        <SummaryCard icon={<CheckCircle2 size={18} />} label="دورات مكتملة" value={data.coursesCompleted} />
        <SummaryCard icon={<Target size={18} />} label="متوسط الاختبارات" value={`${data.overallQuizAverage}%`} />
        <SummaryCard
          icon={<Flame size={18} />}
          label="أطول تتابع نشاط"
          value={`${data.longestStreak} يوم`}
        />
      </div>

      {data.currentStreak > 0 && (
        <p className="text-sm text-accent-text mb-6">🔥 الطالب نشط حاليًا منذ {data.currentStreak} يوم متتالي</p>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 mb-4">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-medium transition-colors border ${
              tab === t.id
                ? 'bg-accent text-white border-accent'
                : 'bg-bg-secondary text-text-secondary border-glass-white-15 hover:text-text-primary'
            }`}
          >
            {t.icon}
            {t.label}
            <span className="opacity-70">({t.count})</span>
          </button>
        ))}
      </div>

      <div className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-lg rounded-[var(--radius-lg)] p-5">
        {tab === 'weaknesses' && (
          <TopicList
            items={data.weaknesses}
            emptyText="لا توجد نقاط ضعف واضحة — أداء جيد بشكل عام"
            colorClass="text-error"
          />
        )}

        {tab === 'strengths' && (
          <TopicList
            items={data.strengths}
            emptyText="لا توجد بيانات كافية بعد لتحديد نقاط القوة"
            colorClass="text-success"
          />
        )}

        {tab === 'questions' && (
          <div>
            {data.wrongQuestions.length === 0 ? (
              <p className="text-text-secondary text-sm">لم يخطئ الطالب في أي سؤال حتى الآن 🎉</p>
            ) : (
              <ul className="space-y-3">
                {data.wrongQuestions.map((q, i) => (
                  <li key={i} className="p-4 rounded-[var(--radius-md)] bg-bg-secondary">
                    <div className="flex items-start gap-2 mb-2">
                      <XCircle size={16} className="text-error shrink-0 mt-0.5" />
                      <p className="text-text-primary text-sm font-medium">{q.question}</p>
                    </div>
                    <p className="text-text-muted text-xs mb-2">
                      {q.courseTitle} · {q.lessonTitle}
                    </p>
                    <div className="grid sm:grid-cols-2 gap-2 text-xs">
                      <div className="p-2 rounded bg-error/10 text-error">إجابة الطالب: {q.selectedAnswer}</div>
                      <div className="p-2 rounded bg-success/10 text-success">
                        الإجابة الصحيحة: {q.correctAnswer}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <p className="text-text-muted text-xs mt-6">
        نقاط القوة والضعف مبنية على نتائج اختبارات الدروس ({data.quizzesTaken} اختبارًا) — كل اختبار بنسبة أقل من
        70% يُعتبر بحاجة لمراجعة.
      </p>
    </div>
  );
}

function TopicList({
  items,
  emptyText,
  colorClass,
}: {
  items: StudentAnalytics['weaknesses'];
  emptyText: string;
  colorClass: string;
}) {
  if (items.length === 0) {
    return <p className="text-text-secondary text-sm">{emptyText}</p>;
  }
  return (
    <ul className="space-y-2">
      {items.map((t, i) => (
        <li
          key={`${t.lessonId}-${i}`}
          className="p-3 rounded-[var(--radius-md)] bg-bg-secondary flex items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <p className="text-text-primary text-sm font-medium truncate">{t.lessonTitle}</p>
            <p className="text-text-muted text-xs truncate">
              {t.courseTitle} · {t.score}/{t.total} إجابة صحيحة
            </p>
          </div>
          <span className={`font-bold shrink-0 ${colorClass}`}>{t.percentage}%</span>
        </li>
      ))}
    </ul>
  );
}

function SummaryCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | number }) {
  return (
    <div className="relative overflow-hidden bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-lg rounded-[var(--radius-lg)] p-5">
      <span className="absolute inset-y-0 right-0 w-1 bg-accent" />
      <span className="text-accent mb-3 block">{icon}</span>
      <p className="text-2xl font-extrabold text-text-primary">{value}</p>
      <p className="text-xs text-text-muted mt-1">{label}</p>
    </div>
  );
}
