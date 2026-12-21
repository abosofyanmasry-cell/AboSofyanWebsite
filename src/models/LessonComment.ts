import mongoose, { Schema, Document } from 'mongoose';

export interface ILessonComment extends Document {
  courseId: string;
  courseSlug: string;
  lessonId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  text: string;
  /** لو الرد ده من المدير/المشرف */
  isAdmin: boolean;
  /** لدعم الردود على تعليق موجود (نظام تعليقات متداخل بمستوى واحد) */
  parentId?: string;
  /** معرّفات المستخدمين (مدراء/مشرفين أو طلاب) اللي أعجبوا بالتعليق */
  likes: string[];
  /** سؤال مثبّت من المدرب لأنه مفيد لباقي الطلاب (للأسئلة الرئيسية فقط) */
  pinned: boolean;
  pinnedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const LessonCommentSchema = new Schema<ILessonComment>(
  {
    courseId: { type: String, required: true, index: true },
    courseSlug: { type: String, required: true },
    lessonId: { type: String, required: true, index: true },
    userId: { type: String, required: true },
    userName: { type: String, required: true },
    userAvatar: { type: String },
    text: { type: String, required: true, trim: true },
    isAdmin: { type: Boolean, default: false },
    parentId: { type: String },
    likes: { type: [String], default: [] },
    pinned: { type: Boolean, default: false },
    pinnedAt: { type: Date },
  },
  { timestamps: true }
);

LessonCommentSchema.index({ courseId: 1, lessonId: 1, createdAt: -1 });

export const LessonComment =
  mongoose.models.LessonComment ??
  mongoose.model<ILessonComment>('LessonComment', LessonCommentSchema);
