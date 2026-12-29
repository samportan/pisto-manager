import assert from "node:assert/strict";
import { before, test } from "node:test";

import { createStore, createTestDatabase, queryAs } from "../scripts/test-database.mjs";

const TIMEZONE = "America/El_Salvador";
const TABLES = [
  "cash_counts", "contacts", "expenses", "organization_users", "organizations", "products",
  "profiles", "purchase_items", "purchase_payments", "purchases", "sale_items",
  "sale_payments", "sales", "stock_movements",
];

let db, mine, other, rice, ana, supplier, sale, purchase, otherRice;

before(async () => {
  db = await createTestDatabase();
  mine = await createStore(db, "Mi tienda");
  other = await createStore(db, "Otra tienda");
  rice = await mine.product("Arroz", { cost: 0.6, price: 1, stock: 100 });
  ana = await mine.contact("Ana");
  supplier = await mine.contact("Proveedor", "supplier");
  sale = await mine.sell([{ product_id: rice, quantity: 10, unit_price: 1 }], { customer: ana, paid: 4 });
  purchase = await mine.buy([{ product_id: rice, quantity: 10, unit_cost: 0.7 }], { supplier, paid: 2 });
  await mine.spend(1, "operating");
  await mine.query("insert into cash_counts (user_id, organization_id, cash_amount) values ($1, $2, 50)", [
    mine.userId, mine.orgId,
  ]);
  otherRice = await other.product("Arroz ajeno", { cost: 1, price: 2, stock: 5 });
});

test("every table with a store in it is covered here", async () => {
  const { rows } = await db.query(
    `select c.relname from pg_class c join pg_attribute a on a.attrelid = c.oid
     where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and a.attname = 'organization_id'`
  );
  assert.deepEqual(rows.map((r) => r.relname).filter((name) => !TABLES.includes(name)), []);
});

test("every table has row level security", async () => {
  const { rows } = await db.query(
    `select relname from pg_class
     where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`
  );
  assert.deepEqual(rows, []);
});

for (const table of TABLES) {
  test(`${table}: the owner sees their rows, the other store and visitors do not`, async () => {
    const own = await mine.query(`select to_jsonb(t) as row from ${table} t`);
    assert.ok(own.length > 0, "the owner must see something, or this proves nothing");
    const ownRows = new Set(own.map((r) => JSON.stringify(r.row)));
    const seen = await other.query(`select to_jsonb(t) as row from ${table} t`);
    assert.deepEqual(seen.filter((r) => ownRows.has(JSON.stringify(r.row))), []);
    const visitor = await queryAs(db, null, `select * from ${table}`).catch((error) => {
      assert.match(error.message, /permission denied/);
      return [];
    });
    assert.deepEqual(visitor, []);
  });
}

test("another store cannot change or delete rows", async () => {
  const attempts = [
    ["products", "name = 'x'"], ["contacts", "name = 'x'"], ["sales", "total = 0"],
    ["purchases", "total = 0"], ["expenses", "amount = 1"], ["sale_payments", "amount = 1"],
    ["purchase_payments", "amount = 1"], ["organization_users", "role = 'viewer'"],
  ];
  for (const [table, change] of attempts) {
    const updated = await other.query(
      `update ${table} set ${change} where organization_id = $1 returning 1`, [mine.orgId]
    );
    const deleted = await other.query(
      `delete from ${table} where organization_id = $1 returning 1`, [mine.orgId]
    );
    assert.deepEqual([updated.length, deleted.length], [0, 0], table);
  }
});

test("another store cannot add itself or its rows to this store", async () => {
  const blocked = /row-level security/;
  await assert.rejects(
    other.query("insert into organization_users values ($1, $2, 'owner')", [mine.orgId, other.userId]), blocked);
  for (const sql of [
    "insert into products (user_id, organization_id, name) values ($2, $1, 'x')",
    "insert into sales (user_id, organization_id, total) values ($2, $1, 1)",
    "insert into purchases (user_id, organization_id, total) values ($2, $1, 1)",
    "insert into cash_counts (user_id, organization_id, cash_amount) values ($2, $1, 1)",
  ]) {
    await assert.rejects(other.query(sql, [mine.orgId, other.userId]), blocked, sql);
  }
});

test("reports and actions refuse a store that is not yours", async () => {
  const calls = [
    ["get_business_overview($1, $2, 'all_time')", [mine.orgId, TIMEZONE]],
    ["get_sale_insights($1, 'all_time', $2, 5, 'x')", [mine.orgId, TIMEZONE]],
    ["get_product_insights($1, 'all_time', $2)", [mine.orgId, TIMEZONE]],
    ["get_customer_balances_agg($1)", [mine.orgId]],
    ["get_supplier_balances_agg($1)", [mine.orgId]],
    ["list_sales_paginated($1, 1, 10, null, null, null, null, null, null)", [mine.orgId]],
    ["list_purchases_paginated($1, 1, 10, null, null, null, null, null, null)", [mine.orgId]],
    ["record_customer_payment($1, $2, 1, 'cash', now(), null)", [mine.orgId, ana]],
    ["record_supplier_payment($1, $2, 1, 'cash', now(), null, null)", [mine.orgId, supplier]],
    ["record_sale_payment($1, 1, 'cash', now(), null)", [sale]],
    ["record_purchase_payment($1, 1, 'cash', now(), null)", [purchase]],
    ["create_stock_adjustment($1, $2, 1, 'gift', null)", [mine.orgId, rice]],
    ["soft_delete_sale($1)", [sale]],
    ["soft_delete_purchase($1)", [purchase]],
  ];
  for (const [call, params] of calls) {
    await assert.rejects(other.query(`select ${call}`, params), /No access to organization|Forbidden/, call);
    await assert.rejects(queryAs(db, null, `select ${call}`, params), /permission denied/, call);
  }
});

test("a document cannot name another store's customer or supplier", async () => {
  const line = [{ product_id: otherRice, quantity: 1, unit_price: 2, unit_cost: 1 }];
  await assert.rejects(other.sell(line, { customer: ana, paid: 0 }), /Contact not found/);
  await assert.rejects(other.buy(line, { supplier, paid: 0 }), /Contact not found/);
  await assert.rejects(
    other.query("insert into sales (user_id, organization_id, customer_id) values ($1, $2, $3)", [
      other.userId, other.orgId, ana,
    ]), /Contact not found/);
  const own = await other.sell(line);
  await assert.rejects(
    other.query("update sales set customer_id = $1 where id = $2", [ana, own]), /Contact not found/);
});

test("a document cannot name another store's product, nor change its cost", async () => {
  const line = [{ product_id: rice, quantity: 1, unit_price: 1, unit_cost: 999 }];
  await assert.rejects(other.sell(line), /Product not found/);
  await assert.rejects(other.buy(line), /Product not found/);

  const ownPurchase = await other.buy([{ product_id: otherRice, quantity: 1, unit_cost: 1 }]);
  await assert.rejects(
    other.query(
      `insert into purchase_items (purchase_id, product_id, quantity, quantity_ordered, unit_cost, line_total)
       values ($1, $2, 1, 1, 999, 999)`, [ownPurchase, rice]), /Product not found/);
  await assert.rejects(
    other.query("update purchase_items set product_id = $1, unit_cost = 999 where purchase_id = $2", [
      rice, ownPurchase,
    ]), /Product not found/);
  const ownSale = await other.sell([{ product_id: otherRice, quantity: 1, unit_price: 2 }]);
  await assert.rejects(
    other.query(
      `insert into sale_items (sale_id, product_id, quantity, unit_price, line_total)
       values ($1, $2, 1, 1, 1)`, [ownSale, rice]), /Product not found/);
});

test("everyday documents of the same store still go through", async () => {
  const lines = (quantity) => JSON.stringify([{ product_id: rice, quantity, unit_cost: 0.7 }]);
  const pending = await mine.one(
    "select (create_purchase_with_items($1, $2, now(), null, 'pending', $3, null, 'cash', null, 0, null)).id",
    [mine.orgId, supplier, lines(5)]
  );
  await mine.query("select update_pending_purchase($1, $2, now(), null, $3, null, 0, null)", [pending, supplier, lines(6)]);
  await mine.query("select receive_purchase($1, $2, now(), null, 'cash', 1, 0, null)", [pending, lines(6)]);
  await mine.query("select update_received_purchase($1, $2, now(), null, $3, 0, null)", [pending, supplier, lines(7)]);
  await mine.query("select record_supplier_payment($1, $2, 1, 'cash', now(), null, null)", [mine.orgId, supplier]);
  await mine.query("select record_customer_payment($1, $2, 1, 'cash', now(), null)", [mine.orgId, ana]);

  await mine.query("update contacts set deleted_at = now() where id = $1", [ana]);
  await mine.query("select record_sale_payment($1, 1, 'cash', now(), null)", [sale]);
  await mine.query("select soft_delete_sale($1)", [sale]);
  await mine.sell([{ product_id: rice, quantity: 1, unit_price: 1 }]);
});
