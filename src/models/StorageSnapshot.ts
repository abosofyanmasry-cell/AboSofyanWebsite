import mongoose, { Schema, Document } from 'mongoose';

/**
 * لقطة يومية لحجم قاعدة البيانات — تُستخدم فقط لرسم منحنى «نمو التخزين» في
 * لوحة المدير ← مساحة التخزين. تُسجَّل لقطة واحدة كحد أقصى لكل يوم (upsert)،
 * وتُحذف تلقائيًا بعد 400 يوم (TTL) فلا تتضخم أبدًا.
 */
export interface IStorageSnapshot extends Document {
  /** YYYY-MM-DD */
  date: string;
  dataSize: number;
  storageSize: number;
  indexSize: number;
  objects: number;
  /** الحجم لكل مجموعة (بالبايت) لعرض أكثر المجموعات نموًا */
  collections: { name: string; size: number; count: number }[];
  createdAt: Date;
}

const StorageSnapshotSchema = new Schema<IStorageSnapshot>(
  {
    date: { type: String, required: true, unique: true },
    dataSize: { type: Number, default: 0 },
    storageSize: { type: Number, default: 0 },
    indexSize: { type: Number, default: 0 },
    objects: { type: Number, default: 0 },
    collections: {
      type: [new Schema({ name: String, size: Number, count: Number }, { _id: false })],
      default: [],
    },
    createdAt: { type: Date, default: () => new Date(), expires: 60 * 60 * 24 * 400 },
  },
  { timestamps: false }
);

export const StorageSnapshot =
  mongoose.models.StorageSnapshot ??
  mongoose.model<IStorageSnapshot>('StorageSnapshot', StorageSnapshotSchema);
