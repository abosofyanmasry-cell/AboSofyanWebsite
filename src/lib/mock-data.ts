'use server';

// ============================================================
// Mock API Helper Functions — MongoDB first, JSON fallback
// ============================================================
// These functions first try to read from MongoDB (via server actions).
// If MongoDB returns no data or fails, they fall back to local JSON files.
//
// Marked 'use server' (Server Actions) because some of these — getCourses,
// getCourseBySlug — now read the visitor's currency cookie via next/headers
// to resolve EGP/USD pricing. Several client components (e.g. the dashboard
// achievements page) call these functions directly, and next/headers can
// only run in a server context — 'use server' turns every export here into
// a callable server action so that works safely from client code too.
// ============================================================

import type {
  Course,
  Testimonial,
  ConsultationPlan,
  MediaVideo,
  TimelineEntry,
  FAQItem,
  Category,
  Review,
} from '@/types';
import { getCoursesFromDB, getCourseBySlugFromDB } from '@/actions/course';
import { getVisitorCurrency, withResolvedPrice } from '@/lib/currency';
import { getConsultationPlansFromDB } from '@/actions/consultation-plans';
import testimonialsData from '@/data/testimonials.json';
import consultationPlansData from '@/data/consultation-plans.json';
import mediaVideosData from '@/data/media-videos.json';
import timelineData from '@/data/timeline.json';
import faqData from '@/data/faq.json';
import categoriesData from '@/data/categories.json';
import reviewsData from '@/data/reviews.json';

// ─── Helpers ──────────────────────────────────────────────────

/**
 * Simulate network latency with a random delay between min and max ms.
 */
function delay(_min = 0, _max = 0): Promise<void> {
  // كان هنا تأخير اصطناعي عشوائي (100–300ms) لمحاكاة الشبكة؛ أُلغي لتسريع الاستجابة
  return Promise.resolve();
}

/**
 * Simple deep-clone to prevent mutation of the imported JSON data.
 */
function clone<T>(data: T): T {
  return JSON.parse(JSON.stringify(data));
}

// ─── Filters ──────────────────────────────────────────────────

export interface CourseFilters {
  type?: 'course' | 'bundle' | 'all';
  categories?: string[]; // category slugs
  sort?: 'newest' | 'oldest' | 'title-asc' | 'title-desc';
}

// ─── Course Functions ─────────────────────────────────────────

/**
 * Get all courses/bundles with optional filtering and sorting.
 * Tries MongoDB first, falls back to JSON.
 */
export async function getCourses(filters: CourseFilters = {}): Promise<Course[]> {
  const courses = await getCoursesFromDB(filters);
  const currency = await getVisitorCurrency();
  return courses.map((c) => withResolvedPrice(c, currency));
}

/**
 * Get a single course/bundle by its slug.
 * Tries MongoDB first, falls back to JSON.
 */
export async function getCourseBySlug(slug: string): Promise<Course | null> {
  const course = await getCourseBySlugFromDB(slug);
  if (!course) return null;
  const currency = await getVisitorCurrency();
  return withResolvedPrice(course, currency);
}

/**
 * Get courses/bundles filtered by a category slug.
 */
export async function getCoursesByCategory(
  categorySlug: string
): Promise<Course[]> {
  const courses = await getCoursesFromDB({ categories: [categorySlug] });
  const currency = await getVisitorCurrency();
  return courses.map((c) => withResolvedPrice(c, currency));
}

// ─── Testimonials ─────────────────────────────────────────────

export async function getTestimonials(): Promise<Testimonial[]> {
  await delay();
  return clone(testimonialsData) as unknown as Testimonial[];
}

// ─── Consultation Plans ───────────────────────────────────────

export async function getConsultationPlans(): Promise<ConsultationPlan[]> {
  const dbPlans = await getConsultationPlansFromDB();
  if (dbPlans.length > 0) return dbPlans;
  await delay();
  return clone(consultationPlansData) as unknown as ConsultationPlan[];
}

// ─── Media Videos ─────────────────────────────────────────────

export async function getMediaVideos(): Promise<MediaVideo[]> {
  await delay();
  return clone(mediaVideosData) as unknown as MediaVideo[];
}

// ─── Timeline ─────────────────────────────────────────────────

export async function getTimeline(): Promise<TimelineEntry[]> {
  await delay();
  return clone(timelineData) as unknown as TimelineEntry[];
}

// ─── FAQs ─────────────────────────────────────────────────────

export async function getFAQs(
  page: 'consultations' | 'for-founders'
): Promise<FAQItem[]> {
  await delay();
  const all = clone(faqData) as unknown as FAQItem[];
  return all.filter((item) => item.category === page);
}

// ─── Categories ───────────────────────────────────────────────

export async function getCategories(): Promise<Category[]> {
  await delay();
  return clone(categoriesData) as unknown as Category[];
}

/**
 * Get a single category by its slug.
 */
export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  await delay();
  const cat = (clone(categoriesData) as unknown as Category[]).find((c) => c.slug === slug);
  return cat ?? null;
}

// ─── Reviews ──────────────────────────────────────────────────

export async function getReviewsByCourse(
  courseId: string
): Promise<Review[]> {
  await delay();
  const all = clone(reviewsData) as unknown as Review[];
  return all.filter((r) => r.courseId === courseId);
}

export async function getAllReviews(): Promise<Review[]> {
  await delay();
  return clone(reviewsData) as unknown as Review[];
}
