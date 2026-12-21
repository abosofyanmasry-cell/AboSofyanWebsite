// ============================================================
// لعبة مدير المبيعات (لوحة التحكم) — متاحة لكل المدراء بنفس الصلاحيات.
// ============================================================

import { Lock } from 'lucide-react';
import { getMyGameAccess } from '@/actions/games';
import { LegendGamePage } from '@/components/games/LegendGamePage';
import { SalesManagerGame } from '@/components/games/SalesManagerGame';

export const metadata = { title: 'مدير المبيعات' };
export const dynamic = 'force-dynamic';

export default async function SalesManagerPage() {
  const { allowed, isAdmin } = await getMyGameAccess('sales-manager');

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
    <LegendGamePage title="مدير المبيعات" emoji="🏬" backHref="/admin/games" variant="ember">
      <SalesManagerGame isAdmin={isAdmin} />
    </LegendGamePage>
  );
}
