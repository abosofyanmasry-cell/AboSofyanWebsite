'use client';

// ============================================================
// AudioBubble — مشغّل تسجيل صوتي بشريط تقدّم ومدة وسرعة تشغيل
// ============================================================

import { useEffect, useRef, useState } from 'react';
import { Play, Pause } from 'lucide-react';
import { cn } from '@/lib/utils';

const SPEEDS = [1, 1.5, 2] as const;

function fmt(s: number) {
  if (!Number.isFinite(s) || s < 0) return '0:00';
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
}

export function AudioBubble({ url, mine }: { url: string; mine: boolean }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speedIdx, setSpeedIdx] = useState(0);

  useEffect(() => {
    const el = audioRef.current;
    if (el) el.playbackRate = SPEEDS[speedIdx];
  }, [speedIdx]);

  const toggle = () => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) el.pause();
    else void el.play().catch(() => setPlaying(false));
  };

  const seek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const el = audioRef.current;
    if (!el || !Number.isFinite(duration) || duration <= 0) return;
    const t = (Number(e.target.value) / 100) * duration;
    el.currentTime = t;
    setCurrent(t);
  };

  const pct = duration > 0 ? Math.min(100, (current / duration) * 100) : 0;

  return (
    <div className="flex w-[210px] max-w-full items-center gap-2" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        onClick={toggle}
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors',
          mine ? 'bg-white/25 hover:bg-white/35' : 'bg-accent/15 text-accent-text hover:bg-accent/25'
        )}
        aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'}
      >
        {playing ? <Pause size={15} /> : <Play size={15} className="ms-0.5" />}
      </button>

      <div className="min-w-0 flex-1">
        <input
          type="range"
          min={0}
          max={100}
          step={0.5}
          value={pct}
          onChange={seek}
          dir="ltr"
          aria-label="موضع التشغيل"
          className="h-1 w-full cursor-pointer appearance-none rounded-full bg-black/15 accent-current"
        />
        <div className="mt-1 flex items-center justify-between text-[10px] opacity-80">
          <span dir="ltr">
            {fmt(current)}
            {duration > 0 ? ` / ${fmt(duration)}` : ''}
          </span>
          <button
            type="button"
            onClick={() => setSpeedIdx((i) => (i + 1) % SPEEDS.length)}
            className="rounded px-1 font-semibold hover:bg-black/10"
            aria-label="سرعة التشغيل"
          >
            {SPEEDS[speedIdx]}x
          </button>
        </div>
      </div>

      <audio
        ref={audioRef}
        src={url}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setCurrent(0);
        }}
        onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d)) setDuration(d);
        }}
        onDurationChange={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d)) setDuration(d);
        }}
        className="hidden"
      />
    </div>
  );
}
