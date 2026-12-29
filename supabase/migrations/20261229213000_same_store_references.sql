-- A document can only name customers, suppliers and products of its own store.
--
-- Before, only the document itself was checked. Someone who knew the internal id of
-- another store's record could put it in a sale or purchase of their own and:
--   * read that customer's name, or that product's name, stock and cost, in reports;
--   * record a purchase of that product, which changed its cost (and so the profit)
--     in the other store.
--
-- Triggers cover both the database functions and direct writes. Saved rows are not
-- read or changed; updates that leave the reference alone are not checked.

set lock_timeout = '5s';

create or replace function public.guard_document_contact()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_column text := tg_argv[0];
  v_contact uuid := (to_jsonb(new) ->> v_column)::uuid;
begin
  if v_contact is null then
    return new;
  end if;
  if tg_op = 'UPDATE'
     and v_contact is not distinct from (to_jsonb(old) ->> v_column)::uuid
     and new.organization_id is not distinct from old.organization_id then
    return new;
  end if;

  if not exists (
    select 1 from public.contacts c
    where c.id = v_contact
      and c.organization_id is not distinct from new.organization_id
  ) then
    raise exception 'Contact not found';
  end if;
  return new;
end;
$$;

create or replace function public.guard_line_product()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_found boolean;
begin
  if tg_table_name = 'sale_items' then
    if tg_op = 'UPDATE' and new.product_id = old.product_id and new.sale_id = old.sale_id then
      return new;
    end if;
    select exists (
      select 1 from public.sales d
      join public.products p on p.organization_id is not distinct from d.organization_id
      where d.id = new.sale_id and p.id = new.product_id
    ) into v_found;
  else
    if tg_op = 'UPDATE' and new.product_id = old.product_id and new.purchase_id = old.purchase_id then
      return new;
    end if;
    select exists (
      select 1 from public.purchases d
      join public.products p on p.organization_id is not distinct from d.organization_id
      where d.id = new.purchase_id and p.id = new.product_id
    ) into v_found;
  end if;

  if not v_found then
    raise exception 'Product not found';
  end if;
  return new;
end;
$$;

revoke execute on function public.guard_document_contact() from public, anon, authenticated;
revoke execute on function public.guard_line_product() from public, anon, authenticated;

drop trigger if exists sales_same_store on public.sales;
create trigger sales_same_store
  before insert or update on public.sales
  for each row execute function public.guard_document_contact('customer_id');

drop trigger if exists purchases_same_store on public.purchases;
create trigger purchases_same_store
  before insert or update on public.purchases
  for each row execute function public.guard_document_contact('supplier_id');

-- Named to run before sale_items_set_cost, which reads the product's cost.
drop trigger if exists sale_items_same_store on public.sale_items;
create trigger sale_items_same_store
  before insert or update on public.sale_items
  for each row execute function public.guard_line_product();

drop trigger if exists purchase_items_same_store on public.purchase_items;
create trigger purchase_items_same_store
  before insert or update on public.purchase_items
  for each row execute function public.guard_line_product();

reset lock_timeout;
