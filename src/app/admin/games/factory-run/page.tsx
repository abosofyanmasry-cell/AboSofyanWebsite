// ============================================================
// لعبة سباق المصنع (لوحة التحكم) — متاحة لكل المدراء بنفس الصلاحيات.
// ============================================================

import { Lock } from 'lucide-react';
import { getMyGameAccess } from '@/actions/games';
import { LegendGamePage } from '@/components/games/LegendGamePage';
import { FactoryRunGame } from '@/components/games/FactoryRunGame';

export const metadata = { title: 'سباق المصنع' };
export const dynamic = 'force-dynamic';

export default async function FactoryRunPage() {
  const { allowed } = await getMyGameAccess('factory-run');

  if (!allowed) {
    return (
      <div className="panel flex flex-col items-center gap-2 text-center">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-glass-white-8 text-text-muted">
          <Lock size={22} />
        </span>
        <p className="font-bold text-text-primary">اللعبة دي مش متاحة ليك حاليًا</p>
      </div>
    );
  }

  return (
    <LegendGamePage title="سباق المصنع" emoji="🏭" backHref="/admin/games" variant="teal">
      <FactoryRunGame />
    </LegendGamePage>
  );
}
