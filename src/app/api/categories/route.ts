// ============================================================
// Mock API Route — Categories
// GET /api/categories
// ============================================================

import { NextRequest } from 'next/server';
import { getCategories } from '@/lib/mock-data';

export async function GET(_request: NextRequest) {
  try {
    const categories = await getCategories();
    return Response.json(categories);
  } catch (error) {
    console.error('GET /api/categories error:', error);
    return Response.json(
      { error: 'Failed to fetch categories' },
      { status: 500 }
    );
  }
}
