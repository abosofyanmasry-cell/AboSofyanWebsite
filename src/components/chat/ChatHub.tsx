'use client';

// ============================================================
// ChatHub — صفحة الدردشات الموحّدة (تشبه تطبيقات المراسلة)
//   يمين: صندوق المحادثات (المدرب + جروبات الدورات + الطلاب) بحث وفلاتر وعدّاد غير مقروء
//   يسار: المحادثة المفتوحة — وعلى الجوال تنتقل بين القائمة والمحادثة بزر رجوع
// الرابط المباشر: /chat?c=trainer | /chat?c=group:<courseId> | /chat?c=peer:<userId>
// ============================================================

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, SquarePen, MessageCircle, Users, MoreVertical, Ban, ShieldCheck, Loader2, Check, CheckCheck } from 'lucide-react';
import { ChatPanel } from '@/components/features/ChatPanel';
import { GroupChatView } from '@/components/features/GroupChatView';
import { ChatAvatar } from '@/components/chat/ChatAvatar';
import { NewChatDialog } from '@/components/chat/NewChatDialog';
import { getChatInbox, getPeerProfile, setPeerBlocked } from '@/actions/chat-hub';
import { useToast } from '@/components/ui';
import { cn } from '@/lib/utils';
import type { ChatUserDTO, InboxItemDTO } from '@/types/chat';
import type { GroupMemberDTO } from '@/actions/group-chat';

const INBOX_POLL_MS = 20000;

type Filter = 'all' | 'unread' | 'groups' | 'students';

function shortTime(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const yesterday = new Date();
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === yesterday.toDateString()) return 'أمس';
  return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' });
}

// ------------------------------------------------------------
// صف محادثة في الصندوق
// ------------------------------------------------------------
function InboxRow({ item, active, onOpen }: { item: InboxItemDTO; active: boolean; onOpen: () => void }) {
  const variant = item.kind === 'group' ? 'group' : item.kind === 'trainer' ? 'trainer' : 'user';
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-current={active ? 'true' : undefined}
      className={cn(
        'flex w-full items-center gap-3 px-3 py-2.5 text-start transition-colors',
        active ? 'bg-accent/10' : 'hover:bg-glass-white-6'
      )}
    >
      <ChatAvatar name={item.title} src={item.avatar} size={46} online={item.online} variant={variant} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="min-w-0 flex-1 truncate text-sm font-bold text-text-primary">{item.title}</span>
          {item.kind === 'trainer' && (
            <span className="shrink-0 rounded-full bg-accent/15 px-1.5 py-px text-[9px] font-bold text-accent-text">المدرب</span>
          )}
          <span className={cn('shrink-0 text-[11px]', item.unread > 0 ? 'font-semibold text-accent-text' : 'text-text-muted')}>
            {shortTime(item.lastAt)}
          </span>
        </span>
        <span className="mt-0.5 flex items-center gap-1.5">
          {item.lastFromMe && item.kind !== 'group' && <CheckCheck size={13} className="shrink-0 text-text-muted" />}
          <span className={cn('min-w-0 flex-1 truncate text-xs', item.unread > 0 ? 'font-medium text-text-primary' : 'text-text-muted')}>
            {item.preview || (item.kind === 'group' ? 'ابدأ المحادثة مع زملائك' : 'لا توجد رسائل بعد')}
          </span>
          {item.unread > 0 && (
            <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-accent-solid px-1.5 text-[11px] font-bold text-white">
              {item.unread > 99 ? '99+' : item.unread}
            </span>
          )}
        </span>
      </span>
    </button>
  );
}

// ------------------------------------------------------------
// محادثة طالب ↔ طالب (تجلب بيانات الطرف الآخر وحالة الحظر)
// ------------------------------------------------------------
function PeerConversation({ peerId, onBack }: { peerId: string; onBack: () => void }) {
  const { toast } = useToast();
  const [profile, setProfile] = useState<{ user: ChatUserDTO; blockedByMe: boolean; blockedMe: boolean } | null>(null);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const p = await getPeerProfile(peerId);
    setProfile(p);
    setLoading(false);
  }, [peerId]);

  useEffect(() => {
    setLoading(true);
    setProfile(null);
    load();
    const t = setInterval(() => document.visibilityState === 'visible' && load(), 30000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [menuOpen]);

  const toggleBlock = async () => {
    if (!profile) return;
    const next = !profile.blockedByMe;
    if (next && !confirm(`هل تريد حظر ${profile.user.name}؟ لن تتمكنا من تبادل الرسائل حتى تلغي الحظر.`)) return;
    setBusy(true);
    const res = await setPeerBlocked(peerId, next);
    setBusy(false);
    setMenuOpen(false);
    if (!res.success) {
      toast(res.error || 'حدث خطأ', 'error');
      return;
    }
    toast(next ? 'تم حظر الطالب' : 'تم إلغاء الحظر', 'success');
    load();
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center gap-2 text-sm text-text-secondary">
        <Loader2 size={16} className="animate-spin" /> جاري التحميل...
      </div>
    );
  }
  if (!profile) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-sm text-text-secondary">تعذّر العثور على هذا الطالب</p>
        <button type="button" onClick={onBack} className="rounded-full bg-accent-500 px-4 py-2 text-sm font-semibold text-white md:hidden">
          العودة للدردشات
        </button>
      </div>
    );
  }

  const { user, blockedByMe, blockedMe } = profile;
  const subtitle = user.online
    ? 'متصل الآن'
    : user.lastSeenAt
      ? `آخر ظهور ${shortTime(user.lastSeenAt)}`
      : 'طالب';

  const disabledReason = blockedByMe ? (
    <span>
      قمت بحظر هذا الطالب.{' '}
      <button type="button" onClick={toggleBlock} disabled={busy} className="font-semibold text-accent-text underline">
        إلغاء الحظر
      </button>
    </span>
  ) : blockedMe ? (
    'لا يمكنك مراسلة هذا الطالب'
  ) : undefined;

  return (
    <ChatPanel
      key={peerId}
      mode="peer"
      peerId={peerId}
      fill
      className="max-md:rounded-none max-md:border-0"
      partnerName={user.name}
      partnerAvatar={user.avatar}
      partnerOnline={user.online}
      partnerSubtitle={subtitle}
      emptyLabel={`ابدأ محادثتك مع ${user.name}`}
      onBack={onBack}
      composerDisabledReason={disabledReason}
      headerActions={
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-glass-white-8 hover:text-text-primary"
            aria-label="المزيد"
          >
            <MoreVertical size={18} />
          </button>
          {menuOpen && (
            <div className="absolute end-0 top-full z-30 mt-1 w-44 overflow-hidden rounded-[var(--radius-md)] border border-glass-white-15 bg-[var(--color-surface-glass)] shadow-xl">
              <button
                type="button"
                onClick={toggleBlock}
                disabled={busy}
                className="flex w-full items-center gap-2 px-3 py-2.5 text-start text-sm text-text-primary transition-colors hover:bg-glass-white-8"
              >
                <Ban size={15} className={blockedByMe ? 'text-text-muted' : 'text-error'} />
                {blockedByMe ? 'إلغاء الحظر' : 'حظر الطالب'}
              </button>
            </div>
          )}
        </div>
      }
    />
  );
}

// ------------------------------------------------------------
// الصفحة الرئيسية للدردشات
// ------------------------------------------------------------
export function ChatHub() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedKey = searchParams.get('c') || '';

  const [items, setItems] = useState<InboxItemDTO[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const [showNew, setShowNew] = useState(false);

  // منع تمرير الصفحة نفسها — الدردشة تملأ الشاشة وتتمرّر داخليًا فقط
  useEffect(() => {
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prev;
    };
  }, []);

  const refresh = useCallback(async () => {
    const data = await getChatInbox();
    if (data.isTrainer) {
      // المدرب له صندوق خاص في لوحة المدير
      router.replace('/admin/messages');
      return;
    }
    setItems(data.items);
    setLoaded(true);
  }, [router]);

  useEffect(() => {
    refresh();
    const t = setInterval(() => document.visibilityState === 'visible' && refresh(), INBOX_POLL_MS);
    const onVisible = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refresh]);

  // بعد فتح محادثة نحدّث الصندوق بعد لحظة لتصفير عدّاد غير المقروء
  useEffect(() => {
    if (!selectedKey) return;
    const t = setTimeout(refresh, 1200);
    return () => clearTimeout(t);
  }, [selectedKey, refresh]);

  const openKey = useCallback((key: string) => router.push(`/chat?c=${key}`), [router]);
  const closeConversation = useCallback(() => router.push('/chat'), [router]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return items.filter((i) => {
      if (query && !i.title.toLowerCase().includes(query)) return false;
      if (filter === 'unread') return i.unread > 0;
      if (filter === 'groups') return i.kind === 'group';
      if (filter === 'students') return i.kind === 'peer';
      return true;
    });
  }, [items, q, filter]);

  const totalUnread = items.reduce((n, i) => n + i.unread, 0);
  const selectedItem = items.find((i) => i.key === selectedKey);

  const handleOpenMember = (m: GroupMemberDTO) => {
    if (m.role === 'admin') openKey('trainer');
    else openKey(`peer:${m.id}`);
  };

  const tabs: { id: Filter; label: string; count?: number }[] = [
    { id: 'all', label: 'الكل' },
    { id: 'unread', label: 'غير المقروء', count: totalUnread },
    { id: 'groups', label: 'الجروبات' },
    { id: 'students', label: 'الطلاب' },
  ];

  // ----- المحادثة المفتوحة -----
  let conversation: React.ReactNode;
  if (!selectedKey) {
    conversation = (
      <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
        <span className="flex h-20 w-20 items-center justify-center rounded-full bg-accent/10">
          <MessageCircle size={36} className="text-accent-text" />
        </span>
        <p className="text-lg font-bold text-text-primary">دردشات المنصة</p>
        <p className="max-w-sm text-sm text-text-secondary">
          اختر محادثة من القائمة، أو ابدأ محادثة جديدة مع أي طالب في المنصة.
        </p>
        <button
          type="button"
          onClick={() => setShowNew(true)}
          className="mt-1 inline-flex items-center gap-2 rounded-full bg-accent-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-600"
        >
          <SquarePen size={16} /> محادثة جديدة
        </button>
      </div>
    );
  } else if (selectedKey === 'trainer') {
    conversation = (
      <ChatPanel
        key="trainer"
        mode="dm"
        fill
        className="max-md:rounded-none max-md:border-0"
        partnerName={selectedItem?.title || 'المدرب'}
        partnerAvatar={selectedItem?.avatar}
        partnerOnline={selectedItem?.online}
        partnerVariant="trainer"
        partnerSubtitle={
          <span className="inline-flex items-center gap-1">
            <ShieldCheck size={11} /> المدرب
          </span>
        }
        emptyLabel="لا توجد رسائل بعد، ابدأ محادثتك مع المدرب الآن"
        onBack={closeConversation}
      />
    );
  } else if (selectedKey.startsWith('group:')) {
    const courseId = selectedKey.slice('group:'.length);
    if (!loaded) {
      conversation = (
        <div className="flex h-full items-center justify-center gap-2 text-sm text-text-secondary">
          <Loader2 size={16} className="animate-spin" /> جاري التحميل...
        </div>
      );
    } else if (!selectedItem) {
      conversation = (
        <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
          <Users size={30} className="text-text-muted" />
          <p className="text-sm text-text-secondary">أنت غير مشترك في هذه الدورة</p>
          <button type="button" onClick={closeConversation} className="rounded-full bg-accent-500 px-4 py-2 text-sm font-semibold text-white md:hidden">
            العودة للدردشات
          </button>
        </div>
      );
    } else {
      conversation = (
        <GroupChatView
          key={courseId}
          courseId={courseId}
          courseTitle={selectedItem.title}
          thumbnail={selectedItem.avatar}
          fill
          onBack={closeConversation}
          onOpenMember={handleOpenMember}
        />
      );
    }
  } else if (selectedKey.startsWith('peer:')) {
    conversation = <PeerConversation key={selectedKey} peerId={selectedKey.slice('peer:'.length)} onBack={closeConversation} />;
  } else {
    conversation = null;
  }

  return (
    <div className="mx-auto h-[calc(100dvh-72px-var(--promo-h,0px))] w-full max-w-[1200px] md:h-[calc(100dvh-80px-var(--promo-h,0px))] md:p-4">
      <div className="grid h-full min-h-0 md:grid-cols-[minmax(300px,360px)_minmax(0,1fr)] md:gap-3">
        {/* ===== صندوق المحادثات ===== */}
        <aside
          className={cn(
            'min-h-0 flex-col overflow-hidden border-glass-white-10 bg-[var(--color-bg-secondary)] md:flex md:rounded-[var(--radius-lg)] md:border',
            selectedKey ? 'hidden' : 'flex'
          )}
        >
          <div className="flex items-center gap-2 px-4 pb-2 pt-4">
            <h1 className="flex-1 text-xl font-extrabold text-text-primary">الدردشات</h1>
            <button
              type="button"
              onClick={() => setShowNew(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-accent-500 px-4 text-sm font-semibold text-white transition-colors hover:bg-accent-600"
              aria-label="محادثة جديدة"
            >
              <SquarePen size={16} />
              <span>جديدة</span>
            </button>
          </div>

          <div className="relative px-3 pb-2">
            <Search size={16} className="pointer-events-none absolute start-6 top-1/2 -translate-y-[60%] text-text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="ابحث في المحادثات..."
              className="h-10 w-full rounded-full border border-glass-white-15 bg-[var(--color-bg-default)] ps-10 pe-4 text-base text-text-primary placeholder-text-muted focus:border-accent focus:outline-none focus:ring-[3px] focus:ring-accent/20 sm:text-sm"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto px-3 pb-2 thin-scrollbar">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id)}
                className={cn(
                  'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors',
                  filter === t.id
                    ? 'border-accent bg-accent/15 text-accent-text'
                    : 'border-glass-white-10 text-text-secondary hover:bg-glass-white-6'
                )}
              >
                {t.label}
                {!!t.count && (
                  <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-solid px-1 text-[10px] text-white">
                    {t.count > 99 ? '99+' : t.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto border-t border-glass-white-10 thin-scrollbar">
            {!loaded ? (
              <div className="space-y-1 p-3">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex animate-pulse items-center gap-3 p-2">
                    <div className="h-[46px] w-[46px] rounded-full bg-glass-white-8" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-1/2 rounded bg-glass-white-8" />
                      <div className="h-3 w-3/4 rounded bg-glass-white-6" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
                <MessageCircle size={28} className="text-text-muted" />
                <p className="text-sm text-text-secondary">
                  {q || filter !== 'all' ? 'لا توجد محادثات مطابقة' : 'لا توجد محادثات بعد — ابدأ محادثة جديدة'}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-glass-white-10">
                {filtered.map((item) => (
                  <li key={item.key}>
                    <InboxRow item={item} active={item.key === selectedKey} onOpen={() => openKey(item.key)} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>

        {/* ===== المحادثة ===== */}
        <section
          className={cn(
            'min-h-0 min-w-0 flex-col overflow-hidden md:flex md:rounded-[var(--radius-lg)] md:border md:border-glass-white-10 md:bg-[var(--color-bg-secondary)]',
            selectedKey ? 'flex' : 'hidden'
          )}
        >
          <div className="min-h-0 flex-1">{conversation}</div>
        </section>
      </div>

      {showNew && (
        <NewChatDialog
          onClose={() => setShowNew(false)}
          onPick={(u) => {
            setShowNew(false);
            openKey(`peer:${u.id}`);
          }}
        />
      )}
    </div>
  );
}
