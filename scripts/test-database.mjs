/**
 * A throwaway Postgres in memory with the store's real structure, for lib/*.test.mjs.
 * It never connects to Supabase. Migrations newer than the saved structure run on top.
 */
import { readdirSync, readFileSync } from "node:fs";

import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";

const SUPABASE = new URL("../supabase/", import.meta.url);
/** Last migration already included in supabase/test-schema.sql. */
const SCHEMA_VERSION = "20261228020000";

/** What Supabase provides before any table of ours exists. */
const PLATFORM = `
  create role anon;
  create role authenticated;
  create role service_role;
  create schema auth;
  create table auth.users (id uuid primary key, raw_user_meta_data jsonb default '{}');
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
  create extension pg_trgm;
  set check_function_bodies = off;
`;

export async function createTestDatabase() {
  const db = new PGlite({ extensions: { pg_trgm } });
  await db.exec(PLATFORM);
  await db.exec(readFileSync(new URL("test-schema.sql", SUPABASE), "utf8"));
  const newer = readdirSync(new URL("migrations/", SUPABASE))
    .filter((file) => file.endsWith(".sql") && file.slice(0, 14) > SCHEMA_VERSION)
    .sort();
  for (const file of newer) {
    await db.exec(readFileSync(new URL(`migrations/${file}`, SUPABASE), "utf8"));
  }
  return db;
}

/** Runs one query as a signed-in user (or as a visitor with no session), with their permissions. */
export function queryAs(db, userId, sql, params = []) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [userId ?? ""]);
    await tx.exec(`set local role ${userId ? "authenticated" : "anon"}`);
    return (await tx.query(sql, params)).rows;
  });
}

/** Creates a user with their own store and returns shortcuts that act as that user. */
export async function createStore(db, name) {
  const userId = crypto.randomUUID();
  const orgId = crypto.randomUUID();
  await db.query("insert into auth.users (id) values ($1)", [userId]);
  await db.query(
    "insert into profiles (id, first_name) values ($1, $2) on conflict (id) do nothing",
    [userId, name]
  );

  const query = (sql, params) => queryAs(db, userId, sql, params);
  const one = async (sql, params) => Object.values((await query(sql, params))[0])[0];
  const items = (lines) => JSON.stringify(lines);

  await query(
    "insert into organizations (id, owner_user_id, name, type) values ($1, $2, $3, 'business')",
    [orgId, userId, name]
  );
  await query("insert into organization_users values ($1, $2, 'owner')", [orgId, userId]);

  return {
    userId,
    orgId,
    query,
    one,
    product: (productName, { cost = 0, price = 0, stock = 0 } = {}) =>
      one(
        `insert into products (user_id, organization_id, name, cost_price, sale_price, stock)
         values ($1, $2, $3, $4, $5, $6) returning id`,
        [userId, orgId, productName, cost, price, stock]
      ),
    contact: (contactName, type = "customer") =>
      one(
        `insert into contacts (user_id, organization_id, name, type)
         values ($1, $2, $3, $4) returning id`,
        [userId, orgId, contactName, type]
      ),
    sell: (lines, { customer = null, paid = null, method = "cash", surcharge = false, date = new Date() } = {}) =>
      one("select (create_sale_with_items($1, $2, $3, null, $4, $5, $6, $7)).id", [
        orgId, customer, date, method, surcharge, paid, items(lines),
      ]),
    buy: (lines, { supplier = null, paid = null, method = "cash", fees = 0, date = new Date() } = {}) =>
      one(
        "select (create_purchase_with_items($1, $2, $3, null, 'received', $4, null, $5, $6, $7, null)).id",
        [orgId, supplier, date, items(lines), method, paid, fees]
      ),
    spend: (amount, category, method = "sales_cash") =>
      query(
        `insert into expenses (user_id, organization_id, amount, category, subcategory, payment_method)
         values ($1, $2, $3, $4, 'prueba', $5)`,
        [userId, orgId, amount, category, method]
      ),
    overview: () => one("select get_business_overview($1, 'America/El_Salvador', 'all_time')", [orgId]),
  };
}
