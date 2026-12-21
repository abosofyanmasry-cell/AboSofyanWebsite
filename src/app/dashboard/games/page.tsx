// ============================================================
// ألعاب (لوحة الطالب) — تظهر فقط للطلاب الذين أضافهم المدير.
// الثيم: «قاعة الألعاب الأسطورية» (legendary.css) — لكل لعبة غلاف وزيّ مختلف لأبو سفيان.
// ============================================================

import { Lock } from 'lucide-react';
import { getMyAccessibleGames } from '@/actions/games';
import { GAMES } from '@/lib/games';
import { LegendStage, LegendaryGameCard } from '@/components/games/LegendaryGames';

export const metadata = { title: 'ألعاب' };
export const dynamic = 'force-dynamic';

export default async function GamesIndexPage() {
  const accessible = await getMyAccessibleGames();
  const games = GAMES.filter((g) => accessible.includes(g.id));

  return (
    <LegendStage title="قاعة الألعاب الأسطورية" subtitle="استراحة ممتعة بتطبّق فيها اللي اتعلمته في مجال الملابس — اختار ساحتك وابدأ الملحمة.">
      {games.length === 0 ? (
        <div className="legend-empty">
          <span className="text-4xl" aria-hidden="true">🔒</span>
          <Lock className="sr-only" />
          <p className="font-extrabold text-text-primary">مفيش ألعاب متاحة ليك حاليًا</p>
          <p className="text-sm text-text-muted">هتظهر هنا أول ما يفتح لك المدير الوصول.</p>
        </div>
      ) : (
        <div className="legend-grid">
          {games.map((g) => (
            <LegendaryGameCard key={g.id} game={g} href={g.studentHref} />
          ))}
        </div>
      )}
    </LegendStage>
  );
}
