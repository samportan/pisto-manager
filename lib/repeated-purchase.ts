/** In 516 real purchases, 3 days flags 3 as repeated; 7 days would flag 16. */
export const REPEATED_PURCHASE_DAYS = 3;

export type RecentPurchase = {
  id: string;
  date: string;
  supplier_id: string | null;
  total: number;
  receipt_status: string;
  items: { product_id: string; quantity: number }[];
};

function quantities(items: { product_id: string; quantity: number }[]) {
  const map = new Map<string, number>();
  for (const item of items) {
    map.set(item.product_id, (map.get(item.product_id) ?? 0) + Number(item.quantity));
  }
  return map;
}

/**
 * An earlier purchase that already has everything in the new one, in the same
 * quantities. Different known suppliers mean different purchases.
 */
export function findRepeatedPurchase(
  draft: {
    date: string;
    supplier_id: string | null;
    items: { product_id: string; quantity: number }[];
  },
  recent: RecentPurchase[]
): RecentPurchase | null {
  const wanted = quantities(draft.items);
  if (wanted.size === 0) return null;
  const at = Date.parse(draft.date);
  const gap = (p: RecentPurchase) => Math.abs(Date.parse(p.date) - at);

  const matches = recent.filter((purchase) => {
    if (purchase.receipt_status === "cancelled") return false;
    if (gap(purchase) > REPEATED_PURCHASE_DAYS * 86_400_000) return false;
    if (draft.supplier_id && purchase.supplier_id && draft.supplier_id !== purchase.supplier_id) {
      return false;
    }
    const had = quantities(purchase.items);
    return [...wanted].every(([id, qty]) => Math.abs((had.get(id) ?? 0) - qty) < 0.005);
  });
  return matches.sort((a, b) => gap(a) - gap(b))[0] ?? null;
}
