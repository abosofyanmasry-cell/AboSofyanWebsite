// ============================================================
// Mock API Route — Consultation Plans
// GET /api/consultation-plans
// ============================================================

import { getConsultationPlans } from '@/lib/mock-data';

export async function GET() {
  try {
    const plans = await getConsultationPlans();
    return Response.json(plans);
  } catch (error) {
    console.error('GET /api/consultation-plans error:', error);
    return Response.json(
      { error: 'Failed to fetch consultation plans' },
      { status: 500 }
    );
  }
}
