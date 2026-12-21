'use client';

// ============================================================
// LessonQnA — «أسئلة وأجوبة»: أسئلة الطلاب وردود المدرب
//  • شارة «المدرب» مميزة لردود الإشراف
//  • تثبيت الأسئلة المفيدة (للمدرب) لتظهر في الأعلى
//  • حالة «تمت الإجابة» + فلاتر (الكل / بدون إجابة / أسئلتي)
// ============================================================

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  CheckCircle2,
  Heart,
  HelpCircle,
  MessageCircleQuestion,
  Pin,
  PinOff,
  Reply,
  Send,
  Trash2,
  User,
} from 'lucide-react';
import {
  addLessonComment,
  deleteLessonComment,
  getLessonComments,
  toggleCommentLike,
  togglePinComment,
  type LessonCommentDTO,
} from '@/actions/lesson-comments';

function timeAgo(date: Date | string) {
  const d = new Date(date);
  const mins = Math.floor((Date.now() - d.getTime()) / 60000);
  if (mins < 1) return 'الآن';
  if (mins < 60) return `منذ ${mins} دقيقة`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `منذ ${hours} ساعة`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `منذ ${days} يوم`;
  return d.toLocaleDateString('ar-EG');
}

type Filter = 'all' | 'unanswered' | 'mine';

function Avatar({ c }: { c: LessonCommentDTO }) {
  return (
    <div
      className={`flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full ${
        c.isAdmin ? 'bg-accent-solid text-white ring-2 ring-accent/40' : 'bg-accent/15 text-accent'
      }`}
    >
      {c.userAvatar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={c.userAvatar} alt={c.userName} className="h-full w-full object-cover" />
      ) : (
        <User className="h-4 w-4" />
      )}
    </div>
  );
}

function InstructorBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-accent-solid px-2 py-0.5 text-[10px] font-extrabold text-white">
      <BadgeCheck className="h-3 w-3" aria-hidden="true" /> المدرب
    </span>
  );
}

export function LessonQnA({
  courseId,
  courseSlug,
  lessonId,
  enrolled,
  currentUserId,
  isStaff,
}: {
  courseId: string;
  courseSlug: string;
  lessonId: string;
  enrolled: boolean;
  currentUserId?: string;
  isStaff: boolean;
}) {
  const [comments, setComments] = useState<LessonCommentDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [replyOpen, setReplyOpen] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setComments(await getLessonComments(courseId, lessonId));
    setLoading(false);
  }, [courseId, lessonId]);

  useEffect(() => {
    load();
  }, [load]);

  const canPost = enrolled || isStaff;

  const repliesOf = useCallback(
    (id: string) =>
      comments
        .filter((c) => c.parentId === id)
        // ردود المدرب أولًا ثم الأقدم فالأحدث
        .sort(
          (a, b) =>
            Number(b.isAdmin) - Number(a.isAdmin) || new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        ),
    [comments]
  );

  const questions = useMemo(
    () =>
      comments
        .filter((c) => !c.parentId)
        .sort(
          (a, b) =>
            Number(b.pinned) - Number(a.pinned) || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ),
    [comments]
  );

  const isAnswered = useCallback(
    (qid: string) => comments.some((c) => c.parentId === qid && c.isAdmin),
    [comments]
  );

  const counts = {
    all: questions.length,
    unanswered: questions.filter((q) => !isAnswered(q._id)).length,
    mine: questions.filter((q) => q.userId === currentUserId).length,
  };

  const shown = questions.filter((q) =>
    filter === 'all' ? true : filter === 'unanswered' ? !isAnswered(q._id) : q.userId === currentUserId
  );

  const post = async (value: string, parentId?: string) => {
    if (!value.trim() || submitting) return;
    setSubmitting(true);
    setError('');
    const res = await addLessonComment(courseId, courseSlug, lessonId, value, parentId);
    setSubmitting(false);
    if (res.success && res.comment) {
      setComments((prev) => [...prev, res.comment!]);
      if (parentId) {
        setReplyText('');
        setReplyOpen(null);
      } else {
        setText('');
      }
    } else {
      setError(res.error || 'حدث خطأ');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('حذف هذا العنصر وكل الردود عليه؟')) return;
    const prev = comments;
    setComments((c) => c.filter((x) => x._id !== id && x.parentId !== id));
    const res = await deleteLessonComment(id, courseSlug);
    if (!res.success) setComments(prev);
  };

  const handleLike = async (id: string) => {
    if (!currentUserId) return;
    const prev = comments;
    setComments((cs) =>
      cs.map((c) => {
        if (c._id !== id) return c;
        const liked = c.likes.includes(currentUserId);
        return { ...c, likes: liked ? c.likes.filter((u) => u !== currentUserId) : [...c.likes, currentUserId] };
      })
    );
    const res = await toggleCommentLike(id, courseSlug);
    if (!res.success) setComments(prev);
  };

  const handlePin = async (id: string) => {
    const prev = comments;
    setComments((cs) => cs.map((c) => (c._id === id ? { ...c, pinned: !c.pinned } : c)));
    const res = await togglePinComment(id, courseSlug);
    if (!res.success) {
      setComments(prev);
      setError(res.error || 'تعذّر التثبيت');
    }
  };

  const ActionBar = ({ c, isQuestion }: { c: LessonCommentDTO; isQuestion: boolean }) => {
    const liked = !!currentUserId && c.likes.includes(currentUserId);
    const canDelete = isStaff || c.userId === currentUserId;
    return (
      <div className="mt-2 flex flex-wrap items-center gap-1">
        <button
          type="button"
          onClick={() => handleLike(c._id)}
          disabled={!currentUserId}
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
            liked ? 'bg-[var(--accent-soft)] text-accent-text' : 'text-text-muted hover:bg-glass-white-6 hover:text-accent-text'
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${liked ? 'fill-current' : ''}`} />
          {c.likes.length > 0 ? `مفيد · ${c.likes.length}` : 'مفيد'}
        </button>
        {isQuestion && canPost && (
          <button
            type="button"
            onClick={() => {
              setReplyOpen((cur) => (cur === c._id ? null : c._id));
              setReplyText('');
            }}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-text-muted transition-colors hover:bg-glass-white-6 hover:text-accent-text"
          >
            <Reply className="h-3.5 w-3.5" /> رد
          </button>
        )}
        {isQuestion && isStaff && (
          <button
            type="button"
            onClick={() => handlePin(c._id)}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-text-muted transition-colors hover:bg-glass-white-6 hover:text-accent-text"
          >
            {c.pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
            {c.pinned ? 'إلغاء التثبيت' : 'تثبيت'}
          </button>
        )}
        {canDelete && (
          <button
            type="button"
            onClick={() => handleDelete(c._id)}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-text-muted transition-colors hover:bg-error/10 hover:text-error"
          >
            <Trash2 className="h-3.5 w-3.5" /> حذف
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5 p-4 sm:p-6">
      {/* اطرح سؤالًا */}
      {canPost ? (
        <div className="rounded-[var(--radius-md)] border border-glass-white-10 bg-[var(--color-bg-default)] p-3">
          <label htmlFor="qna-ask" className="mb-2 flex items-center gap-1.5 text-xs font-bold text-text-secondary">
            <HelpCircle className="h-4 w-4 text-accent-text" aria-hidden="true" />
            {isStaff ? 'اكتب إعلانًا أو سؤالًا للطلاب' : 'اطرح سؤالك عن هذا الدرس'}
          </label>
          <textarea
            id="qna-ask"
            value={text}
            rows={3}
            maxLength={2000}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                post(text);
              }
            }}
            placeholder="اكتب سؤالك بوضوح… سيجيبك المدرب أو أحد زملائك"
            className="w-full resize-y rounded-[var(--radius-sm)] border border-glass-white-10 bg-glass-white-4 p-3 text-sm text-text-primary outline-none placeholder:text-text-muted focus:border-accent"
          />
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-[11px] text-text-muted">Ctrl + Enter للإرسال</span>
            <button
              type="button"
              onClick={() => post(text)}
              disabled={submitting || !text.trim()}
              className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] bg-accent-solid px-4 text-sm font-bold text-white transition-colors hover:bg-accent-solid-hover disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
              {submitting && !replyOpen ? 'جارٍ الإرسال…' : 'إرسال السؤال'}
            </button>
          </div>
        </div>
      ) : (
        <p className="rounded-[var(--radius-md)] bg-glass-white-4 p-3 text-center text-xs text-text-muted">
          سجّل في الدورة لتتمكن من طرح الأسئلة
        </p>
      )}
      {error && <p className="text-xs text-error">{error}</p>}

      {/* فلاتر */}
      {!loading && questions.length > 0 && (
        <div role="tablist" aria-label="تصفية الأسئلة" className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: 'كل الأسئلة' },
              { id: 'unanswered', label: 'بدون إجابة' },
              ...(currentUserId ? [{ id: 'mine', label: 'أسئلتي' }] : []),
            ] as { id: Filter; label: string }[]
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                filter === f.id ? 'bg-accent-solid text-white' : 'bg-glass-white-6 text-text-secondary hover:bg-glass-white-10'
              }`}
            >
              {f.label} <span className="tabular-nums opacity-80">({counts[f.id]})</span>
            </button>
          ))}
        </div>
      )}

      {/* القائمة */}
      {loading ? (
        <div className="space-y-3" aria-busy="true">
          {[0, 1].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-[var(--radius-md)] bg-glass-white-6" />
          ))}
        </div>
      ) : shown.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-[var(--radius-md)] border border-dashed border-glass-white-15 px-4 py-10 text-center">
          <MessageCircleQuestion className="h-7 w-7 text-text-muted" aria-hidden="true" />
          <p className="text-sm font-semibold text-text-secondary">
            {questions.length === 0 ? 'لا توجد أسئلة على هذا الدرس بعد' : 'لا توجد أسئلة في هذا التصنيف'}
          </p>
          {questions.length === 0 && <p className="text-xs text-text-muted">كن أول من يسأل، فقد يفيد سؤالك زملاءك.</p>}
        </div>
      ) : (
        <ul className="space-y-3">
          {shown.map((q) => {
            const replies = repliesOf(q._id);
            const answered = isAnswered(q._id);
            const open = expanded[q._id];
            const visibleReplies = open || replies.length <= 2 ? replies : replies.slice(0, 2);
            return (
              <li
                key={q._id}
                className={`rounded-[var(--radius-md)] border p-3 sm:p-4 ${
                  q.pinned
                    ? 'border-[var(--accent-line)] bg-[var(--accent-soft)]'
                    : 'border-glass-white-10 bg-[var(--color-bg-default)]'
                }`}
              >
                <div className="flex gap-3">
                  <Avatar c={q} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-sm font-bold text-text-primary">{q.userName}</span>
                      {q.isAdmin && <InstructorBadge />}
                      <span className="text-xs text-text-muted">{timeAgo(q.createdAt)}</span>
                      {q.pinned && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-accent-solid/15 px-2 py-0.5 text-[10px] font-extrabold text-accent-text">
                          <Pin className="h-3 w-3" aria-hidden="true" /> مثبّت
                        </span>
                      )}
                      {answered ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> أجاب المدرب
                        </span>
                      ) : (
                        !q.isAdmin && (
                          <span className="rounded-full bg-glass-white-8 px-2 py-0.5 text-[10px] font-bold text-text-muted">
                            بانتظار الرد
                          </span>
                        )
                      )}
                    </div>
                    <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-7 text-text-primary">{q.text}</p>
                    <ActionBar c={q} isQuestion />
                  </div>
                </div>

                {/* الردود */}
                {replies.length > 0 && (
                  <ul className="mr-4 mt-3 space-y-3 border-r-2 border-glass-white-10 pr-3 sm:mr-6 sm:pr-4">
                    {visibleReplies.map((r) => (
                      <li
                        key={r._id}
                        className={`flex gap-3 rounded-[var(--radius-sm)] p-2.5 ${
                          r.isAdmin ? 'border border-[var(--accent-line)] bg-[var(--accent-soft)]' : ''
                        }`}
                      >
                        <Avatar c={r} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="text-sm font-bold text-text-primary">{r.userName}</span>
                            {r.isAdmin && <InstructorBadge />}
                            <span className="text-xs text-text-muted">{timeAgo(r.createdAt)}</span>
                          </div>
                          <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-7 text-text-primary">{r.text}</p>
                          <ActionBar c={r} isQuestion={false} />
                        </div>
                      </li>
                    ))}
                    {replies.length > 2 && (
                      <li>
                        <button
                          type="button"
                          onClick={() => setExpanded((e) => ({ ...e, [q._id]: !open }))}
                          className="text-xs font-bold text-accent-text hover:underline"
                        >
                          {open ? 'إخفاء الردود' : `عرض باقي الردود (${replies.length - 2})`}
                        </button>
                      </li>
                    )}
                  </ul>
                )}

                {/* مربع الرد */}
                {replyOpen === q._id && (
                  <div className="mr-4 mt-3 flex gap-2 sm:mr-6">
                    <input
                      autoFocus
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          post(replyText, q._id);
                        }
                      }}
                      placeholder={isStaff ? 'اكتب إجابة المدرب…' : 'اكتب ردك…'}
                      className="min-w-0 flex-1 rounded-[var(--radius-md)] border border-glass-white-10 bg-glass-white-4 px-3 py-2 text-sm text-text-primary outline-none placeholder:text-text-muted focus:border-accent"
                    />
                    <button
                      type="button"
                      onClick={() => post(replyText, q._id)}
                      disabled={submitting || !replyText.trim()}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-[var(--radius-md)] bg-accent-solid px-4 text-sm font-bold text-white disabled:opacity-40"
                    >
                      <Send className="h-4 w-4" /> إرسال
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
