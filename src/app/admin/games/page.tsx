'use client';

// ============================================================
// ألعاب (لوحة التحكم) — الألعاب خاصة بالإدارة فقط.
//   • كل المدراء لهم نفس الصلاحيات: يلعبون دائمًا ويضيفون طلابًا (فرديًا أو بدورة كاملة) ليلعبوا من لوحتهم.
//   • غيرهم من الطلاب لا يرون الألعاب.
// ============================================================

import { useCallback, useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { getGamesHub, type GamesHub } from '@/actions/games';
import { LegendStage, LegendaryGameCard } from '@/components/games/LegendaryGames';
import { GameStudentsManager } from '@/components/games/GameStudentsManager';

export default function AdminGamesPage() {
  const [hub, setHub] = useState<GamesHub | null>(null);
  const load = useCallback(async () => {
    setHub(await getGamesHub());
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const subtitle = 'استراحة ممتعة بتطبّق فيها مهارات البيع. تقدر تضيف طلابًا ليلعبوا من لوحتهم (واحد واحد أو دورة كاملة).';

  return (
    <div className="space-y-8">
      {/* ساحة الألعاب بالثيم الأسطوري */}
      <LegendStage title="قاعة الألعاب الأسطورية" subtitle={subtitle}>
        {!hub ? (
          <div className="legend-grid animate-pulse">
            <div className="legend-skeleton" />
            <div className="legend-skeleton" />
          </div>
        ) : hub.games.length === 0 ? (
          <div className="legend-empty">
            <span className="text-4xl" aria-hidden="true">🔒</span>
            <p className="font-extrabold text-text-primary">مفيش ألعاب متاحة ليك حاليًا</p>
          </div>
        ) : (
          <div className="legend-grid">
            {hub.games.map((g) => (
              <LegendaryGameCard key={g.id} game={g} href={g.href} cta="العب الآن" as="div" />
            ))}
          </div>
        )}
      </LegendStage>

      {/* الإدارة: الطلاب المسموح لهم (لكل لعبة) */}
      {hub &&
        hub.games.map((g) => (
          <section key={g.id} className="panel !p-5 md:!p-6">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-text-primary">
              <span aria-hidden="true">{g.theme.emoji}</span>
              إدارة «{g.title}»
            </h2>

            <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-text-muted">
              <ShieldCheck size={14} className="text-emerald-600" />
              الطلاب لا يرون الألعاب إلا من يضيفه أحد المدراء، وكل المراحل مفتوحة لك للتجربة.
            </p>

            <GameStudentsManager gameId={g.id} />
          </section>
        ))}
    </div>
  );
}
