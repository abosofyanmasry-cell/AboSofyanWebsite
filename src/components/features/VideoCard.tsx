import { Card, ImageWithFallback } from '@/components/ui';
import type { MediaVideo } from '@/types';
import { Play, PlayCircle, Music, Camera, Headphones } from 'lucide-react';

export interface VideoCardProps {
  video: MediaVideo;
  onPlay?: (video: MediaVideo) => void;
}

const platformIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  youtube: PlayCircle,
  tiktok: Music,
  instagram: Camera,
  podcast: Headphones,
};

const platformLabels: Record<string, string> = {
  youtube: 'يوتيوب',
  tiktok: 'تيك توك',
  instagram: 'انستغرام',
  podcast: 'بودكاست',
};

function getYoutubeThumbnail(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{11})/,
    /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return `https://img.youtube.com/vi/${match[1]}/maxresdefault.jpg`;
  }
  return null;
}

function VideoCard({ video, onPlay }: VideoCardProps) {
  const thumbnailSrc = video.thumbnail || (video.youtubeUrl ? getYoutubeThumbnail(video.youtubeUrl) : null);
  const PlatformIcon = platformIcons[video.platform] || PlayCircle;
  const platformLabel = platformLabels[video.platform] || video.platform;

  return (
    <Card className="overflow-hidden rounded-[var(--radius-lg)]">
      <div className="relative aspect-video bg-dark-400 overflow-hidden">
        <ImageWithFallback
          src={thumbnailSrc}
          alt={video.title}
          fill
          className="object-cover"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />

        {onPlay && (
          <button
            type="button"
            onClick={() => onPlay(video)}
            className="absolute inset-0 flex items-center justify-center bg-black/20 group transition-colors duration-150 hover:bg-black/30"
            aria-label={`تشغيل ${video.title}`}
          >
            <span className="w-12 h-12 rounded-full bg-accent-500/90 flex items-center justify-center transition-transform duration-150 group-hover:scale-110">
              <Play className="w-5 h-5 text-white fill-white" />
            </span>
          </button>
        )}
      </div>

      <p className="text-sm font-semibold text-text-primary p-3 pb-1 line-clamp-2">
        {video.title}
      </p>

      <div className="flex items-center gap-1.5 text-xs text-text-muted px-3 pb-3">
        <PlatformIcon className="w-3.5 h-3.5" />
        <span>{platformLabel}</span>
      </div>
    </Card>
  );
}

export { VideoCard };
