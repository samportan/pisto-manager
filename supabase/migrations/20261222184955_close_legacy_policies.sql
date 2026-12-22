-- Close access left open by policies created in the Supabase dashboard.
--
-- Postgres ORs permissive policies together, so the old dashboard policies
-- ("Enable read access for all users", ...) silently cancelled the stricter
-- org-scoped ones from 20260706140000. In practice:
--   * anyone holding the public anon key could read every purchase_items row,
--   * any signed-in user could add themselves to any organization,
--   * any signed-in user could insert rows tagged with another organization.
--
-- This migration only changes policies and function grants. It does not read,
-- update or delete business data. The deployed app keeps working: it writes
-- documents and payments through SECURITY DEFINER RPCs.

-- ---------------------------------------------------------------------------
-- 1. Drop dashboard policies already covered by the *_org policies
-- ---------------------------------------------------------------------------

drop policy if exists "Enable read access for all users" on public.purchase_items;
drop policy if exists "Enable insert for authenticated users only" on public.purchase_items;

drop policy if exists "Enable insert for users based on user_id" on public.products;
drop policy if exists "Enable users to view their own data only" on public.products;
drop policy if exists "UPDATE THEIR OWN" on public.products;

drop policy if exists "Enable insert for users based on user_id" on public.contacts;
drop policy if exists "Enable users to view their own data only" on public.contacts;

drop policy if exists "Enable insert for users based on user_id" on public.sales;
drop policy if exists "Enable users to view their own data only" on public.sales;
drop policy if exists "update their own" on public.sales;

drop policy if exists "Enable delete for users based on user_id" on public.purchases;
drop policy if exists "Enable insert for users based on user_id" on public.purchases;
drop policy if exists "Enable users to view their own data only" on public.purchases;
drop policy if exists "edit their own" on public.purchases;

-- ---------------------------------------------------------------------------
-- 2. Membership: you can only add yourself, as owner, to a business you own
-- ---------------------------------------------------------------------------

drop policy if exists "Enable insert for users based on user_id" on public.organization_users;
drop policy if exists org_users_insert on public.organization_users;
create policy org_users_insert on public.organization_users
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and role = 'owner'
    and exists (
      select 1 from public.organizations o
      where o.id = organization_id
        and o.owner_user_id = (select auth.uid())
    )
  );

-- ---------------------------------------------------------------------------
-- 3. Payments are written only by RPCs, which keep amount_paid in sync
-- ---------------------------------------------------------------------------

drop policy if exists sale_payments_insert on public.sale_payments;
drop policy if exists purchase_payments_insert on public.purchase_payments;

-- ---------------------------------------------------------------------------
-- 4. Business RPCs require a session
-- ---------------------------------------------------------------------------
-- user_has_org_access stays callable by anon: RLS policies evaluate it, and for
-- anon it returns false (empty result) instead of raising a permission error.

do $$
declare
  f regprocedure;
begin
  for f in
    select p.oid::regprocedure
    from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and p.proname = any (array[
        'cancel_pending_purchase',
        'create_purchase_with_items',
        'create_sale_with_items',
        'create_stock_adjustment',
        'get_business_overview',
        'get_customer_balances_agg',
        'get_product_insights',
        'get_sale_insights',
        'get_user_month_expense_total',
        'list_purchases_paginated',
        'list_sales_paginated',
        'receive_purchase',
        'record_customer_payment',
        'record_purchase_payment',
        'record_sale_payment',
        'soft_delete_purchase',
        'soft_delete_sale',
        'update_pending_purchase',
        'update_received_purchase'
      ])
  loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
