// ============================================================
// Interviews Page — Video Archive with Load More Pagination
// Server Component — data fetched from mock helpers,
// pagination handled by InterviewsClient.
// ============================================================

import type { Metadata } from 'next';
import { SITE_NAME, DEFAULT_OG_IMAGES } from '@/lib/constants';
import { getMediaVideos } from '@/lib/mock-data';
import type { MediaVideo } from '@/types';
import { InterviewsClient } from './InterviewsClient';

// ─── Metadata ─────────────────────────────────────────────────

export const metadata: Metadata = {
  title: 'المقابلات والظهور الإعلامي',
  description:
    'شاهد مقابلات وظهور إعلامي لأبو سفيان في مختلف المنصات والبرامج — نصائح وحوارات في التسويق وريادة الأعمال.',
  openGraph: {
    images: DEFAULT_OG_IMAGES,
    title: `المقابلات والظهور الإعلامي | ${SITE_NAME}`,
    description:
      'شاهد مقابلات وظهور إعلامي لأبو سفيان في مختلف المنصات والبرامج.',
  },
};

// ─── Page Component ───────────────────────────────────────────

export default async function InterviewsPage() {
  const resolvedVideos = await getMediaVideos();

  return (
    <>
      {/* ── Page Header ── */}
      <section className="section pb-0">
        <div className="container text-center">
          <div className="inline-block bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-sm rounded-[var(--radius-lg)] px-8 py-6">
            <h1 className="text-3xl md:text-4xl font-bold">المقابلات والظهور الإعلامي</h1>
            <p className="text-text-secondary mt-2">
              حوارات ونقاشات في التسويق وريادة الأعمال
            </p>
          </div>
        </div>
      </section>

      {/* ── Video Grid with Load More ── */}
      <section className="section">
        <div className="container">
          <InterviewsClient videos={resolvedVideos} />
        </div>
      </section>
    </>
  );
}
