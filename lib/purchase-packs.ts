/**
 * Buying by the box: the owner types boxes, what each one brings and what each one cost.
 * Stock and cost are always saved per unit.
 */

const COST_FACTOR = 1e10;

/**
 * Cost per unit that gives `total` back when multiplied by `quantity`.
 * Rounded up at the 10th decimal: the database truncates the product to
 * 3 decimals, so rounding down would lose a tenth of a cent ($4.75 / 30).
 */
export function unitCostFromTotal(total: number, quantity: number): number {
  if (!(quantity > 0) || !(total > 0)) return 0;
  return Math.ceil((total / quantity) * COST_FACTOR - 1e-4) / COST_FACTOR;
}

/**
 * The database keeps unit costs in whole cents, so an egg from a $4.75 carton reads
 * back as $0.16. The line total is right: recover the real cost from it, or editing
 * and receiving a purchase would change what it cost.
 */
export function savedUnitCost(row: {
  unit_cost: number;
  line_total: number;
  quantity: number;
}): number {
  const unit = Number(row.unit_cost) || 0;
  const total = Number(row.line_total) || 0;
  const quantity = Number(row.quantity) || 0;
  if (!(quantity > 0) || !(total > 0)) return unit;
  if (Math.abs(unit * quantity - total) < 0.005) return unit;
  // A gap wider than cent rounding is not ours to explain: keep what was saved.
  if (Math.abs(unit - total / quantity) > 0.0101) return unit;
  return unitCostFromTotal(total, quantity);
}

/** Units that come in, or null while "what each box brings" is missing or wrong. */
export function packQuantity(boxes: string, unitsPerBox: string): number | null {
  const count = Number(boxes);
  const each = Number(unitsPerBox);
  if (!Number.isInteger(count) || count <= 0) return null;
  if (!Number.isFinite(each) || each <= 0) return null;
  return Math.round(count * each * 100) / 100;
}

export type RememberedPack = { units: string; cost: string; byBox: boolean };

const STORAGE_KEY = "pisto-purchase-packs";

function readPacks(): Record<string, RememberedPack> {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    return parsed && typeof parsed === "object" ? (parsed as Record<string, RememberedPack>) : {};
  } catch {
    return {};
  }
}

/** What each box brought last time, on this device. */
export function rememberedPack(productId: string): RememberedPack | null {
  const pack = readPacks()[productId];
  return pack && Number(pack.units) > 0 ? pack : null;
}

export function rememberPacks(
  rows: { product_id: string; pack: string | null; unit_cost: string }[]
) {
  const packs = readPacks();
  for (const row of rows) {
    if (!row.product_id) continue;
    if (row.pack !== null) {
      packs[row.product_id] = { units: row.pack, cost: row.unit_cost, byBox: true };
    } else if (packs[row.product_id]) {
      packs[row.product_id] = { ...packs[row.product_id], byBox: false };
    }
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(packs));
  } catch {
    // Private mode or full storage: the owner types it again next time.
  }
}
