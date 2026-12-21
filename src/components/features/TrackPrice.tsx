'use client';

// ============================================================
// TrackPrice — سعر المسار حسب عملة الزائر (جنيه / دولار)
// الصفحات العامة ثابتة (ISR) فلا نقرأ الكوكي على الخادم؛ نقرأه هنا في المتصفح
// ويظهر سعر الدولار فقط إذا حدّده المدير للمسار (priceUSD).
// ============================================================

import { useEffect, useState } from 'react';
import { PriceDisplay } from '@/components/ui';
import { formatPrice } from '@/lib/utils';
import { isVisitorUSD } from '@/lib/visitor-currency-client';

export interface TrackPriceProps {
  price: number;
  finalPrice: number;
  priceUSD?: number;
  finalPriceUSD?: number;
  discountActive: boolean;
  discountPercent: number;
  /** مجموع أسعار الدورات منفصلة (لإظهار التوفير) */
  separateValue?: number;
  separateValueUSD?: number;
  size?: 'sm' | 'md' | 'lg';
  showSaving?: boolean;
}

export function TrackPrice({
  price,
  finalPrice,
  priceUSD,
  finalPriceUSD,
  discountActive,
  discountPercent,
  separateValue = 0,
  separateValueUSD = 0,
  size = 'md',
  showSaving = true,
}: TrackPriceProps) {
  const [usd, setUsd] = useState(false);
  useEffect(() => {
    setUsd(isVisitorUSD());
  }, []);

  const useUsd = usd && (priceUSD ?? 0) > 0;
  const currency = useUsd ? 'USD' : 'EGP';
  const base = useUsd ? priceUSD ?? 0 : price;
  const final = useUsd ? finalPriceUSD ?? priceUSD ?? 0 : finalPrice;
  const separate = useUsd ? separateValueUSD : separateValue;

  if (!(base > 0)) return null;
  const saving = showSaving && separate > final ? Math.round(separate - final) : 0;

  return (
    <div className="trk-price">
      <div className="trk-price-row">
        <PriceDisplay price={final} originalPrice={discountActive ? base : undefined} currency={currency} size={size} showSavings={false} />
        {discountActive && <span className="cc-save">وفر {discountPercent}%</span>}
      </div>
      {saving > 0 && <span className="trk-saving">توفّر {formatPrice(saving, currency)} مقارنة بشرائها منفصلة</span>}
    </div>
  );
}
