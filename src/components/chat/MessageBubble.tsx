'use client';

// ============================================================
// MessageBubble — فقاعة رسالة واحدة (نص/صورة/صوت + رد + ريأكشن + أدوات)
// ============================================================

import React from 'react';
import { FileText, Flag, Forward, EyeOff, Reply, Copy, Pencil, Trash2, Pin, PinOff, Check, CheckCheck, Clock, AlertCircle, RotateCcw, Image as ImageIcon, Mic } from 'lucide-react';
import { cn } from '@/lib/utils';
import { REACTION_EMOJIS, type BaseMessageDTO } from '@/types/chat';
import { AudioBubble } from './AudioBubble';
import { ChatAvatar } from './ChatAvatar';

export interface MessageVM extends BaseMessageDTO {
  /** رسالة قيد الإرسال (Optimistic) */
  pending?: boolean;
  /** فشل إرسال الرسالة */
  failed?: boolean;
}

export interface MessageBubbleProps {
  m: MessageVM;
  mine: boolean;
  /** إظهار اسم المرسل فوق الفقاعة (أول رسالة في مجموعة داخل جروب) */
  showSender: boolean;
  /** إظهار الصورة الرمزية بجانب الفقاعة (آخر رسالة في مجموعة) */
  showAvatar: boolean;
  /** هل المحادثة تعرض صور المرسلين (جروب/طالب↔طالب) */
  withAvatars: boolean;
  /** إظهار علامتي ✓ للقراءة (محادثات خاصة) */
  withReceipts: boolean;
  active: boolean;
  highlighted: boolean;
  canReact: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canPin: boolean;
  canForward: boolean;
  canReport: boolean;
  /** معرّف المستخدم الحالي — لتمييز الإشارة إليه بـ @ */
  myId: string;
  /** حذف نهائي من قاعدة البيانات (للرسالة المحذوفة فقط) */
  canPurge: boolean;
  deleting: boolean;
  onToggleActive: () => void;
  onReply: () => void;
  onReact: (emoji: string) => void;
  onCopy: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onTogglePin: () => void;
  onForward: () => void;
  onReport: () => void;
  onHide: () => void;
  onPurge: () => void;
  onRetry: () => void;
  onDiscard: () => void;
  onJumpTo: (id: string) => void;
  /** فتح معرض الصور عند صورة معيّنة */
  onOpenImage: (urls: string[], index: number) => void;
  /** صور أُرسلت معًا (ألبوم) — m هي الرسالة الأولى وتُعرض كلها في فقاعة واحدة */
  album?: MessageVM[];
}

const URL_RE = /(https?:\/\/[^\s<>"']+)/g;

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** يبرز @الاسم داخل نص عادي (غير رابط) */
function renderMentions(part: string, mentions: { id: string; name: string }[] | undefined, myId: string, mine: boolean) {
  if (!mentions || mentions.length === 0) return part;
  const names = Array.from(new Set(mentions.map((m) => m.name))).sort((a, b) => b.length - a.length);
  const re = new RegExp(`(@(?:${names.map(escapeRegExp).join('|')}))`, 'g');
  return part.split(re).map((seg, i) => {
    if (i % 2 === 0) return <React.Fragment key={i}>{seg}</React.Fragment>;
    const m = mentions.find((x) => `@${x.name}` === seg);
    const me = !!m && m.id === myId;
    return (
      <span
        key={i}
        className={cn(
          'rounded px-0.5 font-bold',
          me
            ? 'bg-yellow-400/30 text-yellow-300'
            : mine
              ? 'bg-black/15 text-white'
              : 'bg-accent/15 text-accent-text'
        )}
      >
        {seg}
      </span>
    );
  });
}

/** يحوّل الروابط داخل النص إلى روابط قابلة للضغط ويبرز الإشارات */
function Linkified({
  text,
  mentions,
  myId,
  mine,
}: {
  text: string;
  mentions?: { id: string; name: string }[];
  myId: string;
  mine: boolean;
}) {
  const parts = text.split(URL_RE);
  return (
    <>
      {parts.map((part, i) => {
        if (i % 2 === 1) {
          const trimmed = part.replace(/[.,!?؟،)\]]+$/, '');
          const tail = part.slice(trimmed.length);
          return (
            <React.Fragment key={i}>
              <a
                href={trimmed}
                target="_blank"
                rel="noopener noreferrer nofollow"
                dir="ltr"
                onClick={(e) => e.stopPropagation()}
                className="underline underline-offset-2 break-all"
              >
                {trimmed}
              </a>
              {tail}
            </React.Fragment>
          );
        }
        return <React.Fragment key={i}>{renderMentions(part, mentions, myId, mine)}</React.Fragment>;
      })}
    </>
  );
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
}

/** شبكة ألبوم الصور: 2 = عمودان، 3 = واحدة كبيرة + اثنتان، 4+ = شبكة 2×2 مع عدّاد "+N" */
function AlbumGrid({ album, onOpen }: { album: MessageVM[]; onOpen: (urls: string[], index: number) => void }) {
  const urls = album.map((a) => a.attachmentUrl as string);
  const shown = urls.slice(0, 4);
  const extra = urls.length - shown.length;
  const three = shown.length === 3;

  return (
    <div className="mb-1 grid w-[min(260px,72vw)] grid-cols-2 gap-0.5 overflow-hidden rounded-md">
      {shown.map((u, i) => (
        <button
          key={album[i].id}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpen(urls, i);
          }}
          className={cn('relative block overflow-hidden bg-black/10', three && i === 0 ? 'col-span-2 aspect-[2/1]' : 'aspect-square')}
          aria-label={`عرض الصورة ${i + 1} من ${urls.length}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={u} alt={`صورة ${i + 1}`} loading="lazy" className="h-full w-full object-cover" />
          {i === 3 && extra > 0 && (
            <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-2xl font-bold text-white">+{extra}</span>
          )}
          {album[i].pending && <span className="absolute inset-0 bg-black/25" />}
        </button>
      ))}
    </div>
  );
}

export function MessageBubble(props: MessageBubbleProps) {
  const {
    m, mine, showSender, showAvatar, withAvatars, withReceipts, active, highlighted,
    canReact, canEdit, canDelete, canPin, canForward, canReport, myId, canPurge, deleting,
    onToggleActive, onReply, onReact, onCopy, onEdit, onDelete, onTogglePin, onForward, onReport, onHide, onPurge, onRetry, onDiscard, onJumpTo, onOpenImage, album,
  } = props;

  const isTrainer = m.senderRole === 'admin';
  // وقت الألبوم وحالته من آخر صورة فيه
  const tail = album && album.length > 1 ? album[album.length - 1] : m;
  const anyPending = album ? album.some((a) => a.pending) : !!m.pending;
  const anyFailed = album ? album.some((a) => a.failed) : !!m.failed;
  const interactive = !m.pending && !m.failed;
  const reactions = (m.reactions || []).filter((r) => r.count > 0);

  const toolBtn =
    'inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs text-text-secondary transition-colors hover:bg-glass-white-8 hover:text-text-primary disabled:opacity-40';

  return (
    <div
      id={`msg-${m.id}`}
      className={cn('flex items-end gap-2 scroll-mt-16', mine ? 'justify-start' : 'justify-end')}
    >
      <div className={cn('flex min-w-0 max-w-[86%] flex-col sm:max-w-[75%]', mine ? 'items-start' : 'items-end')}>
        {showSender && !mine && (
          <span className="mb-0.5 flex items-center gap-1 px-1 text-[11px] font-semibold text-accent-text">
            {m.senderName}
            {isTrainer && (
              <span className="rounded-full bg-accent/15 px-1.5 py-px text-[9px] font-bold text-accent-text">المدرب</span>
            )}
          </span>
        )}

        <div
          role={interactive ? 'button' : undefined}
          tabIndex={interactive ? 0 : undefined}
          onClick={
            interactive
              ? (e) => {
                  e.stopPropagation();
                  onToggleActive();
                }
              : undefined
          }
          onKeyDown={(e) => {
            if (interactive && (e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) {
              e.preventDefault();
              onToggleActive();
            }
          }}
          className={cn(
            'relative max-w-full rounded-[var(--radius-md)] px-3 py-2 text-sm leading-relaxed transition-shadow',
            interactive && 'cursor-pointer',
            m.deleted
              ? 'border border-dashed border-glass-white-15 bg-transparent italic text-text-muted'
              : mine
                ? 'bg-accent-500 text-white rounded-ss-sm'
                : 'border border-glass-white-10 bg-[var(--color-surface-glass)] text-text-primary rounded-se-sm',
            m.pending && 'opacity-70',
            m.failed && 'ring-1 ring-error/60',
            !m.deleted && !!m.mentions?.some((x) => x.id === myId) && 'ring-1 ring-yellow-400/60',
            highlighted && 'ring-2 ring-accent shadow-[0_0_0_4px_rgba(255,255,255,0.0)] animate-pulse',
            active && !highlighted && 'ring-2 ring-accent/40'
          )}
        >
          {m.deleted ? (
            <span>تم حذف هذه الرسالة</span>
          ) : (
            <>
              {m.forwarded && (
                <span className={cn('mb-1 flex items-center gap-1 text-[10px] italic', mine ? 'text-white/80' : 'text-text-muted')}>
                  <Forward size={10} /> معاد توجيهها{m.forwardedFrom ? ` من ${m.forwardedFrom}` : ''}
                </span>
              )}

              {m.pinned && (
                <span className={cn('mb-1 flex items-center gap-1 text-[10px] font-semibold', mine ? 'text-white/85' : 'text-accent-text')}>
                  <Pin size={10} /> مثبّتة
                </span>
              )}

              {m.replyTo && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onJumpTo(m.replyTo!.id);
                  }}
                  className={cn(
                    'mb-1.5 block w-full min-w-[140px] rounded-md border-s-[3px] px-2 py-1 text-start',
                    mine ? 'border-white/70 bg-black/15' : 'border-accent bg-accent/10'
                  )}
                >
                  <span className={cn('block truncate text-[11px] font-bold', mine ? 'text-white' : 'text-accent-text')}>
                    {m.replyTo.senderName}
                  </span>
                  <span className={cn('flex items-center gap-1 truncate text-xs', mine ? 'text-white/85' : 'text-text-secondary')}>
                    {m.replyTo.attachmentType === 'image' && <ImageIcon size={11} className="shrink-0" />}
                    {m.replyTo.attachmentType === 'audio' && <Mic size={11} className="shrink-0" />}
                    {m.replyTo.attachmentType === 'file' && <FileText size={11} className="shrink-0" />}
                    <span className="truncate">
                      {m.replyTo.text || (m.replyTo.attachmentType === 'image' ? 'صورة' : m.replyTo.attachmentType === 'audio' ? 'رسالة صوتية' : m.replyTo.attachmentType === 'file' ? 'ملف PDF' : 'رسالة')}
                    </span>
                  </span>
                </button>
              )}

              {album && album.length > 1 ? (
                <AlbumGrid album={album} onOpen={onOpenImage} />
              ) : (
                m.attachmentType === 'image' &&
                m.attachmentUrl && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenImage([m.attachmentUrl!], 0);
                    }}
                    className="mb-1 block overflow-hidden rounded-md"
                    aria-label="عرض الصورة"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={m.attachmentUrl}
                      alt="صورة مرفقة"
                      loading="lazy"
                      className="max-h-[240px] w-auto max-w-full rounded-md object-cover"
                    />
                  </button>
                )
              )}

              {m.attachmentType === 'audio' && m.attachmentUrl && <AudioBubble url={m.attachmentUrl} mine={mine} />}

              {m.attachmentType === 'file' && m.attachmentUrl && (
                <a
                  href={m.attachmentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className={cn('mb-1 flex min-w-[170px] items-center gap-2.5 rounded-md px-2.5 py-2', mine ? 'bg-black/15' : 'bg-accent/10')}
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-red-500 text-white">
                    <FileText size={18} />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold" dir="auto">
                      {m.attachmentName || 'ملف PDF'}
                    </span>
                    <span className="block text-[10px] opacity-75">PDF · اضغط للفتح</span>
                  </span>
                </a>
              )}

              {m.text && (
                <p dir="auto" className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                  <Linkified text={m.text} mentions={m.mentions} myId={myId} mine={mine} />
                </p>
              )}
            </>
          )}

          {/* الوقت + حالة الإرسال */}
          <span
            className={cn(
              'mt-1 flex items-center justify-end gap-1 text-[10px] leading-none',
              m.deleted ? 'text-text-muted' : mine ? 'text-white/75' : 'text-text-muted'
            )}
          >
            {m.edited && !m.deleted && <span>معدّلة</span>}
            <span>{formatTime(tail.createdAt)}</span>
            {mine && !m.deleted && (
              anyFailed ? (
                <AlertCircle size={12} />
              ) : anyPending ? (
                <Clock size={11} />
              ) : withReceipts ? (
                tail.readByOther ? <CheckCheck size={13} className="text-sky-200" /> : <Check size={13} />
              ) : null
            )}
          </span>
        </div>

        {/* ريأكشنات */}
        {reactions.length > 0 && (
          <div className={cn('mt-1 flex flex-wrap gap-1', mine ? 'justify-start' : 'justify-end')}>
            {reactions.map((r) => (
              <button
                key={r.emoji}
                type="button"
                disabled={!canReact}
                onClick={() => onReact(r.emoji)}
                className={cn(
                  'inline-flex h-6 items-center gap-1 rounded-full border px-2 text-xs transition-colors',
                  r.mine
                    ? 'border-accent/60 bg-accent/15 text-text-primary'
                    : 'border-glass-white-10 bg-[var(--color-surface-glass)] text-text-secondary hover:border-accent/40'
                )}
                aria-label={`${r.emoji} ${r.count}`}
              >
                <span>{r.emoji}</span>
                <span className="font-semibold">{r.count}</span>
              </button>
            ))}
          </div>
        )}

        {/* حالة فشل الإرسال */}
        {m.failed && (
          <div className="mt-1 flex items-center gap-2 text-xs text-error">
            <span>لم تُرسل الرسالة</span>
            <button type="button" onClick={onRetry} className="inline-flex items-center gap-1 font-semibold underline">
              <RotateCcw size={11} /> إعادة المحاولة
            </button>
            <button type="button" onClick={onDiscard} className="text-text-muted underline">
              حذف
            </button>
          </div>
        )}

        {/* شريط الأدوات عند الضغط على الرسالة */}
        {active && interactive && (
          <div
            className="mt-1.5 flex max-w-full flex-col gap-1 rounded-[var(--radius-md)] border border-glass-white-10 bg-[var(--color-surface-glass)] p-1 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            {m.deleted ? (
              <div className="flex flex-wrap items-center gap-0.5">
                <button type="button" onClick={onHide} className={toolBtn}>
                  <EyeOff size={13} /> إخفاء نهائيًا
                </button>
                {canPurge && (
                  <button type="button" onClick={onPurge} disabled={deleting} className={cn(toolBtn, 'hover:!text-error')}>
                    <Trash2 size={13} /> حذف نهائي للجميع
                  </button>
                )}
              </div>
            ) : (
              <>
                {canReact && (
                  <div className="flex items-center justify-between gap-0.5 border-b border-glass-white-10 pb-1">
                    {REACTION_EMOJIS.map((e) => (
                      <button
                        key={e}
                        type="button"
                        onClick={() => onReact(e)}
                        className="flex h-9 w-9 items-center justify-center rounded-full text-xl transition-transform hover:scale-125 hover:bg-glass-white-8"
                        aria-label={`ريأكشن ${e}`}
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-0.5">
                  <button type="button" onClick={onReply} className={toolBtn}>
                    <Reply size={14} /> رد
                  </button>
                  {canReport && (
                    <button type="button" onClick={onReport} className={cn(toolBtn, 'hover:!text-error')}>
                      <Flag size={13} /> إبلاغ
                    </button>
                  )}
                  {canForward && (
                    <button type="button" onClick={onForward} className={toolBtn}>
                      <Forward size={14} /> إعادة توجيه
                    </button>
                  )}
                  {m.text && (
                    <button type="button" onClick={onCopy} className={toolBtn}>
                      <Copy size={13} /> نسخ
                    </button>
                  )}
                  {canEdit && (
                    <button type="button" onClick={onEdit} className={toolBtn}>
                      <Pencil size={13} /> تعديل
                    </button>
                  )}
                  {canPin && (
                    <button type="button" onClick={onTogglePin} className={toolBtn}>
                      {m.pinned ? <PinOff size={13} /> : <Pin size={13} />} {m.pinned ? 'إلغاء التثبيت' : 'تثبيت'}
                    </button>
                  )}
                  {canDelete && (
                    <button type="button" onClick={onDelete} disabled={deleting} className={cn(toolBtn, 'hover:!text-error')}>
                      <Trash2 size={13} /> حذف
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* الصورة الرمزية — تظهر لآخر رسالة في المجموعة */}
      {!mine && withAvatars && (
        <div className="w-8 shrink-0">
          {showAvatar && (
            <ChatAvatar
              name={m.senderName}
              src={m.senderAvatar}
              size={32}
              variant={isTrainer ? 'trainer' : 'user'}
            />
          )}
        </div>
      )}
    </div>
  );
}
