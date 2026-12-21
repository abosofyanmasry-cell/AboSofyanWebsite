import { NextResponse } from 'next/server';
import { getMaintenance } from '@/lib/maintenance';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** حالة الصيانة للـ middleware (عام وغير حساس). عند أي خطأ نُرجع enabled=false حتى لا يتعطل الموقع. */
export async function GET() {
  try {
    const s = await getMaintenance();
    return NextResponse.json({ enabled: s.enabled }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ enabled: false }, { headers: { 'Cache-Control': 'no-store' } });
  }
}
