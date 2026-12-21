import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// ملف تشخيص مؤقت: احذفه بعد حل المشكلة.
export async function GET() {
  const env = {
    MONGODB_URI: !!process.env.MONGODB_URI,
    AUTH_SECRET: !!process.env.AUTH_SECRET,
    AUTH_URL: !!process.env.AUTH_URL,
    AUTH_GOOGLE_ID: !!process.env.AUTH_GOOGLE_ID,
    AUTH_GOOGLE_SECRET: !!process.env.AUTH_GOOGLE_SECRET,
    CLOUDINARY_CLOUD_NAME: !!process.env.CLOUDINARY_CLOUD_NAME,
    PAYMOB_SECRET_KEY: !!process.env.PAYMOB_SECRET_KEY,
    PAYMOB_HMAC_SECRET: !!process.env.PAYMOB_HMAC_SECRET,
  };

  try {
    const { connectToDatabase } = await import('@/lib/mongodb');
    const mongoose = await connectToDatabase();
    return NextResponse.json({
      ok: true,
      db: mongoose.connection.name,
      readyState: mongoose.connection.readyState,
      env,
    });
  } catch (err) {
    const e = err as Error;
    const safe = String(e.message || '').replace(/mongodb(\+srv)?:\/\/[^@\s]*@/g, 'mongodb://***@');
    return NextResponse.json(
      { ok: false, errorName: e.name, errorMessage: safe.slice(0, 400), env },
      { status: 500 }
    );
  }
}
