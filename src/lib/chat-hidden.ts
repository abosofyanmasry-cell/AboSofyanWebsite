// يستبعد من القائمة الرسائل التي أخفاها المستخدم نهائيًا (للاستخدام داخل Server Actions)
import { ChatHiddenMessage } from '@/models/ChatHiddenMessage';
import type { ChatKind } from '@/types/chat';

export async function hiddenIdSet(userId: string, kind: ChatKind, ids: string[]): Promise<Set<string>> {
  if (!userId || ids.length === 0) return new Set();
  const rows = await ChatHiddenMessage.find({ userId, kind, messageId: { $in: ids } })
    .select('messageId')
    .lean<{ messageId: string }[]>();
  return new Set(rows.map((r) => r.messageId));
}
