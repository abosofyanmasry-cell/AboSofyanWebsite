// ============================================================
// Shared TypeScript Types — Abu Sufyan Platform
// ============================================================

// ─── User ────────────────────────────────────────────────────
export interface User {
  _id: string;
  name: string;
  email: string;
  password: string; // hashed
  phone?: string;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Category ────────────────────────────────────────────────
export interface Category {
  _id: string;
  name: string; // Arabic name
  slug: string;
  icon?: string;
}

// ─── Lesson ──────────────────────────────────────────────────
export interface Lesson {
  _id: string;
  title: string;
  duration: string; // e.g. "15:30"
  isPreview: boolean;
  order: number;
  videoUrl?: string;
  /** Downloadable files (PDF, worksheets, links) attached to this lesson */
  resources?: { title: string; url: string }[];
  /** نبذة عن الدرس تظهر في تبويب «نبذة» تحت الفيديو */
  description?: string;
  /** فصول الفيديو: نقاط زمنية (بالثواني) قابلة للضغط للانتقال المباشر */
  chapters?: LessonChapter[];
}

/** فصل داخل فيديو الدرس */
export interface LessonChapter {
  title: string;
  /** وقت بداية الفصل بالثواني */
  time: number;
}

// ─── Curriculum Section ──────────────────────────────────────
export interface CurriculumSection {
  _id: string;
  title: string;
  lessons: Lesson[];
  order: number;
}

// ─── Currency ────────────────────────────────────────────────
/** Visitor-facing currency — resolved from the visitor's location (Egypt → EGP, elsewhere → USD). */
export type Currency = 'EGP' | 'USD';

// ─── Course ──────────────────────────────────────────────────
export interface Course {
  _id: string;
  title: string;
  slug: string;
  description: string;
  type: 'course' | 'bundle';
  price: number;
  originalPrice?: number;
  /** Price in USD shown to non-Egyptian visitors. Set independently in the admin panel. */
  priceUSD?: number;
  /** Original (pre-discount) USD price. */
  originalPriceUSD?: number;
  /**
   * The currency `price`/`originalPrice` are already expressed in, resolved server-side
   * based on the visitor's location. Only present on courses returned for public display
   * (via `getCourses`/`getCourseBySlug`) — raw admin fetches don't set this.
   */
  currency?: Currency;
  thumbnail: string;
  /** Promotional trailer that autoplays (muted) when a visitor opens the course page */
  promoVideoUrl?: string;
  categories: string[]; // Category slugs
  instructor: {
    name: string;
    title?: string;
    avatar?: string;
  };
  curriculum: CurriculumSection[];
  rating: number;
  reviewCount?: number;
  studentCount: number;
  duration: string;
  badge?: 'new' | 'popular' | 'trending' | 'sale';
  learnings?: string[];
  prerequisites?: string[];
  targetAudience?: string[];
  showReviews?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Quiz ────────────────────────────────────────────────────
export interface QuizQuestion {
  _id: string;
  type: 'mc' | 'tf';
  question: string;
  /** For 'mc': the list of choices. For 'tf': always ['صح', 'خطأ']. */
  options: string[];
  /** Index into `options` of the correct answer (only present/used on the admin side). */
  correctIndex: number;
}

export interface Quiz {
  _id: string;
  courseId: string;
  courseSlug: string;
  lessonId: string;
  lessonTitle: string;
  title: string;
  questions: QuizQuestion[];
  createdAt: Date;
  updatedAt: Date;
}

/** Quiz question as sent to a student attempting the quiz — no correct answer included. */
export interface QuizQuestionForStudent {
  _id: string;
  type: 'mc' | 'tf';
  question: string;
  options: string[];
}

export interface QuizForStudent {
  _id: string;
  lessonId: string;
  title: string;
  questions: QuizQuestionForStudent[];
}

export interface QuizAnswerResult {
  questionId: string;
  selectedIndex: number;
  isCorrect: boolean;
}

export interface QuizResult {
  _id: string;
  userId: string;
  quizId: string;
  lessonId: string;
  courseId: string;
  courseSlug: string;
  score: number;
  total: number;
  percentage: number;
  answers: QuizAnswerResult[];
  createdAt: Date;
}

// ─── Bundle ──────────────────────────────────────────────────
export interface Bundle {
  _id: string;
  title: string;
  slug: string;
  description: string;
  courses: string[]; // Course slugs
  price: number;
  originalPrice: number;
  thumbnail: string;
  discountPercent: number;
  countdownEnd?: Date;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Review ──────────────────────────────────────────────────
export interface Review {
  _id: string;
  courseId: string;
  userId?: string;
  name: string;
  rating: number; // 1-5
  text: string;
  createdAt: Date;
}

// ─── Testimonial ─────────────────────────────────────────────
export interface Testimonial {
  _id: string;
  name: string;
  text: string;
  rating: number; // 1-5
  source: string; // e.g. "دورة العلامة التجارية"
  avatar?: string;
  order: number;
}

// ─── MediaVideo ──────────────────────────────────────────────
export interface MediaVideo {
  _id: string;
  title: string;
  platform: 'youtube' | 'tiktok' | 'instagram' | 'podcast';
  youtubeUrl: string;
  thumbnail?: string;
  description?: string;
  order: number;
}

// ─── ConsultationPlan ────────────────────────────────────────
export interface ConsultationPlan {
  _id: string;
  title: string;
  duration: string; // e.g. "60 دقيقة"
  type: 'online' | 'offline' | 'full';
  price: number;
  description: string;
  idealFor: string[];
  features: string[];
  isPopular?: boolean;
}

// ─── FAQItem ─────────────────────────────────────────────────
export interface FAQItem {
  _id: string;
  question: string;
  answer: string;
  category: 'consultations' | 'for-founders' | 'general';
  order: number;
}

// ─── TimelineEntry ───────────────────────────────────────────
export interface TimelineEntry {
  _id: string;
  year: string;
  title: string;
  description: string;
  order: number;
}

// ─── ContactInquiry ──────────────────────────────────────────
export interface ContactInquiry {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  createdAt: Date;
}

// ─── InvitationCode ──────────────────────────────────────────
export interface InvitationCode {
  _id: string;
  code: string;
  courseId: string;
  createdBy: string;
  isUsed: boolean;
  usedBy?: string;
  usedAt?: string;
  createdAt: string;
}

// ─── Enrollment ──────────────────────────────────────────────
export interface Enrollment {
  _id: string;
  userId: string;
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  grantedAt: string;
}

// ─── FounderRegistration ─────────────────────────────────────
export interface FounderRegistration {
  _id: string;
  fullName: string;
  mobile: string;
  company: string;
  linkedIn?: string;
  email: string;
  selectedPackage: string;
  createdAt: Date;
}
