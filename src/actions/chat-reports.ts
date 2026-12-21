'use server';

import { auth } from '@/lib/auth';
import { connectToDatabase } from '@/lib/mongodb';
import { Message } from '@/models/Message';
import { GroupMessage } from '@/models/GroupMessage';
import { DirectMessage } from '@/models/DirectMessage';
import { ChatReport } from '@/models/ChatReport';
import { REPORT_REASON_LABELS, type ChatReportReason } from '@/types/chat';
import { ChatReadState } from '@/models/ChatReadState';
import { Course } from '@/models/Course';
import { isCurrentUserChatTrainer } from '@/actions/managers';
import { isCurrentUserAdmin } from '@/actions/site-content';
import { removeGroupMember } from '@/actions/group-admin';
import type { NotificationItemDTO } from '@/actions/chat';

// ============================================================
// بلاغات الدردشة (لوحة المدير) + إشعارات الجرس (بلاغات وإشارات @)
// ============================================================

type ActionResult = { success: boolean; error?: string };

export interface ChatReportDTO {
  id: string;
  kind: 'dm' | 'group' | 'peer';
  messageId: string;
  courseId?: string;
  courseTitle?: string;
  studentId?: string;
  reporterName: string;
  reportedUserId: string;
  reportedUserName: string;
  snapshotText: string;
  snapshotAttachmentType?: 'image' | 'audio' | 'file';
  snapshotAttachmentUrl?: string;
  reason: ChatReportReason;
  note?: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt: string;
  handledAt?: string;
}

async function requireStaff(): Promise<{ id: string } | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  // كل المدراء (المدير الرئيسي + المدراء المعيّنون)
  return (await isCurrentUserAdmin()) ? { id: session.user.id } : null;
}

function modelFor(kind: 'dm' | 'group' | 'peer') {
  return kind === 'dm' ? Message : kind === 'group' ? GroupMessage : DirectMessage;
}

export async function getChatReports(filter: 'open' | 'closed' | 'all' = 'open'): Promise<ChatReportDTO[]> {
  if (!(await requireStaff())) return [];
  try {
    await connectToDatabase();
    const query = filter === 'open' ? { status: 'open' } : filter === 'closed' ? { status: { $ne: 'open' } } : {};
    const rows = await ChatReport.find(query).sort({ createdAt: -1 }).limit(200).lean();
    return rows.map((r) => ({
      id: String(r._id),
      kind: r.kind,
      messageId: r.messageId,
      courseId: r.courseId,
      courseTitle: r.courseTitle,
      studentId: r.studentId,
      reporterName: r.reporterName,
      reportedUserId: r.reportedUserId,
      reportedUserName: r.reportedUserName,
      snapshotText: r.snapshotText || '',
      snapshotAttachmentType: r.snapshotAttachmentType,
      snapshotAttachmentUrl: r.snapshotAttachmentUrl,
      reason: r.reason,
      note: r.note,
      status: r.status,
      createdAt: new Date(r.createdAt).toISOString(),
      handledAt: r.handledAt ? new Date(r.handledAt).toISOString() : undefined,
    }));
  } catch (err) {
    console.error('[getChatReports] Error:', err);
    return [];
  }
}

export async function setChatReportStatus(reportId: string, status: 'resolved' | 'dismissed'): Promise<ActionResult> {
  const staff = await requireStaff();
  if (!staff) return { success: false, error: 'غير مصرح' };
  try {
    await connectToDatabase();
    await ChatReport.updateOne({ _id: reportId }, { $set: { status, handledBy: staff.id, handledAt: new Date() } });
    return { success: true };
  } catch (err) {
    console.error('[setChatReportStatus] Error:', err);
    return { success: false, error: 'حدث خطأ، حاول مرة أخرى' };
  }
}

/** حذف الرسالة المُبلَّغ عنها (حذف ناعم) وإغلاق البلاغ كمُعالَج */
export async function deleteReportedMessage(reportId: string): Promise<ActionResult> {
  const staff = await requireStaff();
  if (!staff) return { success: false, error: 'غير مصرح' };
  try {
    await connectToDatabase();
    const report = await ChatReport.findById(reportId);
    if (!report) return { success: false, error: 'البلاغ غير موجود' };

    const msg = await modelFor(report.kind).findById(report.messageId);
    if (msg && !msg.deleted) {
      msg.deleted = true;
      msg.text = '';
      msg.attachmentUrl = undefined;
      msg.attachmentType = undefined;
      msg.attachmentName = undefined;
      msg.reactions = [];
      await msg.save();
    }
    report.status = 'resolved';
    report.handledBy = staff.id;
    report.handledAt = new Date();
    await report.save();
    return { success: true };
  } catch (err) {
    console.error('[deleteReportedMessage] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء حذف الرسالة' };
  }
}

/** إزالة المُبلَّغ عنه من جروب الدورة (لبلاغات الجروبات) وإغلاق البلاغ */
export async function removeReportedFromGroup(reportId: string): Promise<ActionResult> {
  const staff = await requireStaff();
  if (!staff) return { success: false, error: 'غير مصرح' };
  try {
    await connectToDatabase();
    const report = await ChatReport.findById(reportId);
    if (!report || report.kind !== 'group' || !report.courseId) {
      return { success: false, error: 'هذا البلاغ ليس من جروب دورة' };
    }
    const res = await removeGroupMember(report.courseId, report.reportedUserId);
    if (!res.success) return res;
    report.status = 'resolved';
    report.handledBy = staff.id;
    report.handledAt = new Date();
    await report.save();
    return { success: true };
  } catch (err) {
    console.error('[removeReportedFromGroup] Error:', err);
    return { success: false, error: 'حدث خطأ، حاول مرة أخرى' };
  }
}

// ------------------------------------------------------------
// إشعارات الجرس الإضافية: بلاغات مفتوحة (للمدرب) + إشارات @ (للجميع)
// ------------------------------------------------------------
export async function getChatExtraNotifications(): Promise<{ count: number; items: NotificationItemDTO[] }> {
  const session = await auth();
  if (!session?.user?.id) return { count: 0, items: [] };
  const me = session.user.id;

  try {
    await connectToDatabase();
    const trainer = await isCurrentUserChatTrainer();
    const isAdmin = await isCurrentUserAdmin();
    const items: NotificationItemDTO[] = [];
    let count = 0;

    if (isAdmin) {
      const [openCount, open] = await Promise.all([
        ChatReport.countDocuments({ status: 'open' }),
        ChatReport.find({ status: 'open' }).sort({ createdAt: -1 }).limit(10).lean(),
      ]);
      count += openCount;
      for (const r of open) {
        items.push({
          id: `report-${String(r._id)}`,
          title: 'بلاغ جديد عن رسالة',
          subtitle: `${r.reporterName} أبلغ عن ${r.reportedUserName} — ${REPORT_REASON_LABELS[r.reason as ChatReportReason]}`,
          href: '/admin/chat-reports',
          createdAt: new Date(r.createdAt).toISOString(),
          read: false,
        });
      }
    }

    // الإشارات @
    const mentioned = await GroupMessage.find({ 'mentions.id': me, senderId: { $ne: me }, deleted: { $ne: true } })
      .sort({ createdAt: -1 })
      .limit(15)
      .lean<{ _id: unknown; courseId: string; senderName: string; text?: string; createdAt: Date }[]>();
    if (mentioned.length > 0) {
      const courseIds = Array.from(new Set(mentioned.map((m) => m.courseId)));
      const [states, courses] = await Promise.all([
        ChatReadState.find({ userId: me, key: { $in: courseIds.map((c) => `group:${c}`) } }).lean<
          { key: string; lastReadAt: Date }[]
        >(),
        Course.find({ _id: { $in: courseIds } })
          .select('title')
          .lean<{ _id: unknown; title: string }[]>(),
      ]);
      const readMap = new Map(states.map((s) => [s.key, new Date(s.lastReadAt).getTime()]));
      const titleMap = new Map(courses.map((c) => [String(c._id), c.title]));
      for (const m of mentioned) {
        const read = (readMap.get(`group:${m.courseId}`) || 0) >= new Date(m.createdAt).getTime();
        if (!read) count += 1;
        items.push({
          id: `mention-${String(m._id)}`,
          title: `${m.senderName} أشار إليك`,
          subtitle: `في ${titleMap.get(m.courseId) || 'جروب الدورة'}: ${(m.text || '').slice(0, 60)}`,
          href: trainer ? `/admin/groups?course=${m.courseId}` : `/chat?c=group:${m.courseId}`,
          createdAt: new Date(m.createdAt).toISOString(),
          read,
        });
      }
    }

    return { count, items };
  } catch (err) {
    console.error('[getChatExtraNotifications] Error:', err);
    return { count: 0, items: [] };
  }
}
