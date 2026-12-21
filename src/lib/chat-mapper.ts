// ============================================================
// chat-mapper — تحويل مستندات الرسائل (Mongo) إلى DTO موحّد للواجهة
// ملف عادي يُستخدم داخل Server Actions فقط (ليس 'use server')
// ============================================================

import type { BaseMessageDTO, ChatReactionDTO, ChatReplyRef } from '@/types/chat';
import { REACTION_EMOJIS } from '@/types/chat';

interface RawReaction {
  emoji: string;
  userIds: string[];
}

export interface RawMessage {
  _id: unknown;
  senderId: string;
  senderRole: 'student' | 'admin';
  senderName: string;
  senderAvatar?: string;
  text?: string;
  attachmentUrl?: string;
  attachmentType?: 'image' | 'audio' | 'file';
  attachmentName?: string;
  albumId?: string;
  mentions?: { id: string; name: string }[];
  createdAt: Date;
  deleted?: boolean;
  edited?: boolean;
  pinned?: boolean;
  forwarded?: boolean;
  forwardedFrom?: string;
  replyTo?: ChatReplyRef | null;
  reactions?: RawReaction[];
}

export function mapReactions(reactions: RawReaction[] | undefined, userId: string): ChatReactionDTO[] {
  if (!reactions?.length) return [];
  return reactions
    .filter((r) => r.userIds?.length > 0)
    .map((r) => ({ emoji: r.emoji, count: r.userIds.length, mine: r.userIds.includes(userId) }));
}

export function toBaseDTO(m: RawMessage, userId: string, readByOther?: boolean): BaseMessageDTO {
  const deleted = !!m.deleted;
  return {
    id: String((m._id as { toString(): string }).toString()),
    senderId: m.senderId,
    senderRole: m.senderRole,
    senderName: m.senderName,
    senderAvatar: m.senderAvatar,
    text: deleted ? '' : m.text || '',
    attachmentUrl: deleted ? undefined : m.attachmentUrl,
    attachmentType: deleted ? undefined : m.attachmentType,
    attachmentName: deleted ? undefined : m.attachmentName,
    albumId: deleted ? undefined : m.albumId,
    mentions: deleted || !m.mentions?.length ? undefined : m.mentions.map((x) => ({ id: x.id, name: x.name })),
    createdAt: m.createdAt.toISOString(),
    deleted,
    edited: deleted ? undefined : !!m.edited,
    pinned: deleted ? undefined : !!m.pinned,
    replyTo: deleted || !m.replyTo?.id ? undefined : m.replyTo,
    reactions: deleted ? [] : mapReactions(m.reactions, userId),
    forwarded: deleted ? undefined : !!m.forwarded,
    forwardedFrom: deleted || !m.forwarded ? undefined : m.forwardedFrom,
    readByOther,
  };
}

/** يبني مرجع الرد (مقتطف قصير) من الرسالة الأصلية */
export function buildReplyRef(orig: {
  _id: unknown;
  senderName: string;
  text?: string;
  attachmentType?: 'image' | 'audio' | 'file';
  deleted?: boolean;
}): ChatReplyRef {
  return {
    id: String((orig._id as { toString(): string }).toString()),
    senderName: orig.senderName,
    text: orig.deleted ? '' : (orig.text || '').slice(0, 140),
    attachmentType: orig.deleted ? undefined : orig.attachmentType,
  };
}

export function isAllowedEmoji(emoji: string): boolean {
  return (REACTION_EMOJIS as readonly string[]).includes(emoji);
}

/** يبدّل ريأكشن المستخدم على رسالة (يضيفه أو يشيله) — ريأكشن واحد لكل مستخدم */
export function applyReactionToggle(reactions: RawReaction[] | undefined, userId: string, emoji: string): RawReaction[] {
  const list: RawReaction[] = (reactions || []).map((r) => ({ emoji: r.emoji, userIds: [...r.userIds] }));
  const mineIdx = list.findIndex((r) => r.userIds.includes(userId));
  const hadSame = mineIdx >= 0 && list[mineIdx].emoji === emoji;

  // شيل أي ريأكشن سابق لنفس المستخدم
  for (const r of list) r.userIds = r.userIds.filter((id) => id !== userId);

  if (!hadSame) {
    const target = list.find((r) => r.emoji === emoji);
    if (target) target.userIds.push(userId);
    else list.push({ emoji, userIds: [userId] });
  }
  return list.filter((r) => r.userIds.length > 0);
}

/** تحقق بسيط من المرفق: رابط https، وملف PDF يجب أن ينتهي بـ .pdf */
export function isValidAttachment(att: { url: string; type: 'image' | 'audio' | 'file'; name?: string; albumId?: string }): boolean {
  if (!att.url || !/^https:\/\//i.test(att.url) || att.url.length > 1000) return false;
  if (att.name && att.name.length > 200) return false;
  if (att.albumId && (att.albumId.length > 60 || att.type !== 'image')) return false;
  if (att.type === 'file') return /\.pdf($|\?)/i.test(att.url);
  return att.type === 'image' || att.type === 'audio';
}
