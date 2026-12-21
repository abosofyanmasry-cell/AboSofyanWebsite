'use server';

// ============================================================
// ملاحظات الطالب المرتبطة بدقيقة محددة في الفيديو (خاصة بصاحبها)
// ============================================================

import { auth } from '@/lib/auth';
import { connectToDatabase } from '@/lib/mongodb';
import { LessonNote } from '@/models/LessonNote';
import { Enrollment } from '@/models/Enrollment';
import { isCurrentUserStaff } from '@/actions/site-content';

export interface LessonNoteDTO {
  _id: string;
  lessonId: string;
  seconds: number | null;
  text: string;
  createdAt: string;
}

const MAX_NOTES_PER_COURSE = 500;
const MAX_NOTE_LENGTH = 1500;

type NoteDoc = {
  _id: unknown;
  lessonId: string;
  seconds?: number | null;
  text: string;
  createdAt: Date;
};

function toDTO(d: NoteDoc): LessonNoteDTO {
  return {
    _id: String(d._id),
    lessonId: d.lessonId,
    seconds: typeof d.seconds === 'number' ? d.seconds : null,
    text: d.text,
    createdAt: new Date(d.createdAt).toISOString(),
  };
}

/** كل ملاحظات الطالب في دورة (يُفلتر الدرس الحالي من المتصفح) مرتبة حسب الدرس ثم الدقيقة */
export async function getMyCourseNotes(courseId: string): Promise<LessonNoteDTO[]> {
  const session = await auth();
  if (!session?.user?.id) return [];
  try {
    await connectToDatabase();
    const docs = (await LessonNote.find({ userId: session.user.id, courseId })
      .sort({ lessonId: 1, seconds: 1, createdAt: 1 })
      .lean()) as unknown as NoteDoc[];
    return docs.map(toDTO);
  } catch (err) {
    console.error('[getMyCourseNotes] Error:', err);
    return [];
  }
}

export async function addLessonNote(
  courseId: string,
  lessonId: string,
  seconds: number | null,
  text: string
): Promise<{ success: boolean; error?: string; note?: LessonNoteDTO }> {
  const session = await auth();
  if (!session?.user?.id) return { success: false, error: 'يجب تسجيل الدخول أولاً' };

  const trimmed = (text || '').trim();
  if (!trimmed) return { success: false, error: 'اكتب ملاحظتك أولاً' };
  if (trimmed.length > MAX_NOTE_LENGTH) return { success: false, error: 'الملاحظة طويلة جدًا' };

  const sec =
    typeof seconds === 'number' && Number.isFinite(seconds) && seconds >= 0 && seconds <= 86400
      ? Math.floor(seconds)
      : null;

  try {
    await connectToDatabase();
    const userId = session.user.id;

    const enrolled = await Enrollment.exists({ userId, courseId });
    if (!enrolled && !(await isCurrentUserStaff())) {
      return { success: false, error: 'يجب التسجيل في الدورة أولاً' };
    }

    const count = await LessonNote.countDocuments({ userId, courseId });
    if (count >= MAX_NOTES_PER_COURSE) {
      return { success: false, error: 'وصلت للحد الأقصى من الملاحظات في هذه الدورة' };
    }

    const created = await LessonNote.create({ userId, courseId, lessonId, seconds: sec, text: trimmed });
    return { success: true, note: toDTO(created.toObject() as unknown as NoteDoc) };
  } catch (err) {
    console.error('[addLessonNote] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء حفظ الملاحظة' };
  }
}

export async function updateLessonNote(
  noteId: string,
  text: string
): Promise<{ success: boolean; error?: string; note?: LessonNoteDTO }> {
  const session = await auth();
  if (!session?.user?.id) return { success: false, error: 'يجب تسجيل الدخول أولاً' };

  const trimmed = (text || '').trim();
  if (!trimmed) return { success: false, error: 'الملاحظة لا يمكن أن تكون فارغة' };
  if (trimmed.length > MAX_NOTE_LENGTH) return { success: false, error: 'الملاحظة طويلة جدًا' };

  try {
    await connectToDatabase();
    const updated = (await LessonNote.findOneAndUpdate(
      { _id: noteId, userId: session.user.id },
      { $set: { text: trimmed } },
      { new: true }
    ).lean()) as unknown as NoteDoc | null;
    if (!updated) return { success: false, error: 'الملاحظة غير موجودة' };
    return { success: true, note: toDTO(updated) };
  } catch (err) {
    console.error('[updateLessonNote] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء تعديل الملاحظة' };
  }
}

export async function deleteLessonNote(noteId: string): Promise<{ success: boolean }> {
  const session = await auth();
  if (!session?.user?.id) return { success: false };
  try {
    await connectToDatabase();
    const res = await LessonNote.deleteOne({ _id: noteId, userId: session.user.id });
    return { success: res.deletedCount > 0 };
  } catch (err) {
    console.error('[deleteLessonNote] Error:', err);
    return { success: false };
  }
}
