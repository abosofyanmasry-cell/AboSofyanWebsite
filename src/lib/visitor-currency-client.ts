// قراءة عملة الزائر من الكوكي (يضبطها الـ middleware) على المتصفح فقط.
export const VISITOR_CURRENCY_COOKIE_NAME = 'visitor_currency';

export function isVisitorUSD(): boolean {
  try {
    return document.cookie.split('; ').includes(`${VISITOR_CURRENCY_COOKIE_NAME}=USD`);
  } catch {
    return false;
  }
}
