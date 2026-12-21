// ============================================================
// Mock API Route — Courses
// GET /api/courses?type=course|bundle|all&categories=slug1,slug2&sort=newest
// ============================================================

import { NextRequest } from 'next/server';
import { getCourses } from '@/lib/mock-data';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  const type =
    (searchParams.get('type') as 'course' | 'bundle' | 'all') || 'all';
  const categories = searchParams.get('categories')
    ? searchParams.get('categories')!.split(',')
    : undefined;
  const sort =
    (searchParams.get('sort') as 'newest' | 'oldest' | 'title-asc' | 'title-desc') ||
    'newest';

  try {
    const courses = await getCourses({ type, categories, sort });
    return Response.json(courses);
  } catch (error) {
    console.error('GET /api/courses error:', error);
    return Response.json(
      { error: 'Failed to fetch courses' },
      { status: 500 }
    );
  }
}
