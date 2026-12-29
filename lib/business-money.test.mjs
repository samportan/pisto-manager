import assert from "node:assert/strict";
import { before, test } from "node:test";

import { createStore, createTestDatabase } from "../scripts/test-database.mjs";

let db;
before(async () => {
  db = await createTestDatabase();
});

const cents = (value) => Math.round(Number(value) * 100) / 100;

/** A new store with rice: costs 0.60, sells for 1.00. */
async function riceStore() {
  const store = await createStore(db, "Tienda");
  const rice = await store.product("Arroz", { cost: 0.6, price: 1, stock: 100 });
  return {
    ...store,
    rice,
    sellRice: (quantity, options) => store.sell([{ product_id: rice, quantity, unit_price: 1 }], options),
    buyRice: (quantity, unit_cost, options) => store.buy([{ product_id: rice, quantity, unit_cost }], options),
    stock: async () => Number(await store.one("select stock from products where id = $1", [rice])),
    owed: async () => store.one("select get_customer_balances_agg($1)", [store.orgId]),
    owedToSuppliers: async () => store.one("select get_supplier_balances_agg($1)", [store.orgId]),
    count: (cash, bank = 0) =>
      store.query(
        "insert into cash_counts (user_id, organization_id, cash_amount, bank_amount) values ($1, $2, $3, $4)",
        [store.userId, store.orgId, cash, bank]
      ),
  };
}

const minutesFromNow = (minutes) => new Date(Date.now() + minutes * 60_000);

test("profit: sales minus the cost of what was sold, then each kind of expense", async () => {
  const s = await riceStore();
  await s.sellRice(10);
  await s.spend(1, "operating");
  await s.spend(0.5, "financial");
  await s.spend(2, "personal");
  const { pnl } = await s.overview();
  assert.equal(cents(pnl.revenue), 10);
  assert.equal(cents(pnl.cogs), 6);
  assert.equal(cents(pnl.gross_profit), 4);
  assert.equal(cents(pnl.store_profit), 2.5);
  assert.equal(cents(pnl.net_profit), 0.5);
});

test("profit: buying stock does not lower it, but the new cost counts from the next sale", async () => {
  const s = await riceStore();
  await s.sellRice(10);
  await s.buyRice(50, 0.7);
  assert.equal(cents((await s.overview()).pnl.gross_profit), 4);
  await s.sellRice(10, { date: minutesFromNow(1) });
  assert.equal(cents((await s.overview()).pnl.gross_profit), 7);
});

test("profit: a unit cost with many decimals is not rounded", async () => {
  const s = await riceStore();
  await s.buyRice(30, 4.75 / 30);
  await s.sellRice(30, { date: minutesFromNow(1) });
  assert.equal(cents((await s.overview()).pnl.cogs), 4.75);
});

test("profit: a credit sale counts in full the day it is made, and paying it adds nothing", async () => {
  const s = await riceStore();
  const ana = await s.contact("Ana");
  await s.sellRice(10, { customer: ana, paid: 0 });
  const before = (await s.overview()).pnl;
  assert.equal(cents(before.gross_profit), 4);
  assert.equal(cents(before.credit_pending), 10);
  await s.query("select record_customer_payment($1, $2, 10, 'cash', now(), null)", [s.orgId, ana]);
  const after = (await s.overview()).pnl;
  assert.equal(cents(after.gross_profit), 4);
  assert.equal(cents(after.credit_pending), 0);
});

test("profit: goods for personal use are shown apart and not deducted", async () => {
  const s = await riceStore();
  await s.query("select create_stock_adjustment($1, $2, -5, 'personal_use', null)", [s.orgId, s.rice]);
  const { pnl } = await s.overview();
  assert.equal(cents(pnl.personal_use_goods), 3);
  assert.equal(cents(pnl.net_profit), 0);
});

test("customer debt: a payment settles the oldest sale first", async () => {
  const s = await riceStore();
  const ana = await s.contact("Ana");
  const newer = await s.sellRice(20, { customer: ana, paid: 0, date: minutesFromNow(-10) });
  const older = await s.sellRice(10, { customer: ana, paid: 4, date: minutesFromNow(-20) });
  assert.deepEqual(await s.owed(), [{ customer_id: ana, balance_due: 26, open_sale_count: 2 }]);

  const paid = await s.one("select record_customer_payment($1, $2, 11, 'cash', now(), null)", [s.orgId, ana]);
  assert.deepEqual(paid.allocations.map((a) => [a.sale_id, cents(a.amount)]), [[older, 6], [newer, 5]]);
  assert.deepEqual(await s.owed(), [{ customer_id: ana, balance_due: 15, open_sale_count: 1 }]);
  assert.equal(cents((await s.overview()).accounts_receivable), 15);
});

test("customer debt: paying more than is owed is refused and changes nothing", async () => {
  const s = await riceStore();
  const ana = await s.contact("Ana");
  await s.sellRice(10, { customer: ana, paid: 0 });
  await assert.rejects(
    s.query("select record_customer_payment($1, $2, 10.01, 'cash', now(), null)", [s.orgId, ana]),
    /exceeds balance/
  );
  assert.equal((await s.owed())[0].balance_due, 10);
  assert.equal(cents((await s.overview()).cash_position.cash_balance), 0);
});

test("customer debt: a credit sale needs a customer", async () => {
  const s = await riceStore();
  await assert.rejects(s.sellRice(1, { paid: 0 }), /Customer required/);
  assert.equal(await s.stock(), 100);
});

test("supplier debt: what is owed goes down with each payment", async () => {
  const s = await riceStore();
  const supplier = await s.contact("Proveedor", "supplier");
  await s.buyRice(50, 0.7, { supplier, paid: 5 });
  assert.equal((await s.owedToSuppliers())[0].balance_due, 30);
  await s.query("select record_supplier_payment($1, $2, 12.5, 'cash', now(), null, null)", [s.orgId, supplier]);
  assert.equal((await s.owedToSuppliers())[0].balance_due, 17.5);
  assert.equal(cents((await s.overview()).cash_position.cash_balance), -17.5);
});

test("cash: cash and bank are kept apart and each payment counts once", async () => {
  const s = await riceStore();
  const ana = await s.contact("Ana");
  await s.sellRice(10);
  await s.sellRice(20, { method: "card", surcharge: true });
  await s.sellRice(10, { customer: ana, paid: 4 });
  await s.query("select record_customer_payment($1, $2, 3, 'transfer', now(), null)", [s.orgId, ana]);
  await s.buyRice(10, 0.7);
  await s.spend(1, "operating");
  await s.spend(2, "financial", "bank");
  const { cash_position: cash } = await s.overview();
  assert.equal(cents(cash.cash_balance), 6); // 10 + 4 - 7 - 1
  assert.equal(cents(cash.bank_balance), 22); // 21 + 3 - 2
  assert.equal(cents(cash.available_balance), 28);
});

test("cash: starts from the last count and adds only what came later", async () => {
  const s = await riceStore();
  await s.sellRice(10, { date: minutesFromNow(-5) });
  await s.count(50, 20);
  await s.sellRice(5, { date: minutesFromNow(1) });
  const { cash_position: cash } = await s.overview();
  assert.equal(cents(cash.cash_balance), 55);
  assert.equal(cents(cash.bank_balance), 20);
});

test("deleting a sale gives back the stock and removes its debt, cash and profit", async () => {
  const s = await riceStore();
  const ana = await s.contact("Ana");
  const sale = await s.sellRice(10, { customer: ana, paid: 4 });
  assert.equal(await s.stock(), 90);
  await s.query("select soft_delete_sale($1)", [sale]);
  const { pnl, cash_position: cash } = await s.overview();
  assert.equal(await s.stock(), 100);
  assert.deepEqual(await s.owed(), []);
  assert.equal(cents(cash.cash_balance), 0);
  assert.equal(cents(pnl.net_profit), 0);
});

test("a sale that fails halfway saves nothing", async () => {
  const s = await riceStore();
  const beans = await s.product("Frijol", { cost: 1, price: 2, stock: 1 });
  await assert.rejects(
    s.sell([
      { product_id: s.rice, quantity: 1, unit_price: 1 },
      { product_id: beans, quantity: 2, unit_price: 2 },
    ]),
    /Insufficient stock/
  );
  assert.equal(await s.stock(), 100);
  assert.equal(cents((await s.overview()).pnl.revenue), 0);
});

// Known gaps, pending Samuel's decision. They run and are reported, but do not fail the suite.

test("cash: deleting a sale from before the last count takes its money out", { todo: true }, async () => {
  const s = await riceStore();
  const sale = await s.sellRice(10, { date: minutesFromNow(-5) });
  await s.count(10);
  await s.query("select soft_delete_sale($1)", [sale]);
  assert.equal(cents((await s.overview()).cash_position.cash_balance), 0);
});

test("cash and sales agree when a weighed product gives a fraction of a cent", { todo: true }, async () => {
  const s = await riceStore();
  const cheese = await s.product("Queso", { cost: 0.5, price: 1.25, stock: 10 });
  await s.sell([{ product_id: cheese, quantity: 0.75, unit_price: 1.25 }]);
  const { pnl, cash_position: cash } = await s.overview();
  assert.equal(Number(cash.cash_balance), Number(pnl.revenue));
});

test("profit: delivery charged on a purchase lowers it at some point", { todo: true }, async () => {
  const s = await riceStore();
  await s.buyRice(10, 0.6, { fees: 2 });
  await s.sellRice(110, { date: minutesFromNow(1) });
  assert.equal(cents((await s.overview()).pnl.gross_profit), 42);
});
