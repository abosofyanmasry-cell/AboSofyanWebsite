'use client';

// ============================================================
// OffscreenAnimationPause — بيوقف الحركات المستمرة (البقع الضبابية، الدوران، الطفو، الشريط المتحرك)
// للعناصر اللي برا الشاشة، ويشغّلها تاني أول ما تظهر. ده بيخفف الحمل على المتصفح
// من غير ما يغيّر أي شكل. بيشتغل مع أي عنصر يتضاف بعد كده (تنقّل بين الصفحات).
// ============================================================

import { useEffect } from 'react';

const SELECTOR = [
  '.animate-blob',
  '.animate-blob-slow',
  '.animate-spin-slow',
  '.animate-float',
  '.animate-float-slow',
  '.mj-bob',
  '.mj-bob-2',
  '.mj-bob-3',
  '.mj-tape-track',
  '.mj-stamp-spin',
  '.legend-hero-float',
  '.fp-badge',
  '.fp-spark',
].join(',');

export function OffscreenAnimationPause() {
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;

    const seen = new WeakSet<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) e.target.classList.toggle('anim-paused', !e.isIntersecting);
      },
      { rootMargin: '120px 0px' }
    );

    const watch = (root: ParentNode) => {
      root.querySelectorAll(SELECTOR).forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        io.observe(el);
      });
    };

    watch(document);

    // عناصر جديدة (تنقّل الصفحات / محتوى بيتحمّل بعدين) — بنجمّعها على دفعات
    let timer: number | undefined;
    const mo = new MutationObserver(() => {
      if (timer) return;
      timer = window.setTimeout(() => {
        timer = undefined;
        watch(document);
      }, 300);
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      if (timer) window.clearTimeout(timer);
      mo.disconnect();
      io.disconnect();
    };
  }, []);

  return null;
}
