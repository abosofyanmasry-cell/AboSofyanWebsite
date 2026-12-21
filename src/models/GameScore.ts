import mongoose, { Schema, Document } from 'mongoose';

export interface IGameScore extends Document {
  gameId: string;
  userId: string;
  name: string;
  avatar?: string;
  best: number;
  lastScore: number;
  plays: number;
  /** عدد المراحل التي اجتازها اللاعب (المرحلة المفتوحة التالية = maxLevel + 1) */
  maxLevel: number;
  /** مجموع النجوم المكتسبة في أفضل أداء لكل مرحلة (اختياري للعرض) */
  stars: number[];
  updatedAt: Date;
}

const GameScoreSchema = new Schema<IGameScore>(
  {
    gameId: { type: String, required: true },
    userId: { type: String, required: true },
    name: { type: String, default: '' },
    avatar: { type: String },
    best: { type: Number, default: 0 },
    lastScore: { type: Number, default: 0 },
    plays: { type: Number, default: 0 },
    maxLevel: { type: Number, default: 0 },
    stars: { type: [Number], default: [] },
  },
  { timestamps: true }
);

GameScoreSchema.index({ gameId: 1, userId: 1 }, { unique: true });
GameScoreSchema.index({ gameId: 1, best: -1 });

export const GameScore =
  mongoose.models.GameScore ?? mongoose.model<IGameScore>('GameScore', GameScoreSchema);
