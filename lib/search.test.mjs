import assert from "node:assert/strict";
import { test } from "node:test";

import { matchesSearch } from "./search.ts";

test("finds without accents or capitals, in any word order", () => {
  assert.ok(matchesSearch("azucar", "Azúcar blanca 1 lb"));
  assert.ok(matchesSearch("lb AZÚCAR", "Azúcar blanca 1 lb"));
  assert.ok(matchesSearch("  ", "Azúcar"));
  assert.ok(matchesSearch("7501", "Coca Cola", null, "7501055300075"));
});

test("every word has to appear", () => {
  assert.ok(!matchesSearch("azucar morena", "Azúcar blanca"));
  assert.ok(!matchesSearch("null", "Azúcar", null));
});
