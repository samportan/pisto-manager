import assert from "node:assert/strict";
import test from "node:test";

import { rankProducts, setCartQuantity, unsoldCostByProduct } from "./quick-sell.ts";

const products = [
  { id: "a", name: "Arroz", cost_price: 1 },
  { id: "h", name: "Huevos", cost_price: 0.15 },
  { id: "p", name: "Pepsi", cost_price: 0.94 },
  { id: "z", name: "Azúcar", cost_price: 0 },
];

test("cart adds, updates, rounds and removes without changing the original", () => {
  const empty = new Map();
  const one = setCartQuantity(empty, "a", 1);
  assert.equal(empty.size, 0);
  assert.deepEqual([...setCartQuantity(one, "a", 0.1 + 0.2)], [["a", 0.3]]);
  assert.equal(setCartQuantity(one, "a", 0).size, 0);
  assert.equal(setCartQuantity(one, "a", Number.NaN).size, 0);
});

test("ranking uses the first score, then the next, then the name", () => {
  const house = new Map([["p", 5]]);
  const sold = new Map([["h", 50], ["p", 1]]);
  assert.deepEqual(
    rankProducts(products, house, sold).map((p) => p.id),
    ["p", "h", "a", "z"]
  );
});

test("unsold cost nets corrections and skips unknown or free products", () => {
  const totals = unsoldCostByProduct(
    [
      { product_id: "h", quantity_delta: -10 },
      { product_id: "h", quantity_delta: 2 },
      { product_id: "z", quantity_delta: -3 },
      { product_id: "gone", quantity_delta: -3 },
    ],
    products
  );
  assert.deepEqual([...totals.keys()], ["h"]);
  assert.ok(Math.abs(totals.get("h") - 1.2) < 1e-9);
});
