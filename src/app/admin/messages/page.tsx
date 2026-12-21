'use client';

// ============================================================
// Admin Messages Page — قائمة محادثات الطلاب + دردشة نصية
// ============================================================

import { useEffect, useState, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { MessageCircle, User as UserIcon, ArrowRight } from 'lucide-react';
import { ChatPanel } from '@/components/features';
import { getAdminConversations, type ConversationSummaryDTO } from '@/actions/chat';
import { cn } from '@/lib/utils';

const POLL_INTERVAL_MS = 30000; // كان 5ث وكل مرة تجميع كامل لمجموعة الرسائل

function AdminMessagesContent() {
  const searchParams = useSearchParams();
  const [conversations, setConversations] = useState<ConversationSummaryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const fetchConversations = useCallback(async () => {
    const data = await getAdminConversations();
    setConversations(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchConversations();
    const interval = setInterval(fetchConversations, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [fetchConversations]);

  // لو المدير جه من جرس الإشعارات برابط فيه ?student=، نفتح المحادثة دي تلقائيًا
  useEffect(() => {
    const fromQuery = searchParams.get('student');
    if (fromQuery) setSelectedId(fromQuery);
  }, [searchParams]);

  const selected = conversations.find((c) => c.studentId === selectedId);

  return (
    <div>
      <div className="flex items-center gap-2 mb-6">
        <MessageCircle size={22} className="text-accent" />
        <h1 className="text-2xl font-bold text-text-primary">رسائل الطلاب</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-4">
        {/* Conversations list */}
        <div className={cn("bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] overflow-hidden lg:max-h-[640px] lg:overflow-y-auto", selected && "hidden lg:block")}>
          {loading ? (
            <p className="text-text-secondary text-sm text-center py-8 px-4">جاري التحميل...</p>
          ) : conversations.length === 0 ? (
            <p className="text-text-secondary text-sm text-center py-8 px-4">
              لا توجد محادثات بعد
            </p>
          ) : (
            <ul className="divide-y divide-glass-white-10">
              {conversations.map((c) => (
                <li key={c.studentId}>
                  <button
                    onClick={() => setSelectedId(c.studentId)}
                    className={cn(
                      'w-full text-right px-4 py-3 flex items-start gap-3 transition-colors hover:bg-glass-white-8',
                      selectedId === c.studentId && 'bg-accent/10'
                    )}
                  >
                    <div className="w-9 h-9 rounded-full bg-accent/15 flex items-center justify-center shrink-0">
                      <UserIcon size={16} className="text-accent" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-text-primary truncate">
                          {c.studentName}
                        </span>
                        {c.unreadCount > 0 && (
                          <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-accent-solid text-white text-[10px] font-semibold shrink-0">
                            {c.unreadCount}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-text-muted truncate mt-0.5">{c.lastMessage}</p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Chat panel */}
        <div className={cn(!selected && "hidden lg:block")}>
          {selected && (
            <button type="button" onClick={() => setSelectedId(null)} className="lg:hidden mb-2 inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-accent">
              <ArrowRight size={16} /> رجوع للمحادثات
            </button>
          )}
          {selected ? (
            <ChatPanel
              key={selected.studentId}
              studentId={selected.studentId}
              partnerName={selected.studentName}
            />
          ) : (
            <div className="flex items-center justify-center h-full min-h-[320px] bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] text-text-secondary text-sm">
              اختر محادثة من القائمة لعرض الرسائل
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminMessagesPage() {
  return (
    <Suspense fallback={null}>
      <AdminMessagesContent />
    </Suspense>
  );
}
