'use server';

// ============================================================
// إجراءات الألعاب (لوحة التحكم فقط).
//
// قواعد الوصول:
//   • كل المدراء (الرئيسي والإضافيون) لهم نفس الصلاحيات: يلعبون دائمًا ويديرون الطلاب المسموح لهم
//     ويرون لوحة الصدارة الكاملة.
//   • الطالب: يلعب فقط لو أضافه أحد المدراء.
//   • أي شخص آخر (مشرف تعليقات/زائر): لا وصول إطلاقًا.
// ============================================================

import { auth } from '@/lib/auth';
import { connectToDatabase } from '@/lib/mongodb';
import { isCurrentUserAdmin } from '@/actions/site-content';
import { GameAccess } from '@/models/GameAccess';
import { GameScore } from '@/models/GameScore';
import { Enrollment } from '@/models/Enrollment';
import { Course } from '@/models/Course';
import { User } from '@/models/User';
import mongoose from 'mongoose';
import { GAMES, GAME_IDS, isGameId, type GameDef, type GameId } from '@/lib/games';

// ─── أنواع ────────────────────────────────────────────────────
export interface GamesHub {
  games: GameDef[];
}

export interface GameLeaderRow {
  userId: string;
  name: string;
  avatar?: string;
  best: number;
  plays: number;
  /** عدد المراحل المجتازة */
  level: number;
  rank: number;
}

export interface GameLeaderboard {
  rows: GameLeaderRow[];
  myBest: number;
  /** عدد المراحل التي اجتزتها (المفتوحة = myMaxLevel + 1) */
  myMaxLevel: number;
  /** نجوم كل مرحلة (فهرس 0 = المرحلة 1) */
  myStars: number[];
  /** true = لوحة صدارة كاملة (المدراء)، false = سجلّك الشخصي فقط (الطلاب) */
  full: boolean;
}

type Result = { success: boolean; error?: string };

interface Viewer {
  userId: string;
  name: string;
  avatar?: string;
  isAdmin: boolean;
}

// ─── مساعدات داخلية ───────────────────────────────────────────
async function getViewer(): Promise<Viewer | null> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;
  const isAdmin = await isCurrentUserAdmin();
  return {
    userId,
    name: session?.user?.name || 'لاعب',
    avatar: session?.user?.avatar || session?.user?.image || undefined,
    isAdmin,
  };
}

interface AccessDoc {
  grants: { userId: string; by: string; byOwner: boolean }[];
}

async function getAccessDoc(gameId: string): Promise<AccessDoc> {
  const doc = (await GameAccess.findOne({ gameId }).lean()) as Partial<AccessDoc> | null;
  return { grants: doc?.grants ?? [] };
}

/** أي مدير: دائمًا. طالب: لو أضافه أحد المدراء. */
async function canPlay(gameId: string, viewer: Viewer | null): Promise<boolean> {
  if (!viewer) return false;
  if (viewer.isAdmin) return true;
  const doc = await getAccessDoc(gameId);
  return doc.grants.some((g) => g.userId === viewer.userId);
}

// ─── الوصول ───────────────────────────────────────────────────
export async function getMyGameAccess(gameId: string): Promise<{ allowed: boolean; isAdmin: boolean }> {
  try {
    if (!isGameId(gameId)) return { allowed: false, isAdmin: false };
    const viewer = await getViewer();
    if (!viewer) return { allowed: false, isAdmin: false };
    await connectToDatabase();
    return { allowed: await canPlay(gameId, viewer), isAdmin: viewer.isAdmin };
  } catch (err) {
    console.error('[getMyGameAccess]', err);
    return { allowed: false, isAdmin: false };
  }
}

/** الألعاب المتاحة للمستخدم الحالي (مدير أو طالب مسموح له) */
export async function getMyAccessibleGames(): Promise<GameId[]> {
  try {
    const viewer = await getViewer();
    if (!viewer) return [];
    await connectToDatabase();
    const checks = await Promise.all(GAME_IDS.map((id) => canPlay(id, viewer)));
    return GAME_IDS.filter((_, i) => checks[i]);
  } catch (err) {
    console.error('[getMyAccessibleGames]', err);
    return [];
  }
}

/** رابط صفحة الألعاب المناسب للمستخدم (للهيدر): لوحة التحكم للمدراء، لوحة الطالب للطلاب — أو null */
export async function getGamesEntry(): Promise<{ href: string } | null> {
  try {
    const viewer = await getViewer();
    if (!viewer) return null;
    await connectToDatabase();
    const checks = await Promise.all(GAME_IDS.map((id) => canPlay(id, viewer)));
    if (!checks.some(Boolean)) return null;
    return { href: viewer.isAdmin ? '/admin/games' : '/dashboard/games' };
  } catch (err) {
    console.error('[getGamesEntry]', err);
    return null;
  }
}

/** صفحة «ألعاب» في لوحة التحكم: كل الألعاب لأي مدير */
export async function getGamesHub(): Promise<GamesHub> {
  try {
    const viewer = await getViewer();
    if (!viewer || !viewer.isAdmin) return { games: [] };
    return { games: [...GAMES] };
  } catch (err) {
    console.error('[getGamesHub]', err);
    return { games: [] };
  }
}

// ─── إدارة الطلاب المسموح لهم (كل المدراء بنفس الصلاحيات) ──────
export interface GameUserLite {
  id: string;
  name: string;
  email: string;
  avatar?: string;
}
export interface GameStudentRow extends GameUserLite {
}
export interface GameCourseLite {
  id: string;
  title: string;
  students: number;
}

const MAX_GRANTS = 5000;

async function requireGameManager(gameId: string): Promise<Viewer | null> {
  if (!isGameId(gameId)) return null;
  const viewer = await getViewer();
  if (!viewer || !viewer.isAdmin) return null;
  await connectToDatabase();
  return (await canPlay(gameId, viewer)) ? viewer : null;
}

type LeanUser = { _id: { toString(): string }; name: string; email: string; avatar?: string };

async function resolveUsers(ids: string[]): Promise<GameUserLite[]> {
  const valid = ids.filter((id) => mongoose.isValidObjectId(id));
  if (valid.length === 0) return [];
  const users = (await User.find({ _id: { $in: valid } }).select('name email avatar').lean()) as unknown as LeanUser[];
  return users.map((u) => ({ id: u._id.toString(), name: u.name, email: u.email, avatar: u.avatar }));
}

/** منح الوصول لمجموعة مستخدمين (يتجاوز من أضفتهم سابقًا). يرجع عدد من أُضيفوا فعلًا. */
async function grantMany(gameId: string, viewer: Viewer, userIds: string[]): Promise<number> {
  const doc = await getAccessDoc(gameId);
  const existing = new Set(doc.grants.map((g) => g.userId));
  const fresh = Array.from(new Set(userIds)).filter((id) => !existing.has(id));
  if (fresh.length === 0) return 0;
  if (doc.grants.length + fresh.length > MAX_GRANTS) throw new Error('limit');
  await GameAccess.updateOne(
    { gameId },
    { $push: { grants: { $each: fresh.map((userId) => ({ userId, by: viewer.userId, byOwner: true })) } } },
    { upsert: true }
  );
  return fresh.length;
}

/** الطلاب المسموح لهم: كل المدراء يرون الكل */
export async function getGameStudents(gameId: string): Promise<GameStudentRow[]> {
  try {
    const viewer = await requireGameManager(gameId);
    if (!viewer) return [];
    const { grants } = await getAccessDoc(gameId);
    const ids = Array.from(new Set(grants.map((g) => g.userId)));
    const users = await resolveUsers(ids);
    return users
      .sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  } catch (err) {
    console.error('[getGameStudents]', err);
    return [];
  }
}

export async function searchStudentsForGame(query: string, gameId: string = 'sales-manager'): Promise<GameUserLite[]> {
  try {
    const viewer = await requireGameManager(gameId);
    if (!viewer) return [];
    const q = query.trim();
    if (q.length < 2) return [];
    const safe = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const rx = new RegExp(safe, 'i');
    const users = (await User.find({ $or: [{ name: rx }, { email: rx }, { phone: rx }] })
      .select('name email avatar')
      .limit(12)
      .lean()) as unknown as LeanUser[];
    return users.map((u) => ({ id: u._id.toString(), name: u.name, email: u.email, avatar: u.avatar }));
  } catch (err) {
    console.error('[searchStudentsForGame]', err);
    return [];
  }
}

export async function addGameStudent(gameId: string, userId: string): Promise<Result> {
  try {
    const viewer = await requireGameManager(gameId);
    if (!viewer) return { success: false, error: 'غير مصرح لك' };
    if (!mongoose.isValidObjectId(userId)) return { success: false, error: 'مستخدم غير صالح' };
    await grantMany(gameId, viewer, [userId]);
    return { success: true };
  } catch (err) {
    console.error('[addGameStudent]', err);
    return { success: false, error: 'تعذّرت الإضافة' };
  }
}

export async function removeGameStudent(gameId: string, userId: string): Promise<Result> {
  try {
    const viewer = await requireGameManager(gameId);
    if (!viewer) return { success: false, error: 'غير مصرح لك' };
    // أي مدير يزيل أي إذن
    await GameAccess.updateOne({ gameId }, { $pull: { grants: { userId } } });
    return { success: true };
  } catch (err) {
    console.error('[removeGameStudent]', err);
    return { success: false, error: 'تعذّرت الإزالة' };
  }
}

/** إزالة كل الطلاب المسموح لهم */
export async function clearGameStudents(gameId: string): Promise<Result> {
  try {
    const viewer = await requireGameManager(gameId);
    if (!viewer) return { success: false, error: 'غير مصرح لك' };
    await GameAccess.updateOne({ gameId }, { $set: { grants: [] } });
    return { success: true };
  } catch (err) {
    console.error('[clearGameStudents]', err);
    return { success: false, error: 'تعذّرت الإزالة' };
  }
}

/** الدورات مع عدد طلاب كل دورة (لاختيار دورة وإضافة كل طلابها) */
export async function listGameCourses(gameId: string = 'sales-manager'): Promise<GameCourseLite[]> {
  try {
    const viewer = await requireGameManager(gameId);
    if (!viewer) return [];
    const [courses, counts] = await Promise.all([
      Course.find({}).select('title').lean() as unknown as Promise<{ _id: { toString(): string }; title: string }[]>,
      Enrollment.aggregate([{ $group: { _id: '$courseId', n: { $sum: 1 } } }]) as Promise<{ _id: string; n: number }[]>,
    ]);
    const byId = new Map(counts.map((c) => [String(c._id), c.n]));
    return courses
      .map((c) => ({ id: c._id.toString(), title: c.title, students: byId.get(c._id.toString()) ?? 0 }))
      .sort((a, b) => a.title.localeCompare(b.title, 'ar'));
  } catch (err) {
    console.error('[listGameCourses]', err);
    return [];
  }
}

/** إضافة كل طلاب دورة دفعة واحدة */
export async function addCourseStudents(gameId: string, courseId: string): Promise<Result & { added?: number; total?: number }> {
  try {
    const viewer = await requireGameManager(gameId);
    if (!viewer) return { success: false, error: 'غير مصرح لك' };
    const enrolls = (await Enrollment.find({ courseId: String(courseId) }).select('userId').lean()) as unknown as { userId: string }[];
    const ids = Array.from(new Set(enrolls.map((e) => e.userId)));
    if (ids.length === 0) return { success: false, error: 'مفيش طلاب مسجّلين في الدورة دي' };
    // نتأكد إن المستخدمين لسه موجودين (تجنّب سجلات يتيمة)
    const existing = await resolveUsers(ids);
    const added = await grantMany(gameId, viewer, existing.map((u) => u.id));
    return { success: true, added, total: existing.length };
  } catch (err) {
    console.error('[addCourseStudents]', err);
    return { success: false, error: (err as Error)?.message === 'limit' ? 'تجاوزت الحد الأقصى للمسموح لهم' : 'تعذّرت إضافة طلاب الدورة' };
  }
}

// ─── التقدّم والنتائج ─────────────────────────────────────────
const MAX_SCORE = 200_000;
const MAX_LEVELS = 100;

/** حفظ التقدّم عند اجتياز مرحلة (لا يزيد عدد المرّات التي لُعبت فيها اللعبة) */
export async function saveGameProgress(gameId: string, level: number, stars: number): Promise<Result> {
  try {
    if (!isGameId(gameId)) return { success: false, error: 'لعبة غير معروفة' };
    const viewer = await getViewer();
    if (!viewer) return { success: false, error: 'سجّل الدخول أولًا' };
    if (!Number.isInteger(level) || level < 1 || level > MAX_LEVELS) return { success: false, error: 'مرحلة غير صالحة' };
    const st = Math.max(1, Math.min(3, Math.round(stars) || 1));
    await connectToDatabase();
    if (!(await canPlay(gameId, viewer))) return { success: false, error: 'اللعبة غير متاحة لك' };

    const existing = (await GameScore.findOne({ gameId, userId: viewer.userId }).lean()) as
      | { maxLevel?: number; stars?: number[] }
      | null;
    const stars2 = [...(existing?.stars ?? [])];
    while (stars2.length < level) stars2.push(0);
    stars2[level - 1] = Math.max(stars2[level - 1] ?? 0, st);

    await GameScore.updateOne(
      { gameId, userId: viewer.userId },
      {
        $set: { stars: stars2, name: viewer.name, avatar: viewer.avatar },
        $max: { maxLevel: level },
      },
      { upsert: true }
    );
    return { success: true };
  } catch (err) {
    console.error('[saveGameProgress]', err);
    return { success: false, error: 'تعذّر حفظ التقدّم' };
  }
}

/** حفظ نتيجة الجولة كاملة (عند انتهاء اللعبة أو إتمام كل المراحل) */
export async function submitGameScore(
  gameId: string,
  score: number,
  levelsCleared = 0,
  /** false = حفظ تقدّم وسط الجولة (لا يزيد عدّاد مرّات اللعب) */
  countPlay = true
): Promise<{ success: boolean; best?: number; isNewBest?: boolean; error?: string }> {
  try {
    if (!isGameId(gameId)) return { success: false, error: 'لعبة غير معروفة' };
    const viewer = await getViewer();
    if (!viewer) return { success: false, error: 'سجّل الدخول أولًا' };
    if (!Number.isFinite(score) || score < 0 || score > MAX_SCORE) {
      return { success: false, error: 'نتيجة غير صالحة' };
    }
    const lv = Number.isFinite(levelsCleared) ? Math.max(0, Math.min(MAX_LEVELS, Math.round(levelsCleared))) : 0;
    await connectToDatabase();
    if (!(await canPlay(gameId, viewer))) return { success: false, error: 'اللعبة غير متاحة لك' };

    const value = Math.round(score);
    const existing = (await GameScore.findOne({ gameId, userId: viewer.userId }).lean()) as { best?: number } | null;
    const prevBest = existing?.best ?? 0;
    const best = Math.max(prevBest, value);

    await GameScore.updateOne(
      { gameId, userId: viewer.userId },
      {
        $set: { best, lastScore: value, name: viewer.name, avatar: viewer.avatar },
        $max: { maxLevel: lv },
        ...(countPlay ? { $inc: { plays: 1 } } : {}),
      },
      { upsert: true }
    );
    return { success: true, best, isNewBest: value > prevBest };
  } catch (err) {
    console.error('[submitGameScore]', err);
    return { success: false, error: 'تعذّر حفظ النتيجة' };
  }
}

export async function getGameLeaderboard(gameId: string): Promise<GameLeaderboard> {
  const empty: GameLeaderboard = { rows: [], myBest: 0, myMaxLevel: 0, myStars: [], full: false };
  try {
    if (!isGameId(gameId)) return empty;
    const viewer = await getViewer();
    if (!viewer) return empty;
    await connectToDatabase();
    if (!(await canPlay(gameId, viewer))) return empty;

    const mine = (await GameScore.findOne({ gameId, userId: viewer.userId }).lean()) as
      | { best?: number; plays?: number; maxLevel?: number; stars?: number[] }
      | null;
    const base = {
      myBest: mine?.best ?? 0,
      myMaxLevel: mine?.maxLevel ?? 0,
      myStars: mine?.stars ?? [],
    };

    // الطلاب: سجلّهم الشخصي فقط
    if (!viewer.isAdmin) {
      const rows: GameLeaderRow[] =
        mine && (mine.best ?? 0) > 0
          ? [
              {
                userId: viewer.userId,
                name: viewer.name,
                avatar: viewer.avatar,
                best: mine.best ?? 0,
                plays: mine.plays ?? 0,
                level: mine.maxLevel ?? 0,
                rank: 1,
              },
            ]
          : [];
      return { ...base, rows, full: false };
    }

    const docs = (await GameScore.find({ gameId, best: { $gt: 0 } })
      .sort({ best: -1, updatedAt: 1 })
      .limit(10)
      .lean()) as unknown as {
      userId: string;
      name: string;
      avatar?: string;
      best: number;
      plays: number;
      maxLevel?: number;
    }[];

    return {
      ...base,
      full: true,
      rows: docs.map((d, i) => ({
        userId: d.userId,
        name: d.name,
        avatar: d.avatar,
        best: d.best,
        plays: d.plays,
        level: d.maxLevel ?? 0,
        rank: i + 1,
      })),
    };
  } catch (err) {
    console.error('[getGameLeaderboard]', err);
    return empty;
  }
}
