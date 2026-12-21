// ============================================================
// أنواع ومتغيرات الدردشة المشتركة (طالب↔مدرب، جروب الدورة، طالب↔طالب)
// ملف عادي (وليس 'use server') عشان يقدر يصدّر ثوابت وأنواع للعميل والسيرفر معًا
// ============================================================

/** نوع المحادثة: dm = طالب↔المدرب، group = جروب دورة، peer = طالب↔طالب */
export type ChatKind = 'dm' | 'group' | 'peer';

/** الريأكشنات المتاحة على الرسائل */
export const REACTION_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🙏'] as const;

export interface ChatReplyRef {
  id: string;
  senderName: string;
  /** مقتطف قصير من نص الرسالة المردود عليها */
  text: string;
  attachmentType?: 'image' | 'audio' | 'file';
}

export interface ChatReactionDTO {
  emoji: string;
  count: number;
  /** هل المستخدم الحالي هو من وضع هذا الريأكشن */
  mine: boolean;
}

/** الشكل المشترك لأي رسالة تصل للواجهة (بغض النظر عن نوع المحادثة) */
export interface BaseMessageDTO {
  id: string;
  senderId: string;
  senderRole: 'student' | 'admin';
  senderName: string;
  senderAvatar?: string;
  text: string;
  attachmentUrl?: string;
  attachmentType?: 'image' | 'audio' | 'file';
  /** اسم الملف (لمرفقات PDF) */
  attachmentName?: string;
  /** صور أُرسلت معًا تُعرض كألبوم واحد */
  albumId?: string;
  /** المذكورون بـ @ داخل الجروب */
  mentions?: { id: string; name: string }[];
  createdAt: string;
  /** حذف ناعم — النص والمرفق يُمسحان مع بقاء مكان الرسالة */
  deleted: boolean;
  /** تم تعديل نص الرسالة بعد إرسالها */
  edited?: boolean;
  replyTo?: ChatReplyRef;
  reactions?: ChatReactionDTO[];
  /** رسالة مثبّتة في أعلى الجروب (للمدرب فقط) */
  pinned?: boolean;
  /** هل قرأ الطرف الآخر الرسالة (علامتا ✓✓) — في المحادثات الخاصة فقط */
  readByOther?: boolean;
  /** رسالة معاد توجيهها، واسم صاحبها الأصلي */
  forwarded?: boolean;
  forwardedFrom?: string;
}

/** وجهة ممكنة لإعادة التوجيه: trainer | student:<id> (للمدرب) | group:<id> | peer:<id> */
export interface ForwardTargetDTO {
  key: string;
  kind: 'trainer' | 'student' | 'group' | 'peer';
  title: string;
  avatar?: string;
}

export interface InboxItemDTO {
  /** trainer | group:<courseId> | peer:<userId> */
  key: string;
  kind: 'trainer' | 'group' | 'peer';
  title: string;
  avatar?: string;
  /** آخر رسالة (مقتطف) */
  preview: string;
  lastAt?: string;
  unread: number;
  /** عدد الأعضاء (للجروبات) */
  memberCount?: number;
  /** متصل الآن (للمحادثات الخاصة) */
  online?: boolean;
  /** آخر رسالة أرسلتها أنا */
  lastFromMe?: boolean;
}

export interface ChatUserDTO {
  id: string;
  name: string;
  avatar?: string;
  online: boolean;
  lastSeenAt?: string;
}

/** حد اعتبار المستخدم "متصل الآن" بعد آخر نبضة (النبضة كل دقيقة) */
export const ONLINE_WINDOW_MS = 150_000;

export type ChatReportReason = 'abuse' | 'spam' | 'inappropriate' | 'other';

export const REPORT_REASON_LABELS: Record<ChatReportReason, string> = {
  abuse: 'إساءة أو ألفاظ مسيئة',
  spam: 'إزعاج أو رسائل مزعجة',
  inappropriate: 'محتوى غير لائق',
  other: 'سبب آخر',
};
