'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { getAdminStats, type AdminStats } from '@/actions/admin-stats';
import {
  EnrollmentTrendChart,
  StackedCategoryEnrollmentsChart,
  UsersRevenueLineChart,
  CourseCategoryPieChart,
} from '@/components/features';
import {
  BookOpen,
  Users,
  Ticket,
  TicketCheck,
  GraduationCap,
  Percent,
  BarChart3,
  FileText,
  Star,
  ListChecks,
  MessageCircle,
  BadgePercent,
  ArrowLeft,
  Sparkles,
  Zap,
} from 'lucide-react';

const emptyStats: AdminStats = {
  coursesCount: 0,
  usersCount: 0,
  invitationCodesCount: 0,
  unusedInvitationCodesCount: 0,
  enrollmentsCount: 0,
  discountedCoursesCount: 0,
};

const quickLinks = [
  { href: '/admin/courses', label: 'الدورات والخصومات', desc: 'إضافة وتعديل الدورات والأسعار', icon: Percent },
  { href: '/admin/content', label: 'محتوى الموقع', desc: 'نصوص وصور الصفحة الرئيسية', icon: FileText },
  { href: '/admin/quizzes', label: 'اختبارات الدروس', desc: 'إنشاء وإدارة الاختبارات', icon: ListChecks },
  { href: '/admin/invitations', label: 'أكواد الدعوة', desc: 'إنشاء أكواد تفعيل الدورات', icon: Ticket },
  { href: '/admin/discount-codes', label: 'أكواد الخصم', desc: 'كوبونات وعروض ترويجية', icon: BadgePercent },
  { href: '/admin/users', label: 'المستخدمين', desc: 'إدارة حسابات المستخدمين', icon: Users },
  { href: '/admin/students', label: 'الطلاب والدورات', desc: 'متابعة تقدم الطلاب', icon: GraduationCap },
  { href: '/admin/reviews', label: 'التقييمات', desc: 'مراجعة وإظهار آراء الطلاب', icon: Star },
  { href: '/admin/consultations', label: 'باقات الاستشارات', desc: 'تعديل الباقات والأسعار', icon: MessageCircle },
];

export default function AdminDashboardPage() {
  const { data: session } = useSession();
  const [stats, setStats] = useState<AdminStats>(emptyStats);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAdminStats().then((data) => {
      setStats(data);
      setLoading(false);
    });
  }, []);

  const cards = [
    { label: 'الدورات', value: stats.coursesCount, icon: BookOpen, href: '/admin/courses', tone: 'accent' },
    { label: 'دورات عليها خصم', value: stats.discountedCoursesCount, icon: Percent, href: '/admin/courses', tone: 'gold' },
    { label: 'المستخدمين', value: stats.usersCount, icon: Users, href: '/admin/users', tone: 'navy' },
    { label: 'التسجيلات', value: stats.enrollmentsCount, icon: GraduationCap, href: '/admin/users', tone: 'success' },
    { label: 'أكواد الدعوة', value: stats.invitationCodesCount, icon: Ticket, href: '/admin/invitations', tone: 'info' },
    { label: 'أكواد غير مستخدمة', value: stats.unusedInvitationCodesCount, icon: TicketCheck, href: '/admin/invitations', tone: 'accent' },
  ];

  const today = new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
  const firstName = session?.user?.name?.split(' ')[0];

  return (
    <div className="space-y-8">
      {/* ── Welcome banner ── */}
      <section className="admin-hero">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-5">
          <div className="min-w-0">
            <span className="kicker mb-4">
              <Sparkles size={14} /> {today}
            </span>
            <h1 className="text-2xl md:text-3xl font-extrabold text-text-primary leading-snug">
              {firstName ? `أهلاً ${firstName}، ` : 'أهلاً بك، '}
              <span className="text-gradient-accent bg-clip-text text-transparent">هذه حالة المنصة الآن</span>
            </h1>
            <p className="text-text-secondary mt-2 text-sm md:text-base">
              نظرة سريعة على الدورات والطلاب والتسجيلات، مع اختصارات لكل أقسام الإدارة.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/admin/courses"
              className="btn-shine inline-flex items-center gap-2 px-5 h-11 rounded-[var(--radius-md)] text-white text-sm font-bold bg-gradient-to-br from-accent-500 to-accent-600 hover:-translate-y-0.5 hover:shadow-[var(--shadow-accent)] transition-all"
            >
              <Percent size={16} /> إدارة الدورات
            </Link>
            <Link
              href="/admin/invitations"
              className="inline-flex items-center gap-2 px-5 h-11 rounded-[var(--radius-md)] text-text-primary text-sm font-bold bg-[var(--color-bg-default)] border border-glass-white-15 hover:border-[var(--accent-line)] hover:-translate-y-0.5 transition-all"
            >
              <Ticket size={16} /> إنشاء كود دعوة
            </Link>
          </div>
        </div>
      </section>

      {/* ── Stat cards ── */}
      <section>
        <h2 className="admin-section-title">
          <Zap size={15} /> نظرة عامة
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {cards.map((card) => (
            <Link key={card.label} href={card.href} className={`admin-stat tone-${card.tone} group`}>
              <span className="admin-stat-icon">
                <card.icon size={22} />
              </span>
              <span className="min-w-0">
                <span className="block text-3xl font-extrabold text-text-primary tabular-nums leading-none">
                  {loading ? <span className="inline-block h-7 w-14 rounded-md bg-glass-white-8 animate-pulse" /> : card.value}
                </span>
                <span className="block text-sm text-text-muted mt-2">{card.label}</span>
              </span>
              <ArrowLeft size={16} className="admin-stat-arrow" />
            </Link>
          ))}
        </div>
      </section>

      {/* ── Charts ── */}
      <section>
        <h2 className="admin-section-title">
          <BarChart3 size={15} /> التسجيلات والإيرادات
        </h2>
        <div className="[&>div]:!mt-0">
          <EnrollmentTrendChart />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
          <StackedCategoryEnrollmentsChart />
          <UsersRevenueLineChart />
          <div className="lg:col-span-2">
            <CourseCategoryPieChart />
          </div>
        </div>
      </section>

      {/* ── Quick access ── */}
      <section>
        <h2 className="admin-section-title">
          <Sparkles size={15} /> اختصارات سريعة
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickLinks.map((l) => (
            <Link key={l.href} href={l.href} className="surface-card group flex items-center gap-4 p-5">
              <span className="icon-tile w-12 h-12 shrink-0">
                <l.icon size={22} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold text-text-primary">{l.label}</span>
                <span className="block text-xs text-text-muted mt-0.5 truncate">{l.desc}</span>
              </span>
              <ArrowLeft size={16} className="text-text-muted group-hover:text-accent group-hover:-translate-x-1 transition-all" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
