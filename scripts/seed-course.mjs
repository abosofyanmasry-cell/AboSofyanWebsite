/**
 * سكريبت سريع لإضافة/تحديث دورة واحدة (أو أكثر) في قاعدة البيانات
 * من ملف JSON، دون الحاجة لاستخدام لوحة التحكم يدويًا.
 *
 * الاستخدام:
 *   1. تأكد أن ملف .env.local يحتوي على MONGODB_URI
 *   2. من جذر المشروع نفّذ:
 *        node --env-file=.env.local scripts/seed-course.mjs
 *      (إذا كان إصدار Node لديك أقدم من 20 وما يدعم --env-file، ثبّت dotenv
 *       ثم شغّل: node -r dotenv/config scripts/seed-course.mjs dotenv_config_path=.env.local)
 *
 * الملف المصدر الافتراضي: data-import/courses.json
 * (مصفوفة تحتوي على دورة واحدة أو أكثر بنفس بنية نموذج Course)
 */

import mongoose from 'mongoose';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SOURCE_FILE = path.join(__dirname, '..', 'data-import', 'courses.json');

const LessonSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    title: { type: String, required: true },
    duration: { type: String, required: true },
    isPreview: { type: Boolean, default: false },
    order: { type: Number, required: true },
    videoUrl: { type: String },
    resources: {
      type: [{ title: { type: String, required: true }, url: { type: String, required: true } }],
      default: [],
    },
  },
  { _id: false }
);

const CurriculumSectionSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    title: { type: String, required: true },
    order: { type: Number, required: true },
    lessons: { type: [LessonSchema], default: [] },
  },
  { _id: false }
);

const CourseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, required: true },
    type: { type: String, enum: ['course', 'bundle'], default: 'course' },
    price: { type: Number, required: true },
    originalPrice: { type: Number },
    thumbnail: { type: String, default: '' },
    promoVideoUrl: { type: String },
    categories: { type: [String], default: [] },
    instructor: {
      name: { type: String, required: true },
      title: { type: String },
      avatar: { type: String },
    },
    curriculum: { type: [CurriculumSectionSchema], default: [] },
    rating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    studentCount: { type: Number, default: 0 },
    duration: { type: String, default: '' },
    badge: { type: String, enum: ['new', 'popular', 'trending', 'sale'] },
    learnings: { type: [String], default: [] },
    prerequisites: { type: [String], default: [] },
    targetAudience: { type: [String], default: [] },
    showReviews: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const Course = mongoose.models.Course ?? mongoose.model('Course', CourseSchema);

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('❌ متغير البيئة MONGODB_URI غير موجود. تأكد من ملف .env.local');
    process.exit(1);
  }

  const raw = await readFile(SOURCE_FILE, 'utf8');
  const courses = JSON.parse(raw);
  const list = Array.isArray(courses) ? courses : [courses];

  console.log(`🔌 الاتصال بقاعدة البيانات...`);
  await mongoose.connect(uri);

  for (const c of list) {
    const { _id, createdAt, updatedAt, ...data } = c; // eslint-disable-line no-unused-vars
    const result = await Course.findOneAndUpdate(
      { slug: data.slug },
      { $set: data },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    console.log(`✅ تم حفظ الدورة: "${result.title}" (slug: ${result.slug})`);
  }

  await mongoose.disconnect();
  console.log('🎉 انتهى الاستيراد بنجاح');
}

main().catch((err) => {
  console.error('❌ حدث خطأ أثناء الاستيراد:', err);
  process.exit(1);
});
