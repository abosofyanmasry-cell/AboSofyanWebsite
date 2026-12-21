'use client';

import { useEffect, useState } from 'react';
import { toEmbedUrl } from '@/lib/utils';

// Tracks whether the visitor has interacted with the page at all (mouse move,
// scroll, touch, key press, click). Browsers only allow unmuted autoplay once
// they've registered a genuine user interaction with the page — it doesn't
// have to be a click on the video itself.
function useHasUserInteracted() {
  const [hasInteracted, setHasInteracted] = useState(false);

  useEffect(() => {
    if (hasInteracted) return;

    const markInteracted = () => setHasInteracted(true);
    const events: (keyof DocumentEventMap)[] = [
      'mousemove',
      'mousedown',
      'scroll',
      'touchstart',
      'keydown',
      'click',
    ];

    events.forEach((evt) => document.addEventListener(evt, markInteracted, { passive: true, once: true }));

    return () => {
      events.forEach((evt) => document.removeEventListener(evt, markInteracted));
    };
  }, [hasInteracted]);

  return hasInteracted;
}

export function PromoVideoPlayer({ videoUrl, title }: { videoUrl: string; title: string }) {
  const hasInteracted = useHasUserInteracted();

  // Same trick as the lesson player: start on "about:blank" and only swap in
  // the real, autoplay + unmuted src once the visitor's first interaction is
  // detected — browsers block unmuted autoplay before that point.
  const src = (() => {
    if (!hasInteracted) return 'about:blank';
    const embed = toEmbedUrl(videoUrl);
    try {
      const embedUrl = new URL(embed);
      embedUrl.searchParams.set('autoplay', 'true');
      embedUrl.searchParams.set('muted', 'false');
      embedUrl.searchParams.set('loop', 'false');
      embedUrl.searchParams.set('preload', 'true');
      embedUrl.searchParams.set('responsive', 'true');
      return embedUrl.toString();
    } catch {
      return `${embed}${embed.includes('?') ? '&' : '?'}autoplay=true&muted=false`;
    }
  })();

  return (
    <div className="w-full aspect-video rounded-[var(--radius-lg)] overflow-hidden bg-black">
      <iframe
        src={src}
        className="w-full h-full"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        title={title}
      />
    </div>
  );
}
