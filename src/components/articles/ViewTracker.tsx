'use client';

import { useEffect } from 'react';
import { trackArticleView } from '@/actions/articles';

/** يسجّل مشاهدة واحدة لكل جلسة */
export function ViewTracker({ slug }: { slug: string }) {
  useEffect(() => {
    const key = `art_view_${slug}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch {
      /* تجاهل */
    }
    trackArticleView(slug);
  }, [slug]);
  return null;
}
