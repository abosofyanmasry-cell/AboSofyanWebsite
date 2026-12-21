'use client';

// ============================================================
// Admin Groups Page — جروبات الدورات (المدرب + الطلاب المشتركين)
// ============================================================

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Users, BookOpen, ArrowRight, Flag, Eraser } from 'lucide-react';
import { GroupChatView } from '@/components/features';
import { getMyGroupCourses, type GroupCourseSummaryDTO } from '@/actions/group-chat';
import { cn } from '@/lib/utils';

function AdminGroupsContent() {
  const searchParams = useSearchParams();
  const [courses, setCourses] = useState<GroupCourseSummaryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    getMyGroupCourses(true).then((data) => {
      setCourses(data);
      setLoading(false);
      const fromQuery = searchParams.get('course');
      if (fromQuery) setSelectedId(fromQuery);
      else if (data.length > 0 && window.innerWidth >= 1024) setSelectedId(data[0].courseId);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selected = courses.find((c) => c.courseId === selectedId);

  return (
    <div>
      <div className="flex items-center gap-2 mb-6">
        <Users size={22} className="text-accent" />
        <h1 className="text-2xl font-bold text-text-primary">جروبات الدورات</h1>
        <div className="ms-auto flex flex-wrap gap-2">
          <Link href="/admin/chat-reports" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-glass-white-15 px-3 text-xs font-semibold text-text-primary hover:bg-glass-white-6">
            <Flag size={14} /> البلاغات
          </Link>
          <Link href="/admin/chat-cleanup" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-glass-white-15 px-3 text-xs font-semibold text-text-primary hover:bg-glass-white-6">
            <Eraser size={14} /> حذف السجل
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-4">
        {/* Courses list */}
        <div className={cn("bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] overflow-hidden lg:max-h-[640px] lg:overflow-y-auto", selected && "hidden lg:block")}>
          {loading ? (
            <p className="text-text-secondary text-sm text-center py-8 px-4">جاري التحميل...</p>
          ) : courses.length === 0 ? (
            <p className="text-text-secondary text-sm text-center py-8 px-4">لا توجد دورات لها مشتركون بعد</p>
          ) : (
            <ul className="divide-y divide-glass-white-10">
              {courses.map((c) => (
                <li key={c.courseId}>
                  <button
                    onClick={() => setSelectedId(c.courseId)}
                    className={cn(
                      'w-full text-right px-4 py-3 flex items-center gap-3 transition-colors hover:bg-glass-white-8',
                      selectedId === c.courseId && 'bg-accent/10'
                    )}
                  >
                    <div className="w-9 h-9 rounded-[var(--radius-sm)] overflow-hidden bg-accent/15 flex items-center justify-center shrink-0 relative">
                      {c.thumbnail ? (
                        <Image src={c.thumbnail} alt={c.courseTitle} fill className="object-cover" />
                      ) : (
                        <BookOpen size={16} className="text-accent" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-text-primary truncate">{c.courseTitle}</p>
                      <p className="text-xs text-text-muted mt-0.5">{c.memberCount} عضو</p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Group chat */}
        <div className={cn(!selected && "hidden lg:block")}>
          {selected && (
            <button type="button" onClick={() => setSelectedId(null)} className="lg:hidden mb-2 inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-accent">
              <ArrowRight size={16} /> رجوع للجروبات
            </button>
          )}
          {selected ? (
            <GroupChatView key={selected.courseId} courseId={selected.courseId} courseTitle={selected.courseTitle} thumbnail={selected.thumbnail} />
          ) : (
            <div className="flex items-center justify-center h-full min-h-[320px] bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] text-text-secondary text-sm">
              اختر دورة من القائمة لعرض جروبها
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminGroupsPage() {
  return (
    <Suspense fallback={null}>
      <AdminGroupsContent />
    </Suspense>
  );
}
