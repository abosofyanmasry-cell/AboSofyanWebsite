// ============================================================
// Currency Resolution — decides whether a visitor sees EGP or USD
// ============================================================
// The visitor's country is detected once in middleware.ts (from Vercel's
// geolocation headers) and written to a cookie. Server components/actions
// read that cookie here instead of re-detecting geolocation on every call.
// ============================================================

import { cookies } from 'next/headers';
import type { Course, Currency } from '@/types';

export const VISITOR_CURRENCY_COOKIE = 'visitor_currency';

/**
 * Reads the visitor's currency from the cookie set by middleware.
 * Defaults to EGP (e.g. local dev, or if geolocation wasn't available).
 */
export async function getVisitorCurrency(): Promise<Currency> {
  try {
    const store = await cookies();
    const value = store.get(VISITOR_CURRENCY_COOKIE)?.value;
    return value === 'USD' ? 'USD' : 'EGP';
  } catch {
    // cookies() throws outside a request context (e.g. some build-time calls)
    return 'EGP';
  }
}

/**
 * Given a raw course (EGP price + optional USD price, as stored in the DB)
 * and the visitor's currency, returns the price/originalPrice to actually
 * display, plus which currency they end up in.
 *
 * Falls back to EGP if the admin hasn't set a USD price for this course yet,
 * so nothing breaks (and nothing shows as free/zero) for courses that
 * haven't been given a USD price.
 */
export function resolveCoursePrice<
  T extends Pick<Course, 'price' | 'originalPrice' | 'priceUSD' | 'originalPriceUSD'>
>(course: T, currency: Currency): { price: number; originalPrice?: number; currency: Currency } {
  if (currency === 'USD' && typeof course.priceUSD === 'number' && course.priceUSD > 0) {
    return {
      price: course.priceUSD,
      originalPrice: course.originalPriceUSD,
      currency: 'USD',
    };
  }

  return {
    price: course.price,
    originalPrice: course.originalPrice,
    currency: 'EGP',
  };
}

/** Applies resolveCoursePrice to a full Course object, returning a new object (no mutation). */
export function withResolvedPrice<T extends Course>(course: T, currency: Currency): T {
  const resolved = resolveCoursePrice(course, currency);
  return { ...course, ...resolved };
}
