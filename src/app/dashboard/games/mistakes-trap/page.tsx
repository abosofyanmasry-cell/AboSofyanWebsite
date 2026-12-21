// ============================================================
// لعبة فخ أخطاء البدايات (لوحة الطالب) — للطلاب الذين أضافهم المدير فقط.
// ============================================================

import { Lock } from 'lucide-react';
import { getMyGameAccess } from '@/actions/games';
import { LegendGamePage } from '@/components/games/LegendGamePage';
import { MistakesTrapGame } from '@/components/games/MistakesTrapGame';

export const metadata = { title: 'فخ أخطاء البدايات' };
export const dynamic = 'force-dynamic';

export default async function MistakesTrapPage() {
  const { allowed } = await getMyGameAccess('mistakes-trap');

  if (!allowed) {
    return (
      <div className="panel flex flex-col items-center gap-2 text-center">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-glass-white-8 text-text-muted">
          <Lock size={22} />
        </span>
        <p className="font-bold text-text-primary">اللعبة دي مش متاحة ليك حاليًا</p>
        <p className="text-sm text-text-muted">لما المدير يفتح لك الوصول هتلاقيها هنا.</p>
      </div>
    );
  }

  return (
    <LegendGamePage title="فخ أخطاء البدايات" emoji="🪤" backHref="/dashboard/games" variant="violet">
      <MistakesTrapGame />
    </LegendGamePage>
  );
}
