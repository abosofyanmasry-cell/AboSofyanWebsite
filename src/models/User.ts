import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  name: string;
  email: string;
  password?: string;
  phone?: string;
  avatar?: string;
  provider?: string;
  /**
   * 'user' = طالب عادي. 'manager' = مدير إضافي له نفس صلاحيات المدير الرئيسي
   * (صاحب ADMIN_EMAIL) لكنه لا يظهر ولا يعرف بوجود المدير الرئيسي أو غيره
   * من المدراء — فقط المدير الرئيسي هو من يرى ويدير قائمة المدراء.
   * 'supervisor' = مشرف تعليقات: يضيفه أي مدير (أو المدير الرئيسي)، ويشترك في
   * رؤيته كل المدراء. المشرف يتلقى إشعارات بكل تعليق على أي دورة، ويقدر يحذف
   * التعليقات أو يعجب بها، لكن ليس له صلاحيات المدير الكاملة في باقي اللوحة.
   */
  role: 'user' | 'manager' | 'supervisor';
  /**
   * كود دائم لـ"سجل المهارات الحي" الخاص بالطالب — يُنشأ مرة واحدة فقط لكل مستخدم.
   * الرابط العام /skill-record/[code] يعرض دائمًا أحدث إنجازاته (كل الدورات
   * المكتملة، النقاط، المستوى) لحظيًا دون الحاجة لإصدار شهادة جديدة لكل دورة.
   */
  skillRecordCode?: string;
  /**
   * آخر لحظة كان فيها المستخدم فعليًا على الموقع (تُحدَّث تلقائيًا بنبضات
   * دورية من المتصفح + عند إغلاق الصفحة/مغادرتها)، فتعكس "آخر ظهور" حقيقي
   * وليس وقت تسجيل الدخول فقط.
   */
  lastSeenAt?: Date;
  adminTrustedDevices?: string[];
  adminRememberBlocked?: boolean;
  devices?: { id: string; label?: string; createdAt: Date; lastSeenAt: Date }[];
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String },
    phone: { type: String, trim: true },
    avatar: { type: String, trim: true },
    provider: { type: String, trim: true, default: 'credentials' },
    role: { type: String, enum: ['user', 'manager', 'supervisor'], default: 'user' },
    skillRecordCode: { type: String, trim: true },
    lastSeenAt: { type: Date },
    adminTrustedDevices: { type: [String], default: [] },
    adminRememberBlocked: { type: Boolean, default: false },
    devices: {
      type: [{ _id: false, id: String, label: String, createdAt: Date, lastSeenAt: Date }],
      default: [],
    },
  },
  { timestamps: true }
);

UserSchema.index({ skillRecordCode: 1 }, { unique: true, sparse: true });
// أداء: فحص الصلاحيات والبحث عن المدراء/المشرفين (role)، وترتيب/إحصاءات آخر ظهور وتاريخ التسجيل
UserSchema.index({ role: 1 });
UserSchema.index({ createdAt: -1 });
UserSchema.index({ lastSeenAt: -1 });

export const User = mongoose.models.User ?? mongoose.model<IUser>('User', UserSchema);
