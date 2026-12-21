'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  getLessonComments,
  addLessonComment,
  deleteLessonComment,
  toggleCommentLike,
  type LessonCommentDTO,
} from '@/actions/lesson-comments';
import { MessageSquare, Send, Trash2, ShieldCheck, Reply, User, Heart } from 'lucide-react';

function timeAgo(date: Date | string) {
  const d = new Date(date);
  const diffMs = Date.now() - d.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'الآن';
  if (mins < 60) return `منذ ${mins} دقيقة`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `منذ ${hours} ساعة`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `منذ ${days} يوم`;
  return d.toLocaleDateString('ar-EG');
}

function CommentRow({
  comment,
  currentUserId,
  isAdmin,
  onDelete,
  onReply,
  onLike,
}: {
  comment: LessonCommentDTO;
  currentUserId?: string;
  isAdmin: boolean;
  onDelete: (id: string) => void;
  onReply: (comment: LessonCommentDTO) => void;
  onLike: (id: string) => void;
}) {
  const canDelete = isAdmin || comment.userId === currentUserId;
  const liked = !!currentUserId && comment.likes.includes(currentUserId);
  return (
    <div className={`flex gap-3 ${comment.parentId ? 'ms-8' : ''}`}>
      <div className="w-8 h-8 rounded-full bg-accent/15 flex items-center justify-center shrink-0 overflow-hidden">
        {comment.userAvatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={comment.userAvatar} alt={comment.userName} className="w-full h-full object-cover" />
        ) : (
          <User className="w-4 h-4 text-accent" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-text-primary font-semibold text-sm">{comment.userName}</span>
          {comment.isAdmin && (
            <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-accent/15 text-accent">
              <ShieldCheck className="w-3 h-3" /> المدير
            </span>
          )}
          <span className="text-text-muted text-xs">{timeAgo(comment.createdAt)}</span>
        </div>
        <p className="text-text-secondary text-sm mt-1 whitespace-pre-wrap break-words">{comment.text}</p>
        <div className="flex items-center gap-3 mt-1">
          <button
            onClick={() => onLike(comment._id)}
            disabled={!currentUserId}
            className={`text-xs inline-flex items-center gap-1 transition-colors ${
              liked ? 'text-accent' : 'text-text-muted hover:text-accent'
            }`}
          >
            <Heart className={`w-3 h-3 ${liked ? 'fill-current' : ''}`} />
            {comment.likes.length > 0 ? comment.likes.length : 'إعجاب'}
          </button>
          {!comment.parentId && (
            <button
              onClick={() => onReply(comment)}
              className="text-text-muted hover:text-accent text-xs inline-flex items-center gap-1"
            >
              <Reply className="w-3 h-3" /> رد
            </button>
          )}
          {canDelete && (
            <button
              onClick={() => onDelete(comment._id)}
              className="text-text-muted hover:text-error text-xs inline-flex items-center gap-1"
            >
              <Trash2 className="w-3 h-3" /> حذف
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function LessonComments({
  courseId,
  courseSlug,
  lessonId,
  enrolled,
  currentUserId,
  isAdmin,
}: {
  courseId: string;
  courseSlug: string;
  lessonId: string;
  enrolled: boolean;
  currentUserId?: string;
  isAdmin: boolean;
}) {
  const [comments, setComments] = useState<LessonCommentDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<LessonCommentDTO | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const list = await getLessonComments(courseId, lessonId);
    setComments(list);
    setLoading(false);
  }, [courseId, lessonId]);

  useEffect(() => {
    load();
  }, [load]);

  const canComment = enrolled || isAdmin;

  const handleSubmit = async () => {
    if (!text.trim() || submitting) return;
    setSubmitting(true);
    setError('');
    const result = await addLessonComment(
      courseId,
      courseSlug,
      lessonId,
      text,
      replyTo?._id
    );
    setSubmitting(false);
    if (result.success && result.comment) {
      setComments((prev) => [...prev, result.comment!]);
      setText('');
      setReplyTo(null);
    } else {
      setError(result.error || 'حدث خطأ');
    }
  };

  const handleDelete = async (id: string) => {
    const prev = comments;
    setComments((c) => c.filter((x) => x._id !== id && x.parentId !== id));
    const result = await deleteLessonComment(id, courseSlug);
    if (!result.success) setComments(prev);
  };

  const handleLike = async (id: string) => {
    if (!currentUserId) return;
    const prev = comments;
    setComments((cs) =>
      cs.map((c) => {
        if (c._id !== id) return c;
        const liked = c.likes.includes(currentUserId);
        return {
          ...c,
          likes: liked ? c.likes.filter((u) => u !== currentUserId) : [...c.likes, currentUserId],
        };
      })
    );
    const result = await toggleCommentLike(id, courseSlug);
    if (!result.success) setComments(prev);
  };

  const topLevel = comments.filter((c) => !c.parentId);
  const repliesOf = (id: string) => comments.filter((c) => c.parentId === id);

  return (
    <div className="mt-4 bg-[var(--color-bg-secondary)] border border-glass-white-10 rounded-[var(--radius-lg)] p-4 md:p-6">
      <h3 className="text-text-primary font-bold text-sm md:text-base mb-4 flex items-center gap-2">
        <MessageSquare className="w-4 h-4 text-accent" />
        التعليقات على الدرس {comments.length > 0 && `(${comments.length})`}
      </h3>

      {loading ? (
        <p className="text-text-muted text-sm">جارِ التحميل...</p>
      ) : topLevel.length === 0 ? (
        <p className="text-text-muted text-sm mb-4">لا توجد تعليقات بعد، كن أول من يعلّق.</p>
      ) : (
        <div className="space-y-4 mb-4">
          {topLevel.map((c) => (
            <div key={c._id} className="space-y-3">
              <CommentRow
                comment={c}
                currentUserId={currentUserId}
                isAdmin={isAdmin}
                onDelete={handleDelete}
                onReply={setReplyTo}
                onLike={handleLike}
              />
              {repliesOf(c._id).map((r) => (
                <CommentRow
                  key={r._id}
                  comment={r}
                  currentUserId={currentUserId}
                  isAdmin={isAdmin}
                  onDelete={handleDelete}
                  onReply={setReplyTo}
                  onLike={handleLike}
                />
              ))}
            </div>
          ))}
        </div>
      )}

      {canComment ? (
        <div className="border-t border-glass-white-10 pt-4">
          {replyTo && (
            <div className="flex items-center justify-between text-xs text-text-muted mb-2 bg-glass-white-6 rounded-md px-3 py-1.5">
              <span>الرد على {replyTo.userName}</span>
              <button onClick={() => setReplyTo(null)} className="hover:text-text-primary">
                إلغاء
              </button>
            </div>
          )}
          {error && <p className="text-error text-xs mb-2">{error}</p>}
          <div className="flex gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              placeholder="اكتب تعليقك..."
              className="flex-1 bg-glass-white-6 border border-glass-white-10 rounded-[var(--radius-md)] px-3 py-2 text-sm text-text-primary placeholder:text-text-muted outline-none focus:border-accent"
            />
            <button
              onClick={handleSubmit}
              disabled={submitting || !text.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--radius-md)] bg-accent text-white text-sm hover:bg-accent-600 transition-colors disabled:opacity-40"
            >
              <Send className="w-4 h-4" />
              إرسال
            </button>
          </div>
        </div>
      ) : (
        <p className="text-text-muted text-xs border-t border-glass-white-10 pt-4">
          يجب التسجيل في الدورة للتعليق على هذا الدرس
        </p>
      )}
    </div>
  );
}
