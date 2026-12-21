// ============================================================
// InterviewsClient — Interactive Video Grid with Load More
// Manages displayCount state, shows Load More button until
// all videos are displayed.
// ============================================================

'use client';

import { useState } from 'react';
import { VideoCard } from '@/components/features';
import { Button } from '@/components/ui';
import type { MediaVideo } from '@/types';

const INITIAL_DISPLAY = 6;
const LOAD_MORE_COUNT = 3;

export interface InterviewsClientProps {
  videos: MediaVideo[];
}

function InterviewsClient({ videos }: InterviewsClientProps) {
  const [displayCount, setDisplayCount] = useState(INITIAL_DISPLAY);

  const visibleVideos = videos.slice(0, displayCount);
  const hasMore = displayCount < videos.length;
  const allLoaded = !hasMore && videos.length > 0;

  const handleLoadMore = () => {
    setDisplayCount((prev) => Math.min(prev + LOAD_MORE_COUNT, videos.length));
  };

  // Empty state
  if (!videos || videos.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-[var(--color-surface-glass)] flex items-center justify-center">
          <svg className="w-8 h-8 text-text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
        </div>
        <p className="text-lg text-text-muted">لا توجد مقابلات بعد</p>
        <p className="text-sm text-text-muted mt-1">قريباً — تابعنا على وسائل التواصل</p>
      </div>
    );
  }

  return (
    <div>
      {/* Video Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {visibleVideos.map((video) => (
          <VideoCard key={video._id} video={video} />
        ))}
      </div>

      {/* Load More / All Loaded */}
      <div className="mt-10 text-center">
        {hasMore && (
          <Button variant="secondary" size="lg" onClick={handleLoadMore}>
            عرض المزيد ({videos.length - displayCount} متبقي)
          </Button>
        )}
        {allLoaded && (
          <p className="text-sm text-text-muted">
            تم عرض جميع المقابلات ({videos.length})
          </p>
        )}
      </div>
    </div>
  );
}

export { InterviewsClient };
