// ============================================================
// إطار صفحة اللعبة بالثيم الأسطوري الخفيف (ترويسة + زرار «كل الألعاب» + إطار ذهبي).
//  • variant="violet": بيعيد تلوين اللعبة كلها بالمتغيرات (فخ أخطاء البدايات).
//  • variant="teal":   نفس الفكرة بألوان المصنع (سباق المصنع).
//  • variant="ember":  إطار وترويسة فقط من غير لمس ألوان اللعبة (مدير المبيعات).
// خفيف عمدًا: CSS ثابت فقط (legendary-lite.css) بدون حركات مستمرة.
// ============================================================

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import './legendary-lite.css';

export function LegendGamePage({
  title,
  emoji,
  backHref,
  variant,
  children,
}: {
  title: string;
  emoji: string;
  backHref: string;
  variant: 'violet' | 'ember' | 'teal';
  children: ReactNode;
}) {
  return (
    <div className={`lgl lgl--${variant}`}>
      <div className="lgl-head">
        <h1>
          <span aria-hidden="true">{emoji}</span>
          <span className="lgl-title">{title}</span>
        </h1>
        <Link href={backHref} className="lgl-back">
          كل الألعاب
          <ArrowLeft size={14} />
        </Link>
      </div>
      {children}
    </div>
  );
}
