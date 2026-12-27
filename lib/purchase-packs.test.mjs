import assert from "node:assert/strict";
import test from "node:test";

import { packQuantity, savedUnitCost, unitCostFromTotal } from "./purchase-packs.ts";
import { findRepeatedPurchase } from "./repeated-purchase.ts";

/** What Postgres does: trunc(qty * cost, 3) on exact decimals. */
function serverMilli(qty, cost) {
  const e10 = BigInt(Math.round(cost * 1e10));
  return Number((BigInt(Math.round(qty * 100)) * e10) / 10n ** 9n);
}

test("every box price comes back exact from the cost per unit", () => {
  for (const units of [3, 6, 7, 12, 24, 30, 48, 100, 144, 360]) {
    for (let cents = 1; cents <= 12000; cents += 7) {
      const cost = unitCostFromTotal(cents / 100, units);
      assert.equal(serverMilli(units, cost), cents * 10, `${cents}c / ${units}`);
    }
  }
});

test("a saved carton keeps its real cost when read back", () => {
  const cost = savedUnitCost({ unit_cost: 0.16, line_total: 4.75, quantity: 30 });
  assert.equal(serverMilli(30, cost), 4750);
  assert.equal(savedUnitCost({ unit_cost: 1.75, line_total: 7, quantity: 4 }), 1.75);
  assert.equal(savedUnitCost({ unit_cost: 5, line_total: 7, quantity: 4 }), 5);
  assert.equal(savedUnitCost({ unit_cost: 0, line_total: 0, quantity: 4 }), 0);
});

test("boxes become units", () => {
  assert.equal(packQuantity("2", "30"), 60);
  assert.equal(packQuantity("1", "12.5"), 12.5);
  assert.equal(packQuantity("1", ""), null);
  assert.equal(packQuantity("1.5", "30"), null);
  assert.equal(packQuantity("0", "30"), null);
});

const milk = { product_id: "milk", quantity: 4 };
const saved = {
  id: "p1",
  date: "2026-07-19T15:00:00Z",
  supplier_id: "s1",
  total: 7,
  receipt_status: "received",
  items: [milk, { product_id: "bread", quantity: 1 }],
};
const draft = { date: "2026-07-20T20:00:00Z", supplier_id: null, items: [milk] };

test("the same products and quantities within 3 days count as repeated", () => {
  assert.equal(findRepeatedPurchase(draft, [saved])?.id, "p1");
  const split = [{ product_id: "milk", quantity: 1 }, { product_id: "milk", quantity: 3 }];
  assert.equal(findRepeatedPurchase({ ...draft, items: split }, [saved])?.id, "p1");
});

test("other purchases do not raise the warning", () => {
  const no = (d, p = {}) => assert.equal(findRepeatedPurchase({ ...draft, ...d }, [{ ...saved, ...p }]), null);
  no({ items: [{ product_id: "milk", quantity: 5 }] });
  no({ items: [milk, { product_id: "eggs", quantity: 30 }] });
  no({ supplier_id: "s2" });
  no({ date: "2026-07-23T15:00:00Z" });
  no({}, { receipt_status: "cancelled" });
  no({ items: [] });
});
