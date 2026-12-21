'use client';

// ============================================================
// EmojiPicker — لوحة إيموجي بسيطة تنبثق فوق خانة الكتابة
// ============================================================

import { useEffect, useRef } from 'react';

const EMOJIS = [
  '😀', '😁', '😂', '🤣', '😊', '😍', '😘', '😎', '🤩', '🥳',
  '😅', '😉', '🙂', '🤔', '😮', '😢', '😭', '😡', '🥺', '😴',
  '👍', '👎', '👏', '🙏', '💪', '🤝', '👌', '✌️', '🙌', '🔥',
  '❤️', '💙', '💚', '💛', '🧡', '💯', '✨', '🎉', '🎓', '📚',
  '✅', '❌', '⭐', '🚀', '💡', '📌', '⏰', '☕', '🌹', '🌙',
];

export function EmojiPicker({ onPick, onClose }: { onPick: (emoji: string) => void; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <div
      ref={ref}
      dir="rtl"
      className="absolute bottom-full start-2 z-20 mb-2 w-[min(18.5rem,calc(100vw-1.5rem))] rounded-[var(--radius-md)] border border-glass-white-15 bg-[var(--color-surface-glass)] p-2 shadow-xl"
    >
      <div className="grid max-h-48 grid-cols-8 gap-0.5 overflow-y-auto thin-scrollbar">
        {EMOJIS.map((e) => (
          <button
            key={e}
            type="button"
            onClick={() => onPick(e)}
            className="flex h-8 w-8 items-center justify-center rounded-md text-xl transition-colors hover:bg-glass-white-8"
          >
            {e}
          </button>
        ))}
      </div>
    </div>
  );
}
