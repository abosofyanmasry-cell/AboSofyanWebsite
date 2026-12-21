// ============================================================
// منتجات جديدة للعبة «مدير المبيعات» — بتتفتح تدريجيًا مع المراحل
// من غير ما نلمس levels.ts (الأصلي). لتعديل التوقيت أو الترتيب عدّل UNLOCKS بس.
// ============================================================

import { LEVELS as BASE_LEVELS, type LevelDef } from './levels';
import { ITEM_BY_ID, type ItemId } from './gameParts';

/** المنتج الجديد + رقم أول مرحلة بيظهر فيها (وبعدها بيفضل موجود) */
export const UNLOCKS: { item: ItemId; from: number }[] = [
  { item: 'shirt', from: 9 },
  { item: 'sunglasses', from: 22 },
  { item: 'dress', from: 38 },
  { item: 'belt', from: 55 },
  { item: 'watch', from: 72 },
  { item: 'socks', from: 88 },
];

function extend(lv: LevelDef): LevelDef {
  const unlocked = UNLOCKS.filter((u) => lv.id >= u.from).map((u) => u.item);
  if (!unlocked.length) return lv;
  const items = [...lv.items, ...unlocked.filter((i) => !lv.items.includes(i))];
  const fresh = UNLOCKS.find((u) => u.from === lv.id);
  const twist = fresh ? `${lv.twist} 🆕 منتج جديد: ${ITEM_BY_ID[fresh.item].name}.` : lv.twist;
  // المنتج الجديد يبقى «عليه طلب عالي 🔥» في مرحلة ظهوره (محلات بس)
  const hot = fresh && lv.mode !== 'factory' ? [...(lv.hot ?? []), fresh.item] : lv.hot;
  return { ...lv, items, twist, hot };
}

export const LEVELS: LevelDef[] = BASE_LEVELS.map(extend);
