'use client';

// ============================================================
// ChatPanel — واجهة دردشة متكاملة (نص + صور + تسجيلات صوتية)
// تدعم ثلاثة أوضاع:
//   - "dm":    محادثة خاصة بين الطالب والمدرب (studentId يُمرَّر من لوحة المدير)
//   - "group": جروب دورة يشارك فيه المدرب وكل الطلاب المشتركين (courseId)
//   - "peer":  محادثة خاصة بين طالبين (peerId)
// الميزات: رد على رسالة، ريأكشن، تعديل، نسخ، حذف، تثبيت (المدرب في الجروب)،
// إرسال فوري (Optimistic) مع إعادة محاولة، علامتا ✓✓ للقراءة، فواصل الأيام،
// إيموجي، لصق صور، تكبير الصور، مشغّل صوت، مسودة محفوظة، وزر النزول للأحدث.
// ============================================================

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import {
  Send,
  MessageCircle,
  Image as ImageIcon,
  Mic,
  X,
  ArrowRight,
  ChevronDown,
  Smile,
  Pin,
  PinOff,
  Paperclip,
  FileText,
  Pencil,
  Reply,
  Loader2,
} from 'lucide-react';
import {
  getChatMessages,
  sendChatMessage,
  deleteChatMessage,
} from '@/actions/chat';
import { getGroupMessages, sendGroupMessage, deleteGroupMessage } from '@/actions/group-chat';
import {
  getPeerMessages,
  getImageQuota,
  sendPeerMessage,
  deletePeerMessage,
  toggleMessageReaction,
  editChatMessage,
  setGroupMessagePinned,
  forwardMessage,
  hideDeletedMessage,
  purgeDeletedMessage,
  reportChatMessage,
} from '@/actions/chat-hub';
import { isCurrentUserChatTrainer } from '@/actions/managers';
import { useToast } from '@/components/ui';
import { cn } from '@/lib/utils';
import type { ChatKind, ChatReactionDTO } from '@/types/chat';
import { ChatAvatar } from '@/components/chat/ChatAvatar';
import { EmojiPicker } from '@/components/chat/EmojiPicker';
import { Lightbox } from '@/components/chat/Lightbox';
import { ForwardDialog } from '@/components/chat/ForwardDialog';
import { ReportDialog } from '@/components/chat/ReportDialog';
import { MessageBubble, type MessageVM } from '@/components/chat/MessageBubble';

export interface ChatPanelProps {
  /** نوع المحادثة: خاصة بين طالب ومدرب، جروب دورة، أو طالب↔طالب */
  mode?: 'dm' | 'group' | 'peer';
  /** يُمرَّر من لوحة المدير فقط لتحديد الطالب المطلوب محادثته (وضع dm) */
  studentId?: string;
  /** معرّف الدورة (وضع group) */
  courseId?: string;
  /** معرّف الطالب الآخر (وضع peer) */
  peerId?: string;
  /** className للحاوية الخارجية */
  className?: string;
  emptyLabel?: string;
  /** اسم الطرف الآخر في المحادثة (اسم المدرب عند الطالب، أو اسم الطالب عند المدير، أو اسم الجروب) */
  partnerName?: string;
  partnerAvatar?: string;
  /** سطر صغير تحت الاسم (متصل الآن / عدد الأعضاء ...) */
  partnerSubtitle?: React.ReactNode;
  partnerOnline?: boolean;
  partnerVariant?: 'user' | 'group' | 'trainer';
  /** أزرار إضافية في رأس المحادثة (قائمة الأعضاء، حظر، ...) */
  headerActions?: React.ReactNode;
  /** زر الرجوع للقائمة (يظهر على الجوال) */
  onBack?: () => void;
  /** يملأ ارتفاع الحاوية الأب بدل الارتفاع الثابت (لصفحة الدردشات) */
  fill?: boolean;
  /** لو موجود: يُمنع الإرسال ويظهر هذا السبب بدل خانة الكتابة (مثلاً: الطالب محظور) */
  composerDisabledReason?: React.ReactNode;
  /** أعضاء الجروب القابلون للإشارة بـ @ (وضع group فقط) */
  mentionables?: { id: string; name: string; avatar?: string }[];
}

const POLL_VISIBLE_MS = 4000;
const POLL_HIDDEN_MS = 30000;
const MAX_RECORD_SECONDS = 300;
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
const CLUSTER_GAP_MS = 5 * 60 * 1000;
/** أقصى عدد صور في الإرسالة الواحدة (للمدير/المدرب غير المحدودين) */
const MAX_IMAGES_PER_BATCH = 10;
const MAX_PDFS_PER_BATCH = 5;

type Attachment = { url: string; type: 'image' | 'audio' | 'file'; name?: string; albumId?: string };
interface SubmitPayload {
  text: string;
  attachment?: Attachment;
  replyTo?: MessageVM | null;
  mentionIds?: string[];
}

const byCreatedAt = (a: MessageVM, b: MessageVM) =>
  new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();

const isSameDay = (a: string, b: string) => new Date(a).toDateString() === new Date(b).toDateString();

function formatDay(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const yesterday = new Date();
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === now.toDateString()) return 'اليوم';
  if (d.toDateString() === yesterday.toDateString()) return 'أمس';
  return d.toLocaleDateString('ar-EG', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...(d.getFullYear() !== now.getFullYear() ? { year: 'numeric' as const } : {}),
  });
}

/** نفس منطق التبديل على السيرفر، لتحديث الريأكشنات فورًا قبل ردّ الخادم */
function toggleReactionLocal(list: ChatReactionDTO[], emoji: string): ChatReactionDTO[] {
  const mineCurrent = list.find((r) => r.mine)?.emoji;
  const next = list
    .map((r) => (r.mine ? { ...r, count: r.count - 1, mine: false } : r))
    .filter((r) => r.count > 0);
  if (mineCurrent === emoji) return next;
  const target = next.find((r) => r.emoji === emoji);
  if (target) return next.map((r) => (r.emoji === emoji ? { ...r, count: r.count + 1, mine: true } : r));
  return [...next, { emoji, count: 1, mine: true }];
}

function pickRecorderMime(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
  return candidates.find((c) => MediaRecorder.isTypeSupported(c)) || '';
}

export function ChatPanel({
  mode = 'dm',
  studentId,
  courseId,
  peerId,
  className,
  emptyLabel,
  partnerName,
  partnerAvatar,
  partnerSubtitle,
  partnerOnline,
  partnerVariant,
  headerActions,
  onBack,
  fill = false,
  composerDisabledReason,
  mentionables,
}: ChatPanelProps) {
  const { toast } = useToast();
  const { data: session } = useSession();
  const myId = session?.user?.id || '';

  const kind: ChatKind = mode;
  const convKey = mode === 'group' ? `group:${courseId}` : mode === 'peer' ? `peer:${peerId}` : `dm:${studentId || 'me'}`;

  const [isTrainer, setIsTrainer] = useState(false);
  const [messages, setMessages] = useState<MessageVM[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [pendingImages, setPendingImages] = useState<{ id: string; file: File; previewUrl: string }[]>([]);
  const [quota, setQuota] = useState<{ unlimited: boolean; limit: number; remaining: number } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<MessageVM | null>(null);
  const [editing, setEditing] = useState<{ id: string; hasAttachment: boolean } | null>(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const [lightbox, setLightbox] = useState<{ urls: string[]; index: number } | null>(null);
  const [forwardGroup, setForwardGroup] = useState<MessageVM[] | null>(null);
  const [forwarding, setForwarding] = useState<MessageVM | null>(null);
  const [reporting, setReporting] = useState<MessageVM | null>(null);
  const [pendingFiles, setPendingFiles] = useState<{ id: string; file: File }[]>([]);
  const [mentionQuery, setMentionQuery] = useState<{ start: number; query: string } | null>(null);
  const [mentionIdx, setMentionIdx] = useState(0);
  const [showJump, setShowJump] = useState(false);
  const [seenCount, setSeenCount] = useState(0);

  const listRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const isNearBottomRef = useRef(true);
  const firstScrollRef = useRef(true);
  const messagesLenRef = useRef(0);
  const failedPayloads = useRef<Map<string, SubmitPayload>>(new Map());
  const draftBeforeEditRef = useRef('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordStreamRef = useRef<MediaStream | null>(null);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordSecondsRef = useRef(0);
  const recordCancelledRef = useRef(false);
  const recordMimeRef = useRef('');

  const withAvatars = mode === 'group' || mode === 'peer';
  const withReceipts = mode !== 'group';
  const draftKey = `chat-draft:${convKey}`;

  // ---------- صلاحيات ----------
  useEffect(() => {
    if (!session?.user?.id) {
      setIsTrainer(false);
      return;
    }
    isCurrentUserChatTrainer().then(setIsTrainer);
  }, [session?.user?.id]);

  const refreshQuota = useCallback(() => {
    if (!session?.user?.id) return;
    getImageQuota().then(setQuota);
  }, [session?.user?.id]);

  useEffect(() => {
    refreshQuota();
  }, [refreshQuota]);

  // ---------- جلب الرسائل ----------
  const fetchMessages = useCallback(async () => {
    const data =
      mode === 'group' && courseId
        ? await getGroupMessages(courseId)
        : mode === 'peer' && peerId
          ? await getPeerMessages(peerId)
          : await getChatMessages(studentId);

    setMessages((prev) => {
      // ندمج بدل ما نستبدل بالكامل، عشان قراءة متأخرة (Replication lag) بعد
      // الإرسال مباشرة متمسحش رسالة ظهرت عندنا فعلاً بشكل Optimistic
      const byId = new Map<string, MessageVM>(prev.map((m) => [m.id, m]));
      // رسائل حُذفت نهائيًا أو أُخفيت: نزيل ما اختفى من نافذة الخادم (إلا الأحدث من 30 ثانية حمايةً من التأخر)
      if (data.length > 0) {
        const serverIds = new Set(data.map((m) => m.id));
        const oldest = new Date(data[0].createdAt).getTime();
        const cutoff = Date.now() - 30_000;
        byId.forEach((m, id) => {
          const t = new Date(m.createdAt).getTime();
          if (!id.startsWith('tmp-') && !serverIds.has(id) && t >= oldest && t < cutoff) byId.delete(id);
        });
      }
      for (const m of data) byId.set(m.id, m);
      return Array.from(byId.values()).sort(byCreatedAt);
    });
    setLoading(false);
  }, [studentId, courseId, peerId, mode]);

  useEffect(() => {
    setLoading(true);
    setMessages([]);
    setReplyTo(null);
    setEditing(null);
    setActiveId(null);
    setSeenCount(0);
    firstScrollRef.current = true;
    isNearBottomRef.current = true;
    failedPayloads.current.clear();
    fetchMessages();

    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      const delay = document.visibilityState === 'visible' ? POLL_VISIBLE_MS : POLL_HIDDEN_MS;
      timer = setTimeout(async () => {
        await fetchMessages();
        schedule();
      }, delay);
    };
    schedule();

    const onVisible = () => {
      if (document.visibilityState === 'visible') fetchMessages();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [fetchMessages]);

  // ---------- المسودة ----------
  useEffect(() => {
    try {
      setText(localStorage.getItem(draftKey) || '');
    } catch {
      setText('');
    }
  }, [draftKey]);

  useEffect(() => {
    if (editing) return;
    const t = setTimeout(() => {
      try {
        if (text) localStorage.setItem(draftKey, text);
        else localStorage.removeItem(draftKey);
      } catch {
        /* ignore */
      }
    }, 300);
    return () => clearTimeout(t);
  }, [text, draftKey, editing]);

  // ---------- ارتفاع خانة الكتابة التلقائي ----------
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [text, recording]);

  // ---------- التمرير ----------
  useEffect(() => {
    messagesLenRef.current = messages.length;
    const el = listRef.current;
    if (!el || messages.length === 0) return;

    if (firstScrollRef.current) {
      firstScrollRef.current = false;
      el.scrollTop = el.scrollHeight;
      setSeenCount(messages.length);
      return;
    }
    if (isNearBottomRef.current) {
      // نمرّر داخل حاوية الرسائل فقط (وليس الصفحة كاملة) لتفادي قفز الصفحة
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
      setSeenCount(messages.length);
    }
  }, [messages]);

  const handleScroll = () => {
    const el = listRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    isNearBottomRef.current = distance < 80;
    setShowJump(distance > 240);
    if (distance < 80) setSeenCount(messagesLenRef.current);
  };

  const scrollToBottom = () => {
    const el = listRef.current;
    if (!el) return;
    isNearBottomRef.current = true;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    setSeenCount(messages.length);
  };

  const newCount = showJump ? Math.max(0, messages.length - seenCount) : 0;

  const jumpTo = useCallback(
    (id: string) => {
      const list = listRef.current;
      const el = list?.querySelector<HTMLElement>(`#msg-${id}`);
      if (!list || !el) {
        toast('الرسالة الأصلية قديمة ولم تعد ظاهرة', 'info');
        return;
      }
      list.scrollTo({ top: Math.max(0, el.offsetTop - list.clientHeight / 2 + el.clientHeight / 2), behavior: 'smooth' });
      setHighlightId(id);
      setTimeout(() => setHighlightId((cur) => (cur === id ? null : cur)), 1600);
    },
    [toast]
  );

  // ---------- الرفع ----------
  const uploadFile = async (file: File | Blob, filename: string): Promise<string | null> => {
    const formData = new FormData();
    formData.append('file', file, filename);
    try {
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast(data.error || 'حدث خطأ أثناء رفع الملف', 'error');
        return null;
      }
      return data.url as string;
    } catch {
      toast('تعذر رفع الملف، تحقق من الاتصال', 'error');
      return null;
    }
  };

  // ---------- الإرسال (Optimistic) ----------
  const sendRequest = (payload: SubmitPayload) => {
    const replyToId = payload.replyTo && !payload.replyTo.id.startsWith('tmp-') ? payload.replyTo.id : undefined;
    if (mode === 'group' && courseId)
      return sendGroupMessage(courseId, payload.text, payload.attachment, replyToId, payload.mentionIds);
    if (mode === 'peer' && peerId) return sendPeerMessage(peerId, payload.text, payload.attachment, replyToId);
    return sendChatMessage(payload.text, studentId, payload.attachment, replyToId);
  };

  const submit = async (payload: SubmitPayload, existingTmpId?: string) => {
    if (!myId) return;
    const tmpId = existingTmpId || `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const optimistic: MessageVM = {
      id: tmpId,
      senderId: myId,
      senderRole: isTrainer ? 'admin' : 'student',
      senderName: session?.user?.name || (isTrainer ? 'المدرب' : 'طالب'),
      senderAvatar: session?.user?.avatar || undefined,
      text: payload.text,
      attachmentUrl: payload.attachment?.url,
      attachmentType: payload.attachment?.type,
      attachmentName: payload.attachment?.name,
      albumId: payload.attachment?.albumId,
      mentions: payload.mentionIds?.length
        ? (mentionables || []).filter((x) => payload.mentionIds!.includes(x.id)).map((x) => ({ id: x.id, name: x.name }))
        : undefined,
      createdAt: new Date().toISOString(),
      deleted: false,
      reactions: [],
      replyTo: payload.replyTo
        ? {
            id: payload.replyTo.id,
            senderName: payload.replyTo.senderName,
            text: payload.replyTo.text.slice(0, 140),
            attachmentType: payload.replyTo.attachmentType,
          }
        : undefined,
      pending: true,
    };

    isNearBottomRef.current = true;
    setMessages((prev) => [...prev.filter((m) => m.id !== tmpId), optimistic].sort(byCreatedAt));

    const result = await sendRequest(payload);

    if (!result.success || !result.message) {
      failedPayloads.current.set(tmpId, payload);
      setMessages((prev) => prev.map((m) => (m.id === tmpId ? { ...m, pending: false, failed: true } : m)));
      toast(result.error || 'حدث خطأ أثناء إرسال الرسالة', 'error');
      return;
    }

    failedPayloads.current.delete(tmpId);
    const real = result.message;
    setMessages((prev) => {
      const without = prev.filter((m) => m.id !== tmpId);
      return without.some((m) => m.id === real.id) ? without : [...without, real].sort(byCreatedAt);
    });
  };

  const retryFailed = (tmpId: string) => {
    const payload = failedPayloads.current.get(tmpId);
    if (payload) submit(payload, tmpId);
  };

  const discardFailed = (tmpId: string) => {
    failedPayloads.current.delete(tmpId);
    setMessages((prev) => prev.filter((m) => m.id !== tmpId));
  };

  const clearComposer = () => {
    setText('');
    setReplyTo(null);
    setShowEmoji(false);
    try {
      localStorage.removeItem(draftKey);
    } catch {
      /* ignore */
    }
  };

  const handleEditSubmit = async () => {
    if (!editing) return;
    const trimmed = text.trim();
    if (!trimmed && !editing.hasAttachment) {
      toast('لا يمكن ترك الرسالة فارغة', 'error');
      return;
    }
    const target = editing;
    const res = await editChatMessage(kind, target.id, trimmed);
    if (!res.success) {
      toast(res.error || 'تعذر تعديل الرسالة', 'error');
      return;
    }
    setMessages((prev) =>
      prev.map((m) => (m.id === target.id ? { ...m, text: res.text ?? trimmed, edited: m.text !== (res.text ?? trimmed) || m.edited } : m))
    );
    setEditing(null);
    setText(draftBeforeEditRef.current);
  };

  /** يستخرج معرّفات المذكورين بـ @ من النص (أعضاء الجروب فقط) */
  const extractMentionIds = (value: string): string[] => {
    if (mode !== 'group' || !mentionables?.length) return [];
    return mentionables.filter((m) => m.id !== myId && value.includes(`@${m.name}`)).map((m) => m.id);
  };

  const mentionSuggestions = useMemo(() => {
    if (!mentionQuery || mode !== 'group' || !mentionables?.length) return [];
    const q = mentionQuery.query.toLowerCase();
    return mentionables.filter((m) => m.id !== myId && (!q || m.name.toLowerCase().includes(q))).slice(0, 6);
  }, [mentionQuery, mentionables, mode, myId]);

  const pickMention = (name: string) => {
    if (!mentionQuery) return;
    const el = textareaRef.current;
    const caret = el?.selectionStart ?? text.length;
    const next = `${text.slice(0, mentionQuery.start)}@${name} ${text.slice(caret)}`;
    const pos = mentionQuery.start + name.length + 2;
    setText(next);
    setMentionQuery(null);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(pos, pos);
    });
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setText(value);
    if (mode === 'group' && mentionables?.length) {
      const caret = e.target.selectionStart ?? value.length;
      const m = /(^|\s)@([^\s@]{0,30})$/.exec(value.slice(0, caret));
      if (m) {
        setMentionQuery({ start: caret - m[2].length - 1, query: m[2] });
        setMentionIdx(0);
      } else {
        setMentionQuery(null);
      }
    }
  };

  const handleSend = async () => {
    if (uploading) return;
    if (editing) {
      await handleEditSubmit();
      return;
    }

    if (pendingImages.length > 0 || pendingFiles.length > 0) {
      const imgs = pendingImages;
      const pdfs = pendingFiles;
      setUploading(true);
      // رفع كل المرفقات بالتوازي (الصور أولاً ثم ملفات PDF)
      const imgUrls = await Promise.all(imgs.map((p) => uploadFile(p.file, p.file.name)));
      const pdfUrls = await Promise.all(pdfs.map((p) => uploadFile(p.file, p.file.name)));
      setUploading(false);
      if (imgUrls.some((u) => !u) || pdfUrls.some((u) => !u)) return; // تبقى في المعاينة لإعادة المحاولة
      imgs.forEach((p) => URL.revokeObjectURL(p.previewUrl));
      setPendingImages([]);
      setPendingFiles([]);
      // أكثر من صورة معًا = ألبوم واحد (نفس المعرّف)
      const albumId = imgs.length > 1 ? `alb-${Date.now()}-${Math.random().toString(36).slice(2, 8)}` : undefined;
      const queue: Attachment[] = [
        ...imgs.map((_, i) => ({ url: imgUrls[i] as string, type: 'image' as const, albumId })),
        ...pdfs.map((p, i) => ({ url: pdfUrls[i] as string, type: 'file' as const, name: p.file.name })),
      ];
      const caption = text.trim();
      const reply = replyTo;
      const mentionIds = extractMentionIds(caption);
      clearComposer();
      // الوصف والرد والإشارات على المرفق الأول، والباقي تُرسل تباعًا
      for (let i = 0; i < queue.length; i++) {
        await submit({
          text: i === 0 ? caption : '',
          attachment: queue[i],
          replyTo: i === 0 ? reply : null,
          mentionIds: i === 0 ? mentionIds : undefined,
        });
      }
      if (imgs.length > 0) refreshQuota();
      return;
    }

    const trimmed = text.trim();
    if (!trimmed) return;
    const reply = replyTo;
    const mentionIds = extractMentionIds(trimmed);
    clearComposer();
    await submit({ text: trimmed, replyTo: reply, mentionIds });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (mentionSuggestions.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setMentionIdx((i) => (i + 1) % mentionSuggestions.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setMentionIdx((i) => (i - 1 + mentionSuggestions.length) % mentionSuggestions.length);
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        pickMention(mentionSuggestions[mentionIdx]?.name || mentionSuggestions[0].name);
        return;
      }
      if (e.key === 'Escape') {
        setMentionQuery(null);
        return;
      }
    }
    if (e.key === 'Escape') {
      if (editing) cancelEdit();
      else if (replyTo) setReplyTo(null);
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      // على شاشات اللمس: Enter = سطر جديد، والإرسال بالزر
      const coarse = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
      if (coarse) return;
      e.preventDefault();
      void handleSend();
    }
  };

  // ---------- أدوات الرسالة ----------
  const handleDelete = async (m: MessageVM, group?: MessageVM[]) => {
    const targets = group && group.length > 1 ? group : [m];
    if (!confirm(targets.length > 1 ? `حذف الصور الـ ${targets.length} (الألبوم كله)؟` : 'هل أنت متأكد من حذف هذه الرسالة؟')) return;
    setDeletingId(m.id);
    const deleted: string[] = [];
    let lastError = '';
    for (const t of targets) {
      const result =
        mode === 'group' ? await deleteGroupMessage(t.id) : mode === 'peer' ? await deletePeerMessage(t.id) : await deleteChatMessage(t.id);
      if (result.success) deleted.push(t.id);
      else lastError = result.error || 'حدث خطأ أثناء حذف الرسالة';
    }
    setDeletingId(null);

    if (lastError) toast(lastError, 'error');
    if (deleted.length === 0) return;
    setActiveId(null);
    // نحدّث الرسائل محليًا فورًا عشان يختفي المحتوى مع الحفاظ على الترتيب
    setMessages((prev) =>
      prev.map((x) =>
        deleted.includes(x.id)
          ? { ...x, deleted: true, text: '', attachmentUrl: undefined, attachmentType: undefined, reactions: [], replyTo: undefined, pinned: false }
          : x
      )
    );
    if (replyTo && deleted.includes(replyTo.id)) setReplyTo(null);
  };

  const handleReact = async (m: MessageVM, emoji: string) => {
    setActiveId(null);
    const before = m.reactions || [];
    setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, reactions: toggleReactionLocal(x.reactions || [], emoji) } : x)));
    const res = await toggleMessageReaction(kind, m.id, emoji);
    if (!res.success) {
      toast(res.error || 'تعذر إضافة الريأكشن', 'error');
      setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, reactions: before } : x)));
      return;
    }
    if (res.reactions) {
      const server = res.reactions;
      setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, reactions: server } : x)));
    }
  };

  const handleForwardSend = async (keys: string[]): Promise<boolean> => {
    if (!forwarding) return false;
    let failed = 0;
    const group = forwardGroup && forwardGroup.length > 1 ? forwardGroup : null;
    for (const key of keys) {
      // ألبوم: نعيد توجيه كل الصور بمعرّف ألبوم جديد ليبقى مجمّعًا عند المستلم
      const newAlbumId = group ? `alb-${Date.now()}-${Math.random().toString(36).slice(2, 8)}` : undefined;
      for (const msg of group || [forwarding]) {
        const res = await forwardMessage(kind, msg.id, key, newAlbumId);
        if (!res.success) {
          failed++;
          toast(res.error || 'تعذرت إعادة التوجيه', 'error');
          break;
        }
      }
    }
    if (failed === 0) toast(keys.length > 1 ? 'تمت إعادة التوجيه' : 'تمت إعادة توجيه الرسالة', 'success');
    // لو أُعيد التوجيه لنفس المحادثة نحدّثها فورًا
    fetchMessages();
    return failed === 0;
  };

  const handleHide = async (m: MessageVM) => {
    setActiveId(null);
    const res = await hideDeletedMessage(kind, m.id);
    if (!res.success) {
      toast(res.error || 'تعذر الإخفاء', 'error');
      return;
    }
    setMessages((prev) => prev.filter((x) => x.id !== m.id));
  };

  const handlePurge = async (m: MessageVM) => {
    if (!confirm('سيتم حذف هذه الرسالة نهائيًا من قاعدة البيانات للجميع ولا يمكن التراجع. متأكد؟')) return;
    setDeletingId(m.id);
    const res = await purgeDeletedMessage(kind, m.id);
    setDeletingId(null);
    if (!res.success) {
      toast(res.error || 'تعذر الحذف النهائي', 'error');
      return;
    }
    setActiveId(null);
    setMessages((prev) => prev.filter((x) => x.id !== m.id));
  };

  const handleCopy = async (m: MessageVM) => {
    setActiveId(null);
    try {
      await navigator.clipboard.writeText(m.text);
      toast('تم نسخ نص الرسالة', 'success');
    } catch {
      toast('تعذر النسخ', 'error');
    }
  };

  const startReply = (m: MessageVM) => {
    setActiveId(null);
    setEditing(null);
    setReplyTo(m);
    textareaRef.current?.focus();
  };

  const startEdit = (m: MessageVM) => {
    setActiveId(null);
    setReplyTo(null);
    draftBeforeEditRef.current = editing ? draftBeforeEditRef.current : text;
    setEditing({ id: m.id, hasAttachment: !!m.attachmentUrl });
    setText(m.text);
    setTimeout(() => textareaRef.current?.focus(), 0);
  };

  const cancelEdit = () => {
    setEditing(null);
    setText(draftBeforeEditRef.current);
  };

  const handleTogglePin = async (m: MessageVM) => {
    setActiveId(null);
    const next = !m.pinned;
    const res = await setGroupMessagePinned(m.id, next);
    if (!res.success) {
      toast(res.error || 'تعذر التثبيت', 'error');
      return;
    }
    setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, pinned: next } : next ? { ...x, pinned: false } : x)));
  };

  // ---------- الصور ----------
  const acceptImages = (files: File[]) => {
    const images = files.filter((f) => f.type.startsWith('image/'));
    if (images.length === 0) {
      if (files.length > 0) toast('الملف المختار ليس صورة', 'error');
      return;
    }
    if (quota && !quota.unlimited && quota.remaining <= 0) {
      toast(`وصلت للحد الأقصى (${quota.limit} صور كل 24 ساعة)`, 'error');
      return;
    }
    const capacity = quota && !quota.unlimited ? quota.remaining : MAX_IMAGES_PER_BATCH;
    const room = Math.max(0, capacity - pendingImages.length);
    if (room === 0) {
      toast(`أقصى عدد صور متاح الآن ${capacity}`, 'info');
      return;
    }
    const valid = images.filter((f) => {
      if (f.size > MAX_UPLOAD_BYTES) {
        toast(`الصورة ${f.name} كبيرة جدًا (الحد الأقصى 15 ميجابايت)`, 'error');
        return false;
      }
      return true;
    });
    const accepted = valid.slice(0, room);
    if (valid.length > room) toast(`تمت إضافة ${room} صور فقط — الحد المتاح ${capacity}`, 'info');
    setPendingImages((cur) => [
      ...cur,
      ...accepted.map((file) => ({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      })),
    ]);
  };

  const handleImageSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length) acceptImages(files);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const files = Array.from(e.clipboardData.files).filter((f) => f.type.startsWith('image/'));
    if (files.length) {
      e.preventDefault();
      acceptImages(files);
    }
  };

  const removePendingImage = (id: string) => {
    setPendingImages((cur) => {
      const target = cur.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return cur.filter((p) => p.id !== id);
    });
  };

  const acceptPdfs = (files: File[]) => {
    const pdfs = files.filter((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
    if (pdfs.length === 0) {
      if (files.length > 0) toast('يُسمح بملفات PDF فقط', 'error');
      return;
    }
    const room = Math.max(0, MAX_PDFS_PER_BATCH - pendingFiles.length);
    if (room === 0) {
      toast(`أقصى عدد ملفات في الإرسالة ${MAX_PDFS_PER_BATCH}`, 'info');
      return;
    }
    const valid = pdfs.filter((f) => {
      if (f.size > MAX_UPLOAD_BYTES) {
        toast(`الملف ${f.name} كبير جدًا (الحد الأقصى 15 ميجابايت)`, 'error');
        return false;
      }
      return true;
    });
    setPendingFiles((cur) => [
      ...cur,
      ...valid.slice(0, room).map((file) => ({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, file })),
    ]);
  };

  const handlePdfSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length) acceptPdfs(files);
  };

  const removePendingFile = (id: string) => setPendingFiles((cur) => cur.filter((p) => p.id !== id));

  const handleReportSubmit = async (reason: Parameters<typeof reportChatMessage>[2], note: string): Promise<boolean> => {
    if (!reporting) return false;
    const res = await reportChatMessage(kind, reporting.id, reason, note);
    if (!res.success) {
      toast(res.error || 'تعذر إرسال البلاغ', 'error');
      return false;
    }
    toast('تم إرسال البلاغ إلى المدير، شكرًا لك', 'success');
    return true;
  };

  // ---------- التسجيل الصوتي ----------
  const cleanupRecording = useCallback(() => {
    if (recordTimerRef.current) clearInterval(recordTimerRef.current);
    recordTimerRef.current = null;
    recordStreamRef.current?.getTracks().forEach((t) => t.stop());
    recordStreamRef.current = null;
  }, []);

  useEffect(
    () => () => {
      recordCancelledRef.current = true;
      const rec = mediaRecorderRef.current;
      if (rec && rec.state !== 'inactive') {
        try {
          rec.stop();
        } catch {
          /* ignore */
        }
      }
      cleanupRecording();
    },
    [cleanupRecording]
  );

  const startRecording = async () => {
    if (recording || uploading) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordStreamRef.current = stream;
      const mimeType = pickRecorderMime();
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recordMimeRef.current = (recorder.mimeType || mimeType || 'audio/webm').split(';')[0];
      recordedChunksRef.current = [];
      recordSecondsRef.current = 0;
      recordCancelledRef.current = false;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        cleanupRecording();
        setRecording(false);
        const seconds = recordSecondsRef.current;
        setRecordSeconds(0);

        if (recordCancelledRef.current || seconds < 1 || recordedChunksRef.current.length === 0) return;

        const mime = recordMimeRef.current;
        const ext = mime.includes('mp4') ? 'm4a' : mime.includes('ogg') ? 'ogg' : 'webm';
        const blob = new Blob(recordedChunksRef.current, { type: mime });
        setUploading(true);
        const url = await uploadFile(blob, `voice-${Date.now()}.${ext}`);
        setUploading(false);
        if (url) {
          const reply = replyTo;
          setReplyTo(null);
          await submit({ text: '', attachment: { url, type: 'audio' }, replyTo: reply });
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setRecordSeconds(0);
      recordTimerRef.current = setInterval(() => {
        recordSecondsRef.current += 1;
        setRecordSeconds(recordSecondsRef.current);
        if (recordSecondsRef.current >= MAX_RECORD_SECONDS) stopRecording(false);
      }, 1000);
    } catch {
      cleanupRecording();
      toast('تعذر الوصول إلى الميكروفون', 'error');
    }
  };

  const stopRecording = (cancel = false) => {
    recordCancelledRef.current = cancel;
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') rec.stop();
  };

  const formatDuration = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  const insertEmoji = (emoji: string) => {
    const el = textareaRef.current;
    if (!el) {
      setText((t) => t + emoji);
      return;
    }
    const start = el.selectionStart ?? text.length;
    const end = el.selectionEnd ?? text.length;
    const next = text.slice(0, start) + emoji + text.slice(end);
    setText(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + emoji.length, start + emoji.length);
    });
  };

  // ---------- مشتقات العرض ----------
  // تجميع الصور المرسلة معًا (نفس albumId ونفس المرسل) في فقاعة واحدة
  const { visibleMessages, albums } = useMemo(() => {
    const albums = new Map<string, MessageVM[]>();
    const hidden = new Set<string>();
    const groupable = (x: MessageVM) => !!x.albumId && x.attachmentType === 'image' && !x.deleted && !x.failed;
    let i = 0;
    while (i < messages.length) {
      const first = messages[i];
      if (groupable(first)) {
        const group = [first];
        let j = i + 1;
        while (j < messages.length && groupable(messages[j]) && messages[j].albumId === first.albumId && messages[j].senderId === first.senderId) {
          group.push(messages[j]);
          j++;
        }
        if (group.length > 1) {
          albums.set(first.id, group);
          group.slice(1).forEach((g) => hidden.add(g.id));
        }
        i = j;
      } else {
        i++;
      }
    }
    return { visibleMessages: messages.filter((x) => !hidden.has(x.id)), albums };
  }, [messages]);

  const pinned = useMemo(() => {
    if (mode !== 'group') return null;
    for (let i = messages.length - 1; i >= 0; i--) if (messages[i].pinned && !messages[i].deleted) return messages[i];
    return null;
  }, [messages, mode]);

  const variant = partnerVariant ?? (mode === 'group' ? 'group' : mode === 'peer' ? 'user' : isTrainer ? 'user' : 'trainer');
  const hasHeader = !!partnerName || !!onBack;
  const canSendNow = !!text.trim() || pendingImages.length > 0 || pendingFiles.length > 0;
  const charsLeft = 4000 - text.length;

  return (
    <div
      className={cn(
        'relative flex flex-col overflow-hidden border border-glass-white-10 bg-[var(--color-bg-secondary)] rounded-[var(--radius-lg)]',
        fill && 'h-full min-h-0',
        className
      )}
    >
      {/* ===== الرأس ===== */}
      {hasHeader && (
        <div className="flex items-center gap-2 border-b border-glass-white-10 bg-[var(--color-surface-glass)] px-2.5 py-2 sm:px-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-glass-white-8 hover:text-text-primary md:hidden"
              aria-label="رجوع للدردشات"
            >
              <ArrowRight size={20} />
            </button>
          )}
          {partnerName && (
            <>
              <ChatAvatar name={partnerName} src={partnerAvatar} size={38} online={partnerOnline} variant={variant} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-text-primary">{partnerName}</p>
                {partnerSubtitle && <p className="truncate text-[11px] text-text-muted">{partnerSubtitle}</p>}
              </div>
            </>
          )}
          {headerActions && <div className="flex shrink-0 items-center gap-1">{headerActions}</div>}
        </div>
      )}

      {/* ===== الرسالة المثبّتة ===== */}
      {pinned && (
        <div className="flex items-center gap-2 border-b border-glass-white-10 bg-accent/10 px-3 py-1.5">
          <button type="button" onClick={() => jumpTo(pinned.id)} className="flex min-w-0 flex-1 items-center gap-2 text-start">
            <Pin size={14} className="shrink-0 text-accent-text" />
            <span className="min-w-0">
              <span className="block text-[10px] font-bold text-accent-text">رسالة مثبّتة</span>
              <span className="block truncate text-xs text-text-primary">
                {pinned.text || (pinned.attachmentType === 'image' ? '📷 صورة' : pinned.attachmentType === 'audio' ? '🎤 رسالة صوتية' : pinned.attachmentType === 'file' ? '📄 ملف PDF' : 'رسالة')}
              </span>
            </span>
          </button>
          {isTrainer && (
            <button
              type="button"
              onClick={() => handleTogglePin(pinned)}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-text-muted hover:bg-glass-white-8 hover:text-text-primary"
              aria-label="إلغاء التثبيت"
              title="إلغاء التثبيت"
            >
              <PinOff size={14} />
            </button>
          )}
        </div>
      )}

      {/* ===== قائمة الرسائل ===== */}
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          ref={listRef}
          onScroll={handleScroll}
          onClick={() => setActiveId(null)}
          className={cn(
            'relative flex-1 overflow-y-auto overscroll-contain bg-[var(--color-bg-default)] px-2.5 py-3 thin-scrollbar sm:px-4',
            fill ? 'min-h-0' : 'h-[68dvh] min-h-[300px] max-h-[640px]'
          )}
        >
          {loading ? (
            <div className="flex h-full items-center justify-center gap-2 py-10 text-sm text-text-secondary">
              <Loader2 size={16} className="animate-spin" /> جاري تحميل المحادثة...
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 py-10 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent/10">
                <MessageCircle size={26} className="text-accent-text" />
              </span>
              <p className="max-w-xs text-sm text-text-secondary">{emptyLabel || 'لا توجد رسائل بعد، ابدأ المحادثة الآن'}</p>
            </div>
          ) : (
            visibleMessages.map((m, i) => {
              const prev = visibleMessages[i - 1];
              const next = visibleMessages[i + 1];
              const newDay = !prev || !isSameDay(prev.createdAt, m.createdAt);
              const nextNewDay = !next || !isSameDay(m.createdAt, next.createdAt);
              const closeToPrev =
                !!prev && !newDay && prev.senderId === m.senderId && new Date(m.createdAt).getTime() - new Date(prev.createdAt).getTime() < CLUSTER_GAP_MS;
              const closeToNext =
                !!next && !nextNewDay && next.senderId === m.senderId && new Date(next.createdAt).getTime() - new Date(m.createdAt).getTime() < CLUSTER_GAP_MS;
              const mine = !!myId && m.senderId === myId;
              const real = !m.pending && !m.failed;

              return (
                <React.Fragment key={m.id}>
                  {newDay && (
                    <div className="sticky top-1 z-10 my-3 flex justify-center">
                      <span className="rounded-full border border-glass-white-10 bg-[var(--color-surface-glass)] px-3 py-0.5 text-[11px] font-medium text-text-muted shadow-sm">
                        {formatDay(m.createdAt)}
                      </span>
                    </div>
                  )}
                  <div className={cn(closeToPrev ? 'mt-0.5' : newDay ? 'mt-0' : 'mt-3')}>
                    <MessageBubble
                      m={m}
                      mine={mine}
                      showSender={mode === 'group' && !closeToPrev}
                      showAvatar={!closeToNext}
                      withAvatars={withAvatars}
                      withReceipts={withReceipts}
                      active={activeId === m.id}
                      highlighted={highlightId === m.id}
                      canReact={real && !composerDisabledReason}
                      canEdit={real && mine && !m.deleted && m.attachmentType !== 'audio'}
                      canDelete={real && !m.deleted && (mine || (mode !== 'peer' && isTrainer))}
                      canPin={real && mode === 'group' && isTrainer && !m.deleted}
                      canForward={real && !m.deleted && !composerDisabledReason}
                      canPurge={real && m.deleted && (mine || (mode !== 'peer' && isTrainer))}
                      deleting={deletingId === m.id}
                      onToggleActive={() => setActiveId((cur) => (cur === m.id ? null : m.id))}
                      onReply={() => startReply(m)}
                      onReact={(emoji) => handleReact(m, emoji)}
                      onCopy={() => handleCopy(m)}
                      onEdit={() => startEdit(m)}
                      onDelete={() => handleDelete(m, albums.get(m.id))}
                      onTogglePin={() => handleTogglePin(m)}
                      myId={myId}
                      canReport={real && !mine && !m.deleted && !isTrainer}
                      onReport={() => {
                        setActiveId(null);
                        setReporting(m);
                      }}
                      onForward={() => {
                        setActiveId(null);
                        setForwardGroup(albums.get(m.id) || null);
                        setForwarding(m);
                      }}
                      onHide={() => handleHide(m)}
                      onPurge={() => handlePurge(m)}
                      onRetry={() => retryFailed(m.id)}
                      onDiscard={() => discardFailed(m.id)}
                      onJumpTo={jumpTo}
                      onOpenImage={(urls, index) => setLightbox({ urls, index })}
                      album={albums.get(m.id)}
                    />
                  </div>
                </React.Fragment>
              );
            })
          )}
        </div>

        {/* زر النزول للأحدث */}
        {showJump && (
          <button
            type="button"
            onClick={scrollToBottom}
            className="absolute bottom-3 start-3 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full border border-glass-white-15 bg-[var(--color-surface-glass)] text-text-primary shadow-lg transition-transform hover:scale-105"
            aria-label="النزول لآخر الرسائل"
          >
            <ChevronDown size={20} />
            {newCount > 0 && (
              <span className="absolute -top-1.5 -end-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-solid px-1 text-[10px] font-bold text-white">
                {newCount > 99 ? '99+' : newCount}
              </span>
            )}
          </button>
        )}
      </div>

      {/* ===== شريط الرد / التعديل ===== */}
      {replyTo && !editing && (
        <div className="flex items-center gap-2 border-t border-glass-white-10 bg-[var(--color-surface-glass)] px-3 py-2">
          <Reply size={16} className="shrink-0 text-accent-text" />
          <div className="min-w-0 flex-1 border-s-[3px] border-accent ps-2">
            <p className="truncate text-[11px] font-bold text-accent-text">الرد على {replyTo.senderName}</p>
            <p className="truncate text-xs text-text-secondary">
              {replyTo.text || (replyTo.attachmentType === 'image' ? '📷 صورة' : replyTo.attachmentType === 'audio' ? '🎤 رسالة صوتية' : replyTo.attachmentType === 'file' ? '📄 ملف PDF' : '')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setReplyTo(null)}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-text-muted hover:bg-glass-white-8 hover:text-error"
            aria-label="إلغاء الرد"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {editing && (
        <div className="flex items-center gap-2 border-t border-glass-white-10 bg-[var(--color-surface-glass)] px-3 py-2">
          <Pencil size={15} className="shrink-0 text-accent-text" />
          <p className="min-w-0 flex-1 text-xs font-semibold text-accent-text">تعديل الرسالة</p>
          <button
            type="button"
            onClick={cancelEdit}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-text-muted hover:bg-glass-white-8 hover:text-error"
            aria-label="إلغاء التعديل"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* ===== معاينة الصورة ===== */}
      {(pendingImages.length > 0 || pendingFiles.length > 0) && (
        <div className="border-t border-glass-white-10 bg-[var(--color-surface-glass)] px-3 py-2">
          <div className="flex gap-2 overflow-x-auto pb-1 thin-scrollbar">
            {pendingImages.map((p) => (
              <div key={p.id} className="relative shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.previewUrl} alt="معاينة" className="h-16 w-16 rounded-[var(--radius-sm)] object-cover" />
                <button
                  type="button"
                  onClick={() => removePendingImage(p.id)}
                  className="absolute -end-1.5 -top-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-black/70 text-white hover:bg-error"
                  aria-label="إزالة الصورة"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
          {pendingFiles.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1.5">
              {pendingFiles.map((p) => (
                <span key={p.id} className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-glass-white-15 bg-glass-white-6 py-1 ps-2.5 pe-1 text-xs text-text-primary">
                  <FileText size={13} className="shrink-0 text-red-400" />
                  <span className="max-w-[160px] truncate" dir="auto">{p.file.name}</span>
                  <button type="button" onClick={() => removePendingFile(p.id)} className="inline-flex h-5 w-5 items-center justify-center rounded-full hover:bg-error/15 hover:text-error" aria-label="إزالة الملف">
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
          )}
          <p className="mt-1 text-[11px] text-text-muted">
            {pendingImages.length > 0 ? `${pendingImages.length} صورة محددة` : ''}
            {quota && !quota.unlimited && ` · المتبقي لك اليوم ${Math.max(0, quota.remaining - pendingImages.length)} من ${quota.limit}`}
          </p>
        </div>
      )}

      {/* ===== خانة الكتابة ===== */}
      {composerDisabledReason ? (
        <div className="border-t border-glass-white-10 bg-[var(--color-surface-glass)] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-center text-sm text-text-secondary">
          {composerDisabledReason}
        </div>
      ) : recording ? (
        <div className="flex items-center gap-2 border-t border-glass-white-10 bg-[var(--color-surface-glass)] p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:p-3">
          <button
            type="button"
            onClick={() => stopRecording(true)}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-error/10 hover:text-error"
            aria-label="إلغاء التسجيل"
          >
            <X size={18} />
          </button>
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-error" />
            <span className="truncate text-sm text-text-primary">جاري التسجيل...</span>
            <span dir="ltr" className="ms-auto text-sm font-semibold tabular-nums text-text-primary">
              {formatDuration(recordSeconds)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => stopRecording(false)}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-500 text-white transition-colors hover:bg-accent-600"
            aria-label="إيقاف التسجيل وإرساله"
          >
            <Send size={17} />
          </button>
        </div>
      ) : (
        <div className="relative border-t border-glass-white-10 bg-[var(--color-surface-glass)] p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:p-3">
          {mentionSuggestions.length > 0 && (
            <ul className="absolute bottom-full start-2 z-20 mb-2 w-[min(18rem,calc(100vw-1.5rem))] overflow-hidden rounded-[var(--radius-md)] border border-glass-white-15 bg-[var(--color-surface-glass)] shadow-xl" role="listbox" aria-label="إشارة لعضو">
              {mentionSuggestions.map((m, i) => (
                <li key={m.id} role="option" aria-selected={i === mentionIdx}>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      pickMention(m.name);
                    }}
                    className={cn('flex w-full items-center gap-2.5 px-3 py-2 text-start text-sm', i === mentionIdx ? 'bg-accent/15' : 'hover:bg-glass-white-6')}
                  >
                    <ChatAvatar name={m.name} src={m.avatar} size={28} />
                    <span className="truncate text-text-primary">{m.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {showEmoji && <EmojiPicker onPick={insertEmoji} onClose={() => setShowEmoji(false)} />}

          {uploading && (
            <p className="mb-1.5 flex items-center gap-1.5 px-1 text-xs text-text-muted">
              <Loader2 size={12} className="animate-spin" /> جاري رفع المرفق...
            </p>
          )}

          <div className="flex items-end gap-1 sm:gap-1.5">
            <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={handleImageSelected} className="hidden" />
            <input ref={pdfInputRef} type="file" accept="application/pdf,.pdf" multiple onChange={handlePdfSelected} className="hidden" />

            <button
              type="button"
              onClick={() => setShowEmoji((v) => !v)}
              className={cn(
                'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-glass-white-8 hover:text-accent-text',
                showEmoji ? 'bg-glass-white-8 text-accent-text' : 'text-text-secondary'
              )}
              aria-label="إيموجي"
            >
              <Smile size={20} />
            </button>

            {!editing && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-glass-white-8 hover:text-accent-text disabled:opacity-40"
                aria-label="إرفاق صور"
              >
                <ImageIcon size={19} />
              </button>
            )}
            {!editing && (
              <button
                type="button"
                onClick={() => pdfInputRef.current?.click()}
                disabled={uploading}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-glass-white-8 hover:text-accent-text disabled:opacity-40"
                aria-label="إرفاق ملف PDF"
              >
                <Paperclip size={19} />
              </button>
            )}

            <div className="relative min-w-0 flex-1">
              <textarea
                ref={textareaRef}
                value={text}
                onChange={handleTextChange}
                onKeyDown={handleKeyDown}
                onPaste={handlePaste}
                placeholder={editing ? 'عدّل رسالتك...' : (pendingImages.length > 0 || pendingFiles.length > 0) ? 'أضف وصفًا (اختياري)...' : 'اكتب رسالتك...'}
                rows={1}
                maxLength={4000}
                dir="auto"
                enterKeyHint="send"
                className="max-h-36 w-full resize-none rounded-[1.25rem] border border-glass-white-15 bg-[var(--color-bg-default)] px-4 py-2.5 text-base leading-snug text-text-primary placeholder-text-muted focus:border-accent focus:outline-none focus:ring-[3px] focus:ring-accent/20 sm:text-sm"
              />
              {charsLeft < 300 && (
                <span className={cn('pointer-events-none absolute -top-5 end-2 text-[10px]', charsLeft < 0 ? 'text-error' : 'text-text-muted')}>
                  {charsLeft}
                </span>
              )}
            </div>

            {canSendNow || editing ? (
              <button
                type="button"
                onClick={() => void handleSend()}
                disabled={uploading || (!!editing && !text.trim() && !editing.hasAttachment)}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-500 text-white transition-all duration-150 hover:bg-accent-600 active:scale-95 disabled:bg-glass-white-8 disabled:text-text-disabled"
                aria-label={editing ? 'حفظ التعديل' : 'إرسال'}
              >
                <Send size={17} />
              </button>
            ) : (
              <button
                type="button"
                onClick={startRecording}
                disabled={uploading}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-500 text-white transition-all duration-150 hover:bg-accent-600 active:scale-95 disabled:opacity-40"
                aria-label="تسجيل رسالة صوتية"
              >
                <Mic size={18} />
              </button>
            )}
          </div>
        </div>
      )}

      {lightbox && <Lightbox urls={lightbox.urls} index={lightbox.index} onClose={() => setLightbox(null)} />}
      {reporting && (
        <ReportDialog
          senderName={reporting.senderName}
          preview={reporting.text || (reporting.attachmentType === 'image' ? '📷 صورة' : reporting.attachmentType === 'audio' ? '🎤 رسالة صوتية' : reporting.attachmentType === 'file' ? '📄 ملف PDF' : 'رسالة')}
          onClose={() => setReporting(null)}
          onSubmit={handleReportSubmit}
        />
      )}
      {forwarding && (
        <ForwardDialog
          preview={forwarding.text || (forwarding.attachmentType === 'image' ? '📷 صورة' : forwarding.attachmentType === 'audio' ? '🎤 رسالة صوتية' : 'رسالة')}
          onClose={() => {
            setForwarding(null);
            setForwardGroup(null);
          }}
          onSend={handleForwardSend}
        />
      )}
    </div>
  );
}
