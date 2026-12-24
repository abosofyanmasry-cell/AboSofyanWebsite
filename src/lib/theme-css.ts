// ============================================================
// CSS ألوان المدير — يتغلّب على ألوان كل الثيمات (الحديث/القديم، فاتح/داكن)
// ============================================================
import { generateShades } from '@/lib/color-shades';

// HEX صريح فقط (#rrggbb) — يمنع حقن CSS داخل وسم <style>
const HEX = /^#[0-9a-fA-F]{6}$/;

type Shades = Record<string, string>;

const vars = (name: 'orange' | 'navy', s: Shades) =>
  Object.entries(s).map(([k, v]) => `--color-${name}-${k}:${v};`).join('');

// في الوضع الداكن للرئيسية تكون الدرجات معكوسة (50 غامق ← 900 فاتح)
const invert = (s: Shades): Shades => ({
  ...s,
  '50': s['900'], '100': s['800'], '200': s['700'], '300': s['300'],
  '600': s['400'], '700': s['300'], '800': s['200'], '900': s['100'],
});

export function buildThemeCss(theme?: { accentColor?: string; navyColor?: string }): string {
  const pick = (c?: string) => (c && HEX.test(c) ? generateShades(c) : null);
  const a = pick(theme?.accentColor);
  const n = pick(theme?.navyColor);
  if (!a && !n) return '';

  // html:root:root خصوصيته أعلى من قواعد الثيمات html:where(...):root.dark
  const root = 'html:root:root';
  const dark = 'html:root:root.dark';
  let css = '';

  if (a) {
    css += `${root},html:root .mj-home{${vars('orange', a)}}`;
    css += `html:root.dark .mj-home{${vars('orange', invert(a))}}`;
    css += `${root},html:root .mj-home{--color-accent-text:${a['700']};--color-accent-solid:${a['600']};--color-accent-solid-hover:${a['700']};--focus-ring:${a['700']};--mj-lilac:${a['200']};--brand-soft:${a['200']};--brand-line:${a['500']};--brand-shadow:${a['700']};}`;
    css += `${dark},html:root.dark .mj-home{--color-accent-text:${a['300']};--focus-ring:${a['200']};--mj-lilac:${a['900']};--shadow-accent:0 14px 34px -10px ${a['500']}a6;}`;
    css += `${root} .text-accent,${root} .mj-hero h1 .hw-0{color:var(--color-accent-text);}`;
  }

  if (n) {
    css += `${root},html:root .mj-home{${vars('navy', n)}--mj-pink:${n['500']};--mj-stitch:${n['500']};}`;
    css += `html:root.dark .mj-home{${vars('navy', invert(n))}}`;
    css += `${dark},html:root.dark .mj-home{--mj-pink:${n['400']};--mj-stitch:${n['300']};}`;
  }

  // التدرّج المستخدم في العناوين
  css += `${root},html:root .mj-home{--mj-grad:linear-gradient(110deg,var(--color-orange-600),var(--color-navy-600),var(--color-orange-600));}`;
  css += `${dark},html:root.dark .mj-home{--mj-grad:linear-gradient(110deg,var(--color-orange-300),var(--color-navy-300),var(--color-orange-300));}`;
  return css;
}
