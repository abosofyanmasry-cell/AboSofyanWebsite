// ============================================================
// Mock API Route — Testimonials
// GET /api/testimonials
// ============================================================

import { getTestimonials } from '@/lib/mock-data';

export async function GET() {
  try {
    const testimonials = await getTestimonials();
    return Response.json(testimonials);
  } catch (error) {
    console.error('GET /api/testimonials error:', error);
    return Response.json(
      { error: 'Failed to fetch testimonials' },
      { status: 500 }
    );
  }
}
