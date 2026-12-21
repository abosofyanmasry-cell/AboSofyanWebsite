'use server';

import { connectToDatabase } from '@/lib/mongodb';
import { isCurrentUserAdmin, isCurrentUserOwner, isCurrentUserStaff } from '@/actions/site-content';
import { MAX_DEVICES, deviceName, currentDeviceId } from '@/lib/devices';
import { auth } from '@/lib/auth';
import { User } from '@/models/User';
import { Course } from '@/models/Course';
import { Progress } from '@/models/Progress';
import { Enrollment } from '@/models/Enrollment';
import { LessonComment } from '@/models/LessonComment';

const DAY = 24 * 60 * 60 * 1000;

export interface PendingQuestion {
  id: string;
  courseSlug: string;
  lessonId: string;
  userName: string;
  text: string;
  waitingSince: string;
}

/** الأسئلة التي آخر رسالة فيها من طالب — الأقدم انتظارًا أولًا */
export async function getUnansweredQuestions(): Promise<PendingQuestion[] | null> {
  if (!(await isCurrentUserStaff())) return null;
  await connectToDatabase();
  const rows = await LessonComment.aggregate([
    { $sort: { createdAt: 1 } },
    { $group: { _id: { $ifNull: ['$parentId', { $toString: '$_id' }] }, first: { $first: '$$ROOT' }, last: { $last: '$$ROOT' } } },
    { $match: { 'first.isAdmin': false, 'last.isAdmin': false } },
    { $sort: { 'last.createdAt': 1 } },
    { $limit: 100 },
  ]).allowDiskUse(true);
  return rows.map((r) => ({
    id: String(r._id),
    courseSlug: r.first.courseSlug,
    lessonId: r.first.lessonId,
    userName: r.last.userName,
    text: r.last.text,
    waitingSince: new Date(r.last.createdAt).toISOString(),
  }));
}

export interface AtRiskStudent {
  id: string;
  name: string;
  email: string;
  phone?: string;
  days: number;
}

export async function getAtRiskStudents(inactiveDays = 14): Promise<AtRiskStudent[] | null> {
  if (!(await isCurrentUserAdmin())) return null;
  await connectToDatabase();
  const days = Math.min(Math.max(Math.floor(inactiveDays) || 14, 1), 365);
  const cutoff = new Date(Date.now() - days * DAY);
  const enrolled = await Enrollment.distinct('userId');
  const users = (await User.find({
    _id: { $in: enrolled },
    role: { $nin: ['manager', 'supervisor'] },
    email: { $ne: process.env.ADMIN_EMAIL?.toLowerCase().trim() },
    $or: [{ lastSeenAt: { $lt: cutoff } }, { lastSeenAt: null, createdAt: { $lt: cutoff } }],
  })
    .select('name email phone lastSeenAt createdAt')
    .sort({ lastSeenAt: 1 })
    .limit(200)
    .lean()) as unknown as { _id: unknown; name: string; email: string; phone?: string; lastSeenAt?: Date; createdAt: Date }[];
  return users.map((u) => ({
    id: String(u._id),
    name: u.name,
    email: u.email,
    phone: u.phone,
    days: Math.floor((Date.now() - new Date(u.lastSeenAt ?? u.createdAt).getTime()) / DAY),
  }));
}

export interface DropoffLesson {
  course: string;
  lesson: string;
  reached: number;
  stopped: number;
}

/** أين يتوقف الطلاب: آخر درس لمن لم يكمل الدورة ولم يشاهد منذ 7 أيام */
export async function getDropoffLessons(): Promise<DropoffLesson[] | null> {
  if (!(await isCurrentUserAdmin())) return null;
  await connectToDatabase();
  const cutoff = new Date(Date.now() - 7 * DAY);
  const [courses, stopped, reached] = await Promise.all([
    Course.find().select('title curriculum').lean() as unknown as Promise<
      { _id: unknown; title: string; curriculum?: { lessons?: { _id: string; title: string }[] }[] }[]
    >,
    Progress.aggregate([
      { $match: { completedAt: null, lastWatchedAt: { $lt: cutoff }, lastLessonId: { $ne: null } } },
      { $group: { _id: { c: '$courseId', l: '$lastLessonId' }, n: { $sum: 1 } } },
    ]),
    Progress.aggregate([
      { $unwind: '$watchedLessonIds' },
      { $group: { _id: { c: '$courseId', l: '$watchedLessonIds' }, n: { $sum: 1 } } },
    ]),
  ]);
  const count = (rows: { _id: { c: string; l: string }; n: number }[]) =>
    new Map(rows.map((r) => [`${r._id.c}:${r._id.l}`, r.n]));
  const s = count(stopped);
  const w = count(reached);
  return courses
    .flatMap((c) =>
      (c.curriculum ?? []).flatMap((sec) =>
        (sec.lessons ?? []).map((l) => {
          const key = `${String(c._id)}:${l._id}`;
          return { course: c.title, lesson: l.title, reached: w.get(key) ?? 0, stopped: s.get(key) ?? 0 };
        })
      )
    )
    .filter((r) => r.stopped > 0)
    .sort((a, b) => b.stopped - a.stopped)
    .slice(0, 30);
}

/** عرض أو مسح أجهزة حساب (للمدير). أجهزة المدير الرئيسي لا يراها غيره */
export async function manageDevices(email: string, reset = false) {
  if (!(await isCurrentUserAdmin())) return { error: 'غير مصرح' };
  const target = String(email).toLowerCase().trim();
  if (target === process.env.ADMIN_EMAIL?.toLowerCase().trim() && !(await isCurrentUserOwner())) {
    return { error: 'الحساب غير موجود' };
  }
  await connectToDatabase();
  if (reset) await User.updateOne({ email: target }, { $set: { devices: [], adminTrustedDevices: [] } });
  const user = (await User.findOne({ email: target }).select('devices').lean()) as {
    devices?: { label?: string; lastSeenAt: Date }[];
  } | null;
  if (!user) return { error: 'الحساب غير موجود' };
  return {
    max: MAX_DEVICES,
    devices: (user.devices ?? []).map((d) => ({ label: deviceName(d.label), lastSeen: new Date(d.lastSeenAt).toISOString() })),
  };
}

type StoredDevice = { id: string; label?: string; createdAt: Date; lastSeenAt: Date };

/** أجهزة الحساب الحالي فقط */
export async function getMyDevices() {
  const session = await auth();
  if (!session?.user?.id) return null;
  await connectToDatabase();
  const user = (await User.findById(session.user.id).select('devices').lean()) as { devices?: StoredDevice[] } | null;
  const current = session.user.impersonatedBy ? undefined : currentDeviceId();
  return {
    max: MAX_DEVICES,
    devices: (user?.devices ?? []).map((d) => ({
      name: deviceName(d.label),
      current: d.id === current,
      added: new Date(d.createdAt).toISOString(),
      lastSeen: new Date(d.lastSeenAt).toISOString(),
    })),
  };
}

/** كل الحسابات التي لها أجهزة مسجّلة (للمدير) */
export async function getAccountsDevices() {
  if (!(await isCurrentUserAdmin())) return null;
  await connectToDatabase();
  const filter: Record<string, unknown> = { 'devices.0': { $exists: true } };
  if (!(await isCurrentUserOwner())) filter.email = { $ne: process.env.ADMIN_EMAIL?.toLowerCase().trim() };
  const users = (await User.find(filter).select('name email devices').sort({ lastSeenAt: -1 }).limit(500).lean()) as unknown as {
    name: string;
    email: string;
    devices: StoredDevice[];
  }[];
  return users.map((u) => ({
    name: u.name,
    email: u.email,
    devices: u.devices.map((d) => ({ name: deviceName(d.label), lastSeen: new Date(d.lastSeenAt).toISOString() })),
  }));
}
