'use client';

// ============================================================
// GroupChatView — عرض جروب دورة: الدردشة + قائمة الأعضاء (لوحة جانبية)
// يُستخدم في صفحة الدردشات للطالب وفي لوحة المدير معًا
// ============================================================

import { useEffect, useMemo, useState } from 'react';
import { useSession } from 'next-auth/react';
import { Users, X, Search, MessageCircle, UserPlus, UserMinus, Undo2, Loader2 } from 'lucide-react';
import { ChatPanel } from '@/components/features/ChatPanel';
import { ChatAvatar } from '@/components/chat/ChatAvatar';
import { getGroupMembers, type GroupMemberDTO } from '@/actions/group-chat';
import { isCurrentUserAdmin } from '@/actions/site-content';
import {
  addGroupMember,
  removeGroupMember,
  getRemovedMembers,
  searchAddableStudents,
  type AddableStudentDTO,
} from '@/actions/group-admin';
import { useToast } from '@/components/ui';
import { cn } from '@/lib/utils';

interface GroupChatViewProps {
  courseId: string;
  courseTitle: string;
  thumbnail?: string;
  onBack?: () => void;
  /** يملأ ارتفاع الحاوية الأب (صفحة الدردشات) */
  fill?: boolean;
  className?: string;
  /** عند الضغط على عضو في القائمة (فتح محادثة خاصة معه) — لو غير موجود لا يظهر زر المراسلة */
  onOpenMember?: (member: GroupMemberDTO) => void;
}

const MEMBERS_REFRESH_MS = 60_000;

export function GroupChatView({ courseId, courseTitle, thumbnail, onBack, fill, className, onOpenMember }: GroupChatViewProps) {
  const { data: session } = useSession();
  const { toast } = useToast();
  const myId = session?.user?.id;
  const [isTrainer, setIsTrainer] = useState(false);
  const [removed, setRemoved] = useState<AddableStudentDTO[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [addQuery, setAddQuery] = useState('');
  const [addResults, setAddResults] = useState<AddableStudentDTO[]>([]);
  const [addSearching, setAddSearching] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [members, setMembers] = useState<GroupMemberDTO[]>([]);
  const [showMembers, setShowMembers] = useState(false);
  const [query, setQuery] = useState('');

  const reloadMembers = async () => {
    setMembers(await getGroupMembers(courseId));
    if (isTrainer) setRemoved(await getRemovedMembers(courseId));
  };

  useEffect(() => {
    if (!session?.user?.id) return;
    isCurrentUserAdmin().then(setIsTrainer);
  }, [session?.user?.id]);

  useEffect(() => {
    if (isTrainer) getRemovedMembers(courseId).then(setRemoved);
  }, [isTrainer, courseId]);

  // بحث عن طلاب لإضافتهم للجروب (بالاسم أو الإيميل)
  useEffect(() => {
    const q = addQuery.trim();
    if (!showAdd || q.length < 2) {
      setAddResults([]);
      return;
    }
    setAddSearching(true);
    const t = setTimeout(async () => {
      setAddResults(await searchAddableStudents(courseId, q));
      setAddSearching(false);
    }, 300);
    return () => clearTimeout(t);
  }, [addQuery, showAdd, courseId]);

  const handleRemove = async (m: GroupMemberDTO) => {
    if (!confirm(`إزالة ${m.name} من جروب الدورة؟ سيبقى مشتركًا في الدورة نفسها لكنه لن يرى الجروب ولن يستطيع المشاركة فيه.`)) return;
    setBusyId(m.id);
    const res = await removeGroupMember(courseId, m.id);
    setBusyId(null);
    if (!res.success) {
      toast(res.error || 'تعذرت الإزالة', 'error');
      return;
    }
    toast('تمت إزالة الطالب من الجروب', 'success');
    reloadMembers();
  };

  const handleAdd = async (u: AddableStudentDTO) => {
    setBusyId(u.id);
    const res = await addGroupMember(courseId, u.id);
    setBusyId(null);
    if (!res.success) {
      toast(res.error || 'تعذرت الإضافة', 'error');
      return;
    }
    toast(`تمت إضافة ${u.name} إلى الجروب`, 'success');
    setAddResults((cur) => cur.filter((x) => x.id !== u.id));
    reloadMembers();
  };

  useEffect(() => {
    let alive = true;
    const load = () => getGroupMembers(courseId).then((m) => alive && setMembers(m));
    load();
    // تحديث دوري لحالة "متصل الآن"
    const t = setInterval(() => document.visibilityState === 'visible' && load(), MEMBERS_REFRESH_MS);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [courseId]);

  const onlineCount = members.filter((m) => m.online).length;

  const visibleMembers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return members
      .filter((m) => !q || m.name.toLowerCase().includes(q))
      .sort((a, b) => {
        if (a.role !== b.role) return a.role === 'admin' ? -1 : 1;
        if (!!a.online !== !!b.online) return a.online ? -1 : 1;
        return a.name.localeCompare(b.name, 'ar');
      });
  }, [members, query]);

  return (
    <div className={cn('relative', fill && 'h-full min-h-0', className)}>
      <ChatPanel
        mode="group"
        courseId={courseId}
        partnerName={courseTitle}
        partnerAvatar={thumbnail}
        partnerSubtitle={
          members.length > 0 ? `${members.length} عضو${onlineCount > 0 ? ` · ${onlineCount} متصل الآن` : ''}` : undefined
        }
        emptyLabel="لا توجد رسائل في جروب هذه الدورة بعد، ابدأ المحادثة الآن"
        fill={fill}
        onBack={onBack}
        mentionables={members.map((m) => ({ id: m.id, name: m.name, avatar: m.avatar }))}
        composerDisabledReason={
          isTrainer && members.length > 0 && !members.some((m) => m.id === myId)
            ? 'أنت تشاهد هذا الجروب كمدير — الكتابة للمدرب والأعضاء فقط، ويمكنك إدارة الأعضاء من زر الأعضاء'
            : undefined
        }
        className={cn(fill && 'max-md:rounded-none max-md:border-0')}
        headerActions={
          <>
          {isTrainer && (
            <button
              type="button"
              onClick={() => {
                setShowMembers(true);
                setShowAdd(true);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-3 text-xs font-semibold text-accent-text transition-colors hover:bg-accent/20"
              aria-label="إدارة أعضاء الجروب"
            >
              <UserPlus size={15} />
              <span>إدارة الأعضاء</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowMembers(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-glass-white-10 px-3 text-xs font-medium text-text-secondary transition-colors hover:bg-glass-white-8 hover:text-text-primary"
            aria-label="عرض أعضاء الجروب"
          >
            <Users size={15} />
            <span>الأعضاء</span>
            {members.length > 0 && <span className="text-text-muted">({members.length})</span>}
          </button>
          </>
        }
      />

      {/* لوحة الأعضاء */}
      {showMembers && (
        <div className="absolute inset-0 z-30 flex" role="dialog" aria-label="أعضاء الجروب">
          <button
            type="button"
            aria-label="إغلاق قائمة الأعضاء"
            onClick={() => setShowMembers(false)}
            className="flex-1 bg-black/40 backdrop-blur-[2px]"
          />
          <div className="flex h-full w-[min(21rem,92%)] flex-col border-s border-glass-white-15 bg-[var(--color-bg-secondary)] shadow-2xl">
            <div className="flex items-center gap-2 border-b border-glass-white-10 px-3 py-3">
              <Users size={17} className="text-accent-text" />
              <p className="flex-1 text-sm font-bold text-text-primary">
                أعضاء الجروب <span className="font-normal text-text-muted">({members.length})</span>
              </p>
              <button
                type="button"
                onClick={() => setShowMembers(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-text-muted hover:bg-glass-white-8 hover:text-text-primary"
                aria-label="إغلاق"
              >
                <X size={17} />
              </button>
            </div>

            {isTrainer && (
              <div className="border-b border-glass-white-10 p-2.5">
                <button
                  type="button"
                  onClick={() => setShowAdd((v) => !v)}
                  className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-full border border-accent/40 bg-accent/10 text-sm font-semibold text-accent-text transition-colors hover:bg-accent/20"
                >
                  <UserPlus size={15} /> {showAdd ? 'إخفاء الإضافة' : 'إضافة طالب للجروب'}
                </button>
                {showAdd && (
                  <div className="mt-2 space-y-2">
                    <input
                      value={addQuery}
                      onChange={(e) => setAddQuery(e.target.value)}
                      placeholder="ابحث بالاسم أو الإيميل..."
                      className="h-10 w-full rounded-full border border-glass-white-15 bg-[var(--color-bg-default)] px-4 text-base text-text-primary placeholder-text-muted focus:border-accent focus:outline-none sm:text-sm"
                    />
                    {addSearching && (
                      <p className="flex items-center justify-center gap-2 py-2 text-xs text-text-muted">
                        <Loader2 size={13} className="animate-spin" /> جاري البحث...
                      </p>
                    )}
                    {!addSearching && addQuery.trim().length >= 2 && addResults.length === 0 && (
                      <p className="py-2 text-center text-xs text-text-muted">لا توجد نتائج</p>
                    )}
                    <ul className="max-h-48 divide-y divide-glass-white-10 overflow-y-auto thin-scrollbar">
                      {addResults.map((u) => (
                        <li key={u.id} className="flex items-center gap-2 py-2">
                          <ChatAvatar name={u.name} src={u.avatar} size={32} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm text-text-primary">{u.name}</span>
                            <span className="block truncate text-[10px] text-text-muted" dir="ltr">{u.email}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleAdd(u)}
                            disabled={busyId === u.id}
                            className="inline-flex h-8 items-center gap-1 rounded-full bg-accent-500 px-3 text-xs font-semibold text-white hover:bg-accent-600 disabled:opacity-50"
                          >
                            <UserPlus size={13} /> إضافة
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {members.length > 8 && (
              <div className="relative border-b border-glass-white-10 p-2.5">
                <Search size={15} className="pointer-events-none absolute start-5 top-1/2 -translate-y-1/2 text-text-muted" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="ابحث عن عضو..."
                  className="h-10 w-full rounded-full border border-glass-white-15 bg-[var(--color-bg-default)] ps-9 pe-3 text-base text-text-primary placeholder-text-muted focus:border-accent focus:outline-none sm:text-sm"
                />
              </div>
            )}

            <ul className="flex-1 divide-y divide-glass-white-10 overflow-y-auto thin-scrollbar">
              {visibleMembers.length === 0 ? (
                <li className="px-4 py-8 text-center text-sm text-text-muted">لا يوجد أعضاء مطابقون</li>
              ) : (
                visibleMembers.map((m) => {
                  const isMe = m.id === myId;
                  const canOpen = !!onOpenMember && !isMe;
                  const canRemove = isTrainer && m.role === 'student';
                  const content = (
                    <>
                      <ChatAvatar
                        name={m.name}
                        src={m.avatar}
                        size={38}
                        online={m.online}
                        variant={m.role === 'admin' ? 'trainer' : 'user'}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-medium text-text-primary">{m.name}</span>
                          {isMe && <span className="shrink-0 text-[10px] text-text-muted">(أنت)</span>}
                        </span>
                        <span className="block text-[11px] text-text-muted">
                          {m.role === 'admin' ? 'المدرب' : m.online ? 'متصل الآن' : 'طالب'}
                        </span>
                      </span>
                      {canOpen && <MessageCircle size={16} className="shrink-0 text-accent-text" />}
                    </>
                  );
                  if (canRemove) {
                    return (
                      <li key={m.id}>
                        <div className="flex w-full items-center gap-3 px-3 py-2.5">
                          {content}
                          <button
                            type="button"
                            onClick={() => handleRemove(m)}
                            disabled={busyId === m.id}
                            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-error/40 px-2.5 text-xs font-semibold text-error transition-colors hover:bg-error/10 disabled:opacity-50"
                            aria-label={`إزالة ${m.name} من الجروب`}
                          >
                            <UserMinus size={13} /> إزالة
                          </button>
                        </div>
                      </li>
                    );
                  }
                  return (
                    <li key={m.id}>
                      {canOpen ? (
                        <button
                          type="button"
                          onClick={() => {
                            setShowMembers(false);
                            onOpenMember?.(m);
                          }}
                          className="flex w-full items-center gap-3 px-3 py-2.5 text-start transition-colors hover:bg-glass-white-6"
                        >
                          {content}
                        </button>
                      ) : (
                        <div className="flex w-full items-center gap-3 px-3 py-2.5 text-start">{content}</div>
                      )}
                    </li>
                  );
                })
              )}
            </ul>

            {isTrainer && removed.length > 0 && (
              <div className="max-h-44 overflow-y-auto border-t border-glass-white-10 thin-scrollbar">
                <p className="px-3 pb-1 pt-2 text-[11px] font-bold text-text-muted">مُزالون من الجروب ({removed.length})</p>
                <ul className="divide-y divide-glass-white-10">
                  {removed.map((u) => (
                    <li key={u.id} className="flex items-center gap-2 px-3 py-2">
                      <ChatAvatar name={u.name} src={u.avatar} size={30} />
                      <span className="min-w-0 flex-1 truncate text-sm text-text-secondary">{u.name}</span>
                      <button
                        type="button"
                        onClick={() => handleAdd(u)}
                        disabled={busyId === u.id}
                        className="inline-flex h-8 items-center gap-1 rounded-full border border-glass-white-15 px-2.5 text-xs font-semibold text-text-primary hover:bg-glass-white-8 disabled:opacity-50"
                      >
                        <Undo2 size={13} /> إعادة
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
