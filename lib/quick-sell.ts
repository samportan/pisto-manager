import type { Product } from "@/lib/db/products";

/** Product id -> quantity picked. Keeps the order in which products were tapped. */
export type Cart = ReadonlyMap<string, number>;

export function setCartQuantity(cart: Cart, productId: string, quantity: number): Cart {
  const next = new Map(cart);
  const rounded = Math.round(quantity * 1000) / 1000;
  if (Number.isFinite(rounded) && rounded > 0) next.set(productId, rounded);
  else next.delete(productId);
  return next;
}

/**
 * Highest score first; products without a score follow, by name.
 * `scores` go in order of priority: later ones only break ties.
 */
export function rankProducts<T extends Pick<Product, "id" | "name">>(
  products: T[],
  ...scores: ReadonlyMap<string, number>[]
): T[] {
  return products.slice().sort((a, b) => {
    for (const score of scores) {
      const diff = (score.get(b.id) ?? 0) - (score.get(a.id) ?? 0);
      if (diff !== 0) return diff;
    }
    return a.name.localeCompare(b.name);
  });
}

/** Cost of what left the shelf without a sale, per product. */
export function unsoldCostByProduct(
  movements: { product_id: string; quantity_delta: number }[],
  products: Pick<Product, "id" | "cost_price">[]
): Map<string, number> {
  const costs = new Map(products.map((p) => [p.id, Number(p.cost_price) || 0]));
  const totals = new Map<string, number>();
  for (const { product_id, quantity_delta } of movements) {
    const cost = costs.get(product_id);
    if (!cost) continue;
    totals.set(product_id, (totals.get(product_id) ?? 0) - quantity_delta * cost);
  }
  return totals;
}
