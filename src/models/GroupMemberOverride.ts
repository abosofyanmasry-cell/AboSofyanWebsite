import mongoose, { Schema, Document } from 'mongoose';

// ============================================================
// GroupMemberOverride — تعديل يدوي من المدير على عضوية جروب دورة
//   removed: طالب مشترك في الدورة لكنه مُزال من جروبها
//   added:   طالب غير مشترك في الدورة لكنه مضاف لجروبها
// ============================================================

export interface IGroupMemberOverride extends Document {
  courseId: string;
  userId: string;
  mode: 'removed' | 'added';
  createdAt: Date;
}

const GroupMemberOverrideSchema = new Schema<IGroupMemberOverride>(
  {
    courseId: { type: String, required: true },
    userId: { type: String, required: true },
    mode: { type: String, enum: ['removed', 'added'], required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

GroupMemberOverrideSchema.index({ courseId: 1, userId: 1 }, { unique: true });
GroupMemberOverrideSchema.index({ userId: 1 });

export const GroupMemberOverride =
  mongoose.models.GroupMemberOverride ??
  mongoose.model<IGroupMemberOverride>('GroupMemberOverride', GroupMemberOverrideSchema);
