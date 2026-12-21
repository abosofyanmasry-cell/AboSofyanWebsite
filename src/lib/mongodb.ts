import mongoose from 'mongoose';
import dns from 'dns';

// على Vercel لا حاجة لفرض DNS خارجي (يبطّئ/يعطّل أحيانًا)؛ نُبقيه محليًا كما كان
if (!process.env.VERCEL) {
  dns.setServers(['8.8.8.8', '8.8.4.4']);
}

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error('Please define the MONGODB_URI environment variable');
}

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var __mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = global.__mongooseCache ?? { conn: null, promise: null };

if (!global.__mongooseCache) {
  global.__mongooseCache = cached;
}

// ─────────────────────────────────────────────────────────────
// تحسينات الأداء (بيئة Serverless مثل Vercel):
//  • autoIndex/autoCreate: Mongoose بيحاول بناء كل الفهارس (~35 أمر) عند أول استخدام لكل
//    موديل في كل "تشغيل بارد" للسيرفر — وده بيبطّئ أول طلب بعد أي خمول. في الإنتاج نوقفه،
//    والفهارس تُدار من لوحة المدير ← «مساحة التخزين» ← «إنشاء الفهارس الناقصة».
//    لو عايز ترجّع السلوك القديم ضع MONGODB_AUTO_INDEX=true في متغيرات البيئة.
//  • minPoolSize: يُبقي اتصالين جاهزين فلا ننتظر فتح اتصال جديد مع كل طلب.
//  • maxIdleTimeMS: يغلق الاتصالات الخاملة حتى لا نستنزف حد اتصالات Atlas المجاني.
//  • (تم إيقاف compressors/zlib: يستهلك CPU مع كل استعلام ولا فائدة منه على Atlas المجاني.)
//  • socketTimeoutMS: لا ينتظر استعلامًا معلّقًا للأبد.
// ─────────────────────────────────────────────────────────────
const isProd = process.env.NODE_ENV === 'production';
const AUTO_INDEX = process.env.MONGODB_AUTO_INDEX === 'true' || !isProd;

export async function connectToDatabase() {
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI!, {
      bufferCommands: false,
      autoIndex: AUTO_INDEX,
      autoCreate: AUTO_INDEX,
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      maxPoolSize: 10,
      minPoolSize: 1,
      maxIdleTimeMS: 60000,
    });
  }

  try {
    cached.conn = await cached.promise;
    return cached.conn;
  } catch (err) {
    cached.promise = null;
    throw err;
  }
}
