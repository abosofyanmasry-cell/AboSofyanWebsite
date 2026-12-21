// ============================================================
// توليد درجات لون (50 → 900) من لون أساسي واحد يختاره المدير
// مستخدمة عشان نقدر نغيّر لون الموقع كله من لون واحد بس
// ============================================================

function hexToHsl(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16) / 255;
  const g = parseInt(clean.substring(2, 4), 16) / 255;
  const b = parseInt(clean.substring(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return [h * 360, s * 100, l * 100];
}

function hslToHex(h: number, s: number, l: number): string {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (n: number) =>
    Math.round(f(n) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(0)}${toHex(8)}${toHex(4)}`;
}

// درجات الإضاءة (Lightness %) المستهدفة لكل درجة من 50 لـ 900،
// متمركزة حوالين الدرجة 500 (اللون الأساسي المُدخل)
const LIGHTNESS_MAP: Record<string, number> = {
  '50': 96,
  '100': 91,
  '200': 82,
  '300': 71,
  '400': 60,
  '500': -1, // اللون الأساسي زي ما هو
  '600': -1,
  '700': -1,
  '800': -1,
  '900': -1,
};

/** يولّد كل الدرجات (50-900) من لون أساسي واحد (هيكس) */
export function generateShades(baseHex: string): Record<string, string> {
  const [h, s, baseL] = hexToHsl(baseHex);

  // الدرجات الفاتحة (50-400) بتتحسب من نسبة إضاءة ثابتة
  // الدرجات الغامقة (600-900) بتتحسب كنسبة من إضاءة اللون الأساسي نفسه، عشان تفضل متناسقة معاه
  const darkFactors: Record<string, number> = { '600': 0.82, '700': 0.64, '800': 0.46, '900': 0.3 };

  const shades: Record<string, string> = {};
  for (const key of Object.keys(LIGHTNESS_MAP)) {
    if (key === '500') {
      shades[key] = baseHex;
    } else if (darkFactors[key]) {
      shades[key] = hslToHex(h, s, Math.max(baseL * darkFactors[key], 8));
    } else {
      shades[key] = hslToHex(h, Math.max(s, 20), LIGHTNESS_MAP[key]);
    }
  }
  return shades;
}
