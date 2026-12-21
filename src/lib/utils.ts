import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Merge Tailwind CSS classes with conflict resolution.
 * Combines clsx and tailwind-merge for clean class composition.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format a price number as EGP or USD currency string, depending on the
 * visitor's resolved currency. Defaults to EGP when not specified so every
 * existing call site keeps working unchanged.
 * @example formatPrice(1500) // "١٬٥٠٠ ج.م"
 * @example formatPrice(49, 'USD') // "$49.00"
 */
export function formatPrice(price: number, currency: 'EGP' | 'USD' = 'EGP'): string {
  if (currency === 'USD') {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
  }

  return new Intl.NumberFormat('ar-EG', {
    style: 'currency',
    currency: 'EGP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
}

/**
 * Format a date to a localized Arabic string.
 * @example formatDate(new Date('2024-01-15')) // "١٥ يناير ٢٠٢٤"
 */
export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('ar-SA', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    calendar: 'gregory',
  }).format(date);
}

/**
 * Truncate a string to a maximum length, adding ellipsis if truncated.
 * @example truncate("Long text here", 8) // "Long tex..."
 */
/**
 * Converts a normal YouTube/Vimeo watch/share link into an embeddable URL.
 * Pasting the plain https://www.youtube.com/watch?v=... link into an <iframe>
 * gets blocked by the browser with "Refused to display ... X-Frame-Options: sameorigin",
 * because only youtube.com/embed/... URLs are allowed to be framed. This normalizes
 * whatever link is pasted so it always plays correctly.
 */
export function toEmbedUrl(url: string): string {
  if (!url) return url;
  const trimmed = url.trim();

  try {
    const u = new URL(trimmed);
    const host = u.hostname.replace('www.', '');

    // Already an embed URL
    if (host === 'youtube.com' && u.pathname.startsWith('/embed/')) return trimmed;
    if (host === 'player.vimeo.com') return trimmed;

    // youtube.com/watch?v=VIDEO_ID
    if (host === 'youtube.com' && u.pathname === '/watch') {
      const id = u.searchParams.get('v');
      if (id) return `https://www.youtube.com/embed/${id}`;
    }

    // youtube.com/shorts/VIDEO_ID
    if (host === 'youtube.com' && u.pathname.startsWith('/shorts/')) {
      const id = u.pathname.split('/shorts/')[1];
      if (id) return `https://www.youtube.com/embed/${id}`;
    }

    // youtu.be/VIDEO_ID
    if (host === 'youtu.be') {
      const id = u.pathname.replace('/', '');
      if (id) return `https://www.youtube.com/embed/${id}`;
    }

    // vimeo.com/VIDEO_ID
    if (host === 'vimeo.com') {
      const id = u.pathname.split('/').filter(Boolean)[0];
      if (id && /^\d+$/.test(id)) return `https://player.vimeo.com/video/${id}`;
    }

    return trimmed;
  } catch {
    return trimmed;
  }
}

export function truncate(str: string, len: number): string {
  if (str.length <= len) return str;
  return str.slice(0, len).trimEnd() + '...';
}
