// ============================================================
// مكوّنات ثيم «قاعة الألعاب الأسطورية» — بتتستخدم في قائمة الألعاب للطالب ولوحة التحكم.
//  • LegendStage: الساحة (خلفية نجوم + ترويسة ذهبية) وبداخلها المحتوى.
//  • LegendaryGameCard: بطاقة اللعبة (غلاف مرسوم أو صورة خارجية + ميدالية + شارات + زرار).
// ============================================================

import Link from 'next/link';
import { Play } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import type { GameDef } from '@/lib/games';
import { GameCover } from './GameCover';
import './legendary.css';

export function LegendStage({ title = 'قاعة الألعاب', subtitle, children }: { title?: string; subtitle?: string; children: ReactNode }) {
  return (
    <div dir="rtl" className="legend-stage">
      <header className="legend-banner">
        <span className="legend-crest" aria-hidden="true">🎮</span>
        <h1 className="legend-title">{title}</h1>
        {subtitle && <p className="legend-sub">{subtitle}</p>}
        <span className="legend-divider" aria-hidden="true" />
      </header>
      {children}
    </div>
  );
}

export function LegendaryGameCard({ game, href, cta = 'ادخل الساحة', as = 'link', children }: { game: GameDef; href: string; cta?: string; as?: 'link' | 'div'; children?: ReactNode }) {
  const style = { '--glow': game.theme.glow } as CSSProperties;
  const inner = (
    <>
      <GameCover game={game} className="legend-cover" />
      <span className="legend-medal" aria-hidden="true">{game.theme.emoji}</span>
      <div className="legend-body">
        <h2 className="legend-name">{game.title}</h2>
        <p className="legend-epithet">✦ {game.theme.epithet}</p>
        <p className="legend-desc">{game.description}</p>
        <div className="legend-tags">
          {game.tags.map((t) => (
            <span key={t} className="legend-tag">{t}</span>
          ))}
        </div>
        {as === 'link' ? (
          <span className="legend-btn">
            <Play size={16} className="fill-current" aria-hidden="true" />
            {cta}
          </span>
        ) : (
          <Link href={href} className="legend-btn">
            <Play size={16} className="fill-current" aria-hidden="true" />
            {cta}
          </Link>
        )}
        {children}
      </div>
    </>
  );

  return as === 'link' ? (
    <Link href={href} className="legend-card" style={style} aria-label={`${game.title} — ${cta}`}>
      {inner}
    </Link>
  ) : (
    <div className="legend-card" style={style}>
      {inner}
    </div>
  );
}
