'use client';

import Link from 'next/link';
import { Button } from '@/components/ui';
import { VideoCard } from './VideoCard';
import type { MediaVideo } from '@/types';

export interface MediaAppearancesGridProps {
  videos: MediaVideo[];
  showViewAll?: boolean;
  viewAllHref?: string;
  onPlay?: (video: MediaVideo) => void;
}

function MediaAppearancesGrid({ videos, showViewAll, viewAllHref, onPlay }: MediaAppearancesGridProps) {
  if (!videos || videos.length === 0) return null;

  return (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {videos.map((video) => (
          <VideoCard key={video._id} video={video} onPlay={onPlay} />
        ))}
      </div>
      {showViewAll && viewAllHref && (
        <div className="text-center mt-8">
          <Link href={viewAllHref}>
            <Button variant="secondary" size="md">
              عرض الكل
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}

export { MediaAppearancesGrid };
