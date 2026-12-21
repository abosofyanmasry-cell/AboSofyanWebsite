import mongoose, { Schema, Document } from 'mongoose';

// ============================================================
// صلاحية الوصول للعبة — قائمة الطلاب المسموح لهم (grants). كل المدراء لهم نفس الصلاحيات.
// الحقل showToManagers قديم ولم يعد مستخدمًا (اللعبة ظاهرة لكل المدراء دائمًا).
// الحقلان mode و allowedUserIds قديمان (من النسخة السابقة التي كانت تفتح اللعبة للطلاب)
// ولم يعودا مستخدمين — تُركا في النموذج فقط حتى لا تتأثر المستندات القديمة في القاعدة.
// ============================================================

export interface IGameAccess extends Document {
  gameId: string;
  /** @deprecated لم يعد مستخدمًا — اللعبة ظاهرة لكل المدراء */
  showToManagers?: boolean;
  /** الطلاب المسموح لهم باللعب: userId + من أضافهم (by) + هل أضافهم المدير الرئيسي */
  grants?: { userId: string; by: string; byOwner: boolean }[];
  /** @deprecated لم يعد مستخدمًا — الطلاب لا يصلون للألعاب */
  mode?: 'off' | 'all' | 'selected';
  /** @deprecated لم يعد مستخدمًا */
  allowedUserIds?: string[];
  createdAt: Date;
  updatedAt: Date;
}

const GameAccessSchema = new Schema<IGameAccess>(
  {
    gameId: { type: String, required: true, unique: true, trim: true },
    showToManagers: { type: Boolean, default: false },
    grants: {
      type: [
        {
          _id: false,
          userId: { type: String, required: true },
          by: { type: String, required: true },
          byOwner: { type: Boolean, default: false },
        },
      ],
      default: [],
    },
    mode: { type: String, enum: ['off', 'all', 'selected'], default: 'off' },
    allowedUserIds: { type: [String], default: [] },
  },
  { timestamps: true }
);

export const GameAccess =
  mongoose.models.GameAccess ?? mongoose.model<IGameAccess>('GameAccess', GameAccessSchema);
