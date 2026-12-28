-- Cost per unit of what was bought, with every decimal.
--
-- numeric(12,2) kept an egg from a $4.75 carton of 30 as $0.16 instead of $0.1583,
-- and sales copy that cost to work out profit. sale_items.unit_cost already has no
-- fixed scale; this gives purchase_items.unit_cost the same type.
--
-- Removing the scale does not rewrite the table nor change any saved value: past
-- purchases and past profit stay as they are. line_total and purchases.total are
-- money that was paid and stay in cents.

set lock_timeout = '5s';

alter table public.purchase_items
  alter column unit_cost type numeric;

reset lock_timeout;
