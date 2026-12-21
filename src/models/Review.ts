import mongoose, { Schema, Document } from 'mongoose';

export interface IReview extends Document {
  courseId: string;
  courseSlug: string;
  userId: string;
  name: string;
  rating: number;
  text: string;
  /** Admin can hide a review from the course page without deleting it */
  approved: boolean;
  /** Admin can feature a review on the homepage */
  showOnHomepage: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ReviewSchema = new Schema<IReview>(
  {
    courseId: { type: String, required: true },
    courseSlug: { type: String, required: true },
    userId: { type: String, required: true },
    name: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    text: { type: String, required: true, trim: true },
    approved: { type: Boolean, default: true },
    showOnHomepage: { type: Boolean, default: false },
  },
  { timestamps: true }
);

ReviewSchema.index({ courseId: 1, userId: 1 }, { unique: true });

export const Review = mongoose.models.Review ?? mongoose.model<IReview>('Review', ReviewSchema);
