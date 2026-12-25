-- Real profit and real cash.
--
-- Before: "profit" was fully-paid sales minus fully-paid purchases, so restocking
-- looked like a loss and credit sales (fiado) were invisible until settled.
-- "Available cash" summed sale_payments / purchase_payments, but those tables only
-- hold instalments: documents paid in full on the spot never get a row there.
--
-- After:
--   * revenue = every sale on its date, credit included;
--   * cost = what the sold units cost, stored on each sale line;
--   * store profit first, owner withdrawals below it;
--   * cash = last counted balance + every collection, payment and expense since.
--
-- Existing amounts are never changed. The backfill only fills the two columns
-- added here. The response keeps the old keys, so the previous client still works.

set local lock_timeout = '5s';

-- ---------------------------------------------------------------------------
-- 1. Cost of each sold line
-- ---------------------------------------------------------------------------

alter table public.sale_items
  add column if not exists unit_cost numeric,
  add column if not exists cost_estimated boolean not null default false;

comment on column public.sale_items.unit_cost is
  'Unit cost when sold. Null when the product had no known cost.';
comment on column public.sale_items.cost_estimated is
  'True for lines sold before costs were recorded (filled in afterwards).';

create index if not exists purchase_items_product_active_idx
  on public.purchase_items (product_id) where deleted_at is null;

-- Last received purchase cost at that moment, else the catalog cost.
-- The catalog cost alone goes stale: receiving a purchase does not update it.
create or replace function public._product_cost_at(p_product_id uuid, p_at timestamptz)
returns numeric
language sql
stable
security definer
set search_path = public
as $$
  select nullif(
    coalesce(
      (
        select pi.unit_cost
        from public.purchase_items pi
        join public.purchases pu on pu.id = pi.purchase_id
        where pi.product_id = p_product_id
          and pi.deleted_at is null
          and pi.unit_cost > 0
          and pu.deleted_at is null
          and pu.receipt_status = 'received'
          and coalesce(pu.received_at, pu.date) <= p_at
        order by coalesce(pu.received_at, pu.date) desc, pi.id
        limit 1
      ),
      (select p.cost_price from public.products p where p.id = p_product_id)
    ),
    0
  );
$$;

revoke all on function public._product_cost_at(uuid, timestamptz) from public, anon, authenticated;

create or replace function public.sale_items_set_cost()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.unit_cost := public._product_cost_at(
    new.product_id,
    (select s.date from public.sales s where s.id = new.sale_id)
  );
  new.cost_estimated := false;
  return new;
end;
$$;

revoke all on function public.sale_items_set_cost() from public, anon, authenticated;

drop trigger if exists sale_items_set_cost on public.sale_items;
create trigger sale_items_set_cost
  before insert on public.sale_items
  for each row
  execute function public.sale_items_set_cost();

update public.sale_items si
set unit_cost = public._product_cost_at(si.product_id, s.date),
    cost_estimated = true
from public.sales s
where s.id = si.sale_id
  and si.unit_cost is null
  and not si.cost_estimated;

-- ---------------------------------------------------------------------------
-- 2. Cash counts: the balance the owner counted, the base for "available cash"
-- ---------------------------------------------------------------------------
-- Append-only. The latest count wins; a wrong count is fixed by counting again.

create table if not exists public.cash_counts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id),
  cash_amount numeric(14, 2) not null check (cash_amount >= 0),
  bank_amount numeric(14, 2) not null default 0 check (bank_amount >= 0),
  counted_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists cash_counts_org_latest_idx
  on public.cash_counts (organization_id, counted_at desc, created_at desc);
create index if not exists cash_counts_user_idx on public.cash_counts (user_id);

alter table public.cash_counts enable row level security;
revoke all on table public.cash_counts from anon, authenticated;
grant select, insert on table public.cash_counts to authenticated;

drop policy if exists cash_counts_select on public.cash_counts;
create policy cash_counts_select on public.cash_counts
  for select to authenticated
  using (public.user_has_org_access(organization_id));

drop policy if exists cash_counts_insert on public.cash_counts;
create policy cash_counts_insert on public.cash_counts
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and public.user_has_org_access(organization_id)
    and counted_at <= now() + interval '5 minutes'
  );

-- ---------------------------------------------------------------------------
-- 3. Every movement of money (positive = in, negative = out)
-- ---------------------------------------------------------------------------
-- Instalments come from the payment tables. Whatever part of amount_paid has no
-- instalment row was paid when the document was made.
-- account: 'cash' for cash; 'bank' for card, transfer and supplier "credit".

create or replace function public._business_cash_movements(p_organization_id uuid)
returns table (moved_at timestamptz, kind text, account text, amount numeric)
language sql
stable
security definer
set search_path = public
as $$
  select sp.date, 'sale', case when sp.payment_method = 'cash' then 'cash' else 'bank' end, sp.amount
  from public.sale_payments sp
  join public.sales s on s.id = sp.sale_id
  where s.organization_id = p_organization_id
    and s.deleted_at is null
    and sp.deleted_at is null

  union all

  select s.date, 'sale', case when s.payment_method = 'cash' then 'cash' else 'bank' end,
    s.amount_paid - coalesce(x.paid, 0)
  from public.sales s
  left join (
    select sp.sale_id, sum(sp.amount) as paid
    from public.sale_payments sp
    where sp.organization_id = p_organization_id and sp.deleted_at is null
    group by sp.sale_id
  ) x on x.sale_id = s.id
  where s.organization_id = p_organization_id
    and s.deleted_at is null
    and s.amount_paid > coalesce(x.paid, 0)

  union all

  select pp.date, 'purchase', case when pp.payment_method = 'cash' then 'cash' else 'bank' end, -pp.amount
  from public.purchase_payments pp
  join public.purchases p on p.id = pp.purchase_id
  where p.organization_id = p_organization_id
    and p.deleted_at is null
    and pp.deleted_at is null

  union all

  select p.date, 'purchase', case when p.payment_method = 'cash' then 'cash' else 'bank' end,
    -(p.amount_paid - coalesce(x.paid, 0))
  from public.purchases p
  left join (
    select pp.purchase_id, sum(pp.amount) as paid
    from public.purchase_payments pp
    where pp.organization_id = p_organization_id and pp.deleted_at is null
    group by pp.purchase_id
  ) x on x.purchase_id = p.id
  where p.organization_id = p_organization_id
    and p.deleted_at is null
    and p.amount_paid > coalesce(x.paid, 0)

  union all

  -- The expense form only asks for a day and stores noon. When it was entered that
  -- same day, use the time it was entered, so it falls on the right side of a count.
  select
    case
      when abs(extract(epoch from (e.created_at - e.date))) <= 43200 then e.created_at
      else e.date
    end,
    'expense', case when e.payment_method = 'bank' then 'bank' else 'cash' end, -e.amount
  from public.expenses e
  where e.organization_id = p_organization_id
    and e.deleted_at is null;
$$;

revoke all on function public._business_cash_movements(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Profit for a date range
-- ---------------------------------------------------------------------------

create or replace function public._business_pnl(
  p_organization_id uuid,
  p_start timestamptz,
  p_end timestamptz
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_rev numeric;
  v_credit numeric;
  v_cogs numeric;
  v_cogs_estimated numeric;
  v_missing int;
  v_purchases numeric;
  v_opex numeric;
  v_fin numeric;
  v_personal numeric;
  v_adjustments numeric;
  v_personal_goods numeric;
begin
  select coalesce(sum(s.total), 0), coalesce(sum(s.balance_due), 0)
  into v_rev, v_credit
  from public.sales s
  where s.organization_id = p_organization_id
    and s.deleted_at is null
    and (p_start is null or s.date >= p_start)
    and (p_end is null or s.date < p_end);

  select
    coalesce(sum(si.quantity * si.unit_cost), 0),
    coalesce(sum(si.quantity * si.unit_cost) filter (where si.cost_estimated), 0),
    count(*) filter (where si.unit_cost is null)::int
  into v_cogs, v_cogs_estimated, v_missing
  from public.sale_items si
  join public.sales s on s.id = si.sale_id
  where s.organization_id = p_organization_id
    and s.deleted_at is null
    and si.deleted_at is null
    and (p_start is null or s.date >= p_start)
    and (p_end is null or s.date < p_end);

  select coalesce(sum(p.total), 0)
  into v_purchases
  from public.purchases p
  where p.organization_id = p_organization_id
    and p.deleted_at is null
    and p.receipt_status = 'received'
    and (p_start is null or p.date >= p_start)
    and (p_end is null or p.date < p_end);

  select
    coalesce(sum(e.amount) filter (where e.category = 'operating'), 0),
    coalesce(sum(e.amount) filter (where e.category = 'financial'), 0),
    coalesce(sum(e.amount) filter (where e.category = 'personal'), 0)
  into v_opex, v_fin, v_personal
  from public.expenses e
  where e.organization_id = p_organization_id
    and e.deleted_at is null
    and (p_start is null or e.date >= p_start)
    and (p_end is null or e.date < p_end);

  -- Goods that left (or came back) without a sale, at cost. Shown, not deducted.
  select
    coalesce(sum(-sm.quantity_delta * public._product_cost_at(sm.product_id, sm.created_at))
      filter (where sm.reason <> 'personal_use'), 0),
    coalesce(sum(-sm.quantity_delta * public._product_cost_at(sm.product_id, sm.created_at))
      filter (where sm.reason = 'personal_use'), 0)
  into v_adjustments, v_personal_goods
  from public.stock_movements sm
  where sm.organization_id = p_organization_id
    and sm.reason in ('count_correction', 'waste', 'gift', 'other', 'personal_use')
    and (p_start is null or sm.created_at >= p_start)
    and (p_end is null or sm.created_at < p_end);

  return jsonb_build_object(
    'revenue', v_rev,
    'credit_pending', v_credit,
    'purchases', v_purchases,
    'cogs', v_cogs,
    'cogs_estimated', v_cogs_estimated,
    'missing_cost_lines', v_missing,
    'gross_profit', v_rev - v_cogs,
    'operating_expenses', v_opex,
    'operating_profit', v_rev - v_cogs - v_opex,
    'financial_expenses', v_fin,
    'store_profit', v_rev - v_cogs - v_opex - v_fin,
    'personal_expenses', v_personal,
    'net_profit', v_rev - v_cogs - v_opex - v_fin - v_personal,
    'inventory_adjustments', v_adjustments,
    'personal_use_goods', v_personal_goods
  );
end;
$$;

revoke all on function public._business_pnl(uuid, timestamptz, timestamptz) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. Overview
-- ---------------------------------------------------------------------------

create or replace function public.get_business_overview(
  p_organization_id uuid,
  p_timezone text default 'America/El_Salvador',
  p_period text default 'this_month'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_bounds record;
  v_pnl jsonb;
  v_prev jsonb;
  v_month jsonb;
  v_cash jsonb;
  v_count public.cash_counts;
  v_series jsonb := '[]'::jsonb;
  v_top_products jsonb;
  v_low_stock_count int;
  v_low_stock_preview jsonb;
  v_receivable numeric;
  v_i int;
  v_first date;
  v_month_start date;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  if not public.user_has_org_access(p_organization_id) then
    raise exception 'No access to organization';
  end if;

  select * into v_bounds
  from public.analytics_period_bounds(p_period, p_timezone);

  v_pnl := public._business_pnl(p_organization_id, v_bounds.o_start, v_bounds.o_end);

  if p_period in ('this_month', 'last_month')
     or p_period ~ '^\d{4}-(0[1-9]|1[0-2])$' then
    v_month_start := (timezone(p_timezone, v_bounds.o_start))::date;
    v_prev := public._business_pnl(
      p_organization_id,
      ((v_month_start - interval '1 month')::timestamp at time zone p_timezone),
      v_bounds.o_start
    );
  end if;

  select * into v_count
  from public.cash_counts cc
  where cc.organization_id = p_organization_id
  order by cc.counted_at desc, cc.created_at desc
  limit 1;

  select jsonb_build_object(
    'cash_income', coalesce(sum(m.amount) filter (where m.in_period and m.kind = 'sale' and m.account = 'cash'), 0),
    'bank_income', coalesce(sum(m.amount) filter (where m.in_period and m.kind = 'sale' and m.account = 'bank'), 0),
    'inventory_purchases', coalesce(-sum(m.amount) filter (where m.in_period and m.kind = 'purchase'), 0),
    'total_expenses', coalesce(-sum(m.amount) filter (where m.in_period and m.kind = 'expense'), 0),
    'has_count', v_count.id is not null,
    'counted_at', v_count.counted_at,
    'cash_balance', coalesce(v_count.cash_amount, 0)
      + coalesce(sum(m.amount) filter (where m.after_count and m.account = 'cash'), 0),
    'bank_balance', coalesce(v_count.bank_amount, 0)
      + coalesce(sum(m.amount) filter (where m.after_count and m.account = 'bank'), 0),
    'available_balance', coalesce(v_count.cash_amount, 0) + coalesce(v_count.bank_amount, 0)
      + coalesce(sum(m.amount) filter (where m.after_count), 0),
    'recurring_expense_count', (
      select count(*)::int
      from public.expenses e
      where e.organization_id = p_organization_id
        and e.deleted_at is null
        and e.is_recurring
    )
  )
  into v_cash
  from (
    select
      cm.kind,
      cm.account,
      cm.amount,
      (v_bounds.o_start is null or cm.moved_at >= v_bounds.o_start)
        and (v_bounds.o_end is null or cm.moved_at < v_bounds.o_end) as in_period,
      v_count.id is null or cm.moved_at > v_count.counted_at as after_count
    from public._business_cash_movements(p_organization_id) cm
  ) m;

  select coalesce(sum(s.balance_due), 0)
  into v_receivable
  from public.sales s
  where s.organization_id = p_organization_id
    and s.deleted_at is null
    and s.payment_status <> 'paid';

  v_first := date_trunc('month', timezone(p_timezone, now()))::date;
  for v_i in reverse 5..0 loop
    v_month_start := (v_first - (v_i || ' months')::interval)::date;
    v_month := public._business_pnl(
      p_organization_id,
      (v_month_start::timestamp at time zone p_timezone),
      ((v_month_start + interval '1 month')::timestamp at time zone p_timezone)
    );
    v_series := v_series || jsonb_build_array(jsonb_build_object(
      'key', to_char(v_month_start, 'YYYY-MM'),
      'revenue', v_month->'revenue',
      'purchases', v_month->'purchases',
      'cogs', v_month->'cogs',
      'margin', v_month->'gross_profit',
      'store_profit', v_month->'store_profit'
    ));
  end loop;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'product_id', r.product_id,
        'product_name', r.product_name,
        'revenue', r.revenue,
        'units_sold', r.units_sold
      )
      order by r.revenue desc
    ),
    '[]'::jsonb
  )
  into v_top_products
  from (
    select
      si.product_id,
      coalesce(max(pr.name), si.product_id::text) as product_name,
      coalesce(sum(si.line_total), 0)::numeric as revenue,
      coalesce(sum(si.quantity), 0)::numeric as units_sold
    from public.sale_items si
    join public.sales s on s.id = si.sale_id
    left join public.products pr on pr.id = si.product_id
    where s.organization_id = p_organization_id
      and s.deleted_at is null
      and (v_bounds.o_start is null or s.date >= v_bounds.o_start)
      and (v_bounds.o_end is null or s.date < v_bounds.o_end)
      and si.deleted_at is null
    group by si.product_id
    order by revenue desc
    limit 5
  ) r;

  select count(*)::int
  into v_low_stock_count
  from public.products p
  where p.organization_id = p_organization_id
    and p.deleted_at is null
    and coalesce(p.min_stock, 0) > 0
    and p.stock <= p.min_stock;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', x.id,
        'name', x.name,
        'stock', x.stock,
        'min_stock', x.min_stock,
        'unit_of_measure', x.unit_of_measure
      )
    ),
    '[]'::jsonb
  )
  into v_low_stock_preview
  from (
    select p.id, p.name, p.stock, p.min_stock, coalesce(p.unit_of_measure, 'unit') as unit_of_measure
    from public.products p
    where p.organization_id = p_organization_id
      and p.deleted_at is null
      and coalesce(p.min_stock, 0) > 0
      and p.stock <= p.min_stock
    order by (p.stock - p.min_stock) asc, p.name asc
    limit 8
  ) x;

  return jsonb_build_object(
    'month_totals', jsonb_build_object(
      'revenue', v_pnl->'revenue',
      'purchases', v_pnl->'purchases',
      'margin', v_pnl->'gross_profit'
    ),
    'prev_totals', case when v_prev is null then null else jsonb_build_object(
      'revenue', v_prev->'revenue',
      'purchases', v_prev->'purchases',
      'margin', v_prev->'gross_profit',
      'operating_profit', v_prev->'operating_profit',
      'store_profit', v_prev->'store_profit',
      'net_profit', v_prev->'net_profit'
    ) end,
    'pnl', v_pnl,
    'cash_position', v_cash,
    'accounts_receivable', v_receivable,
    'series', v_series,
    'top_products', coalesce(v_top_products, '[]'::jsonb),
    'low_stock_count', v_low_stock_count,
    'low_stock_preview', coalesce(v_low_stock_preview, '[]'::jsonb)
  );
end;
$$;

revoke all on function public.get_business_overview(uuid, text, text) from public, anon;
grant execute on function public.get_business_overview(uuid, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Sales and product insights use the same rules, so every screen agrees
-- ---------------------------------------------------------------------------

create or replace function public.get_sale_insights(
  p_organization_id uuid,
  p_period text default 'this_month',
  p_timezone text default 'America/El_Salvador',
  p_top_n int default 5,
  p_walk_in_label text default 'Walk-in'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_bounds record;
  v_sale_count int;
  v_revenue numeric;
  v_margin numeric;
  v_ar numeric;
  v_open_count int;
  v_collected numeric;
  v_payment_methods jsonb;
  v_top_customers jsonb;
  v_customer_ranking jsonb;
  v_top_days jsonb;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  if not public.user_has_org_access(p_organization_id) then
    raise exception 'No access to organization';
  end if;

  select * into v_bounds
  from public.analytics_period_bounds(p_period, p_timezone);

  select
    count(*)::int,
    coalesce(sum(s.total), 0)
  into v_sale_count, v_revenue
  from public.sales s
  where s.organization_id = p_organization_id
    and s.deleted_at is null
    and (v_bounds.o_start is null or s.date >= v_bounds.o_start)
    and (v_bounds.o_end is null or s.date < v_bounds.o_end);

  select v_revenue - coalesce(sum(si.quantity * coalesce(si.unit_cost, 0)), 0)
  into v_margin
  from public.sale_items si
  join public.sales s on s.id = si.sale_id
  where s.organization_id = p_organization_id
    and s.deleted_at is null
    and si.deleted_at is null
    and (v_bounds.o_start is null or s.date >= v_bounds.o_start)
    and (v_bounds.o_end is null or s.date < v_bounds.o_end);

  select
    coalesce(sum(s.balance_due), 0),
    count(*)::int
  into v_ar, v_open_count
  from public.sales s
  where s.organization_id = p_organization_id
    and s.deleted_at is null
    and s.payment_status <> 'paid';

  select coalesce(sum(m.amount), 0)
  into v_collected
  from public._business_cash_movements(p_organization_id) m
  where m.kind = 'sale'
    and (v_bounds.o_start is null or m.moved_at >= v_bounds.o_start)
    and (v_bounds.o_end is null or m.moved_at < v_bounds.o_end);

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'method', m.method,
        'revenue', m.revenue,
        'count', m.cnt,
        'percentage', case when m.collected > 0 then (m.revenue / m.collected) * 100 else 0 end
      )
      order by array_position(array['cash','card','transfer'], m.method)
    ),
    '[]'::jsonb
  )
  into v_payment_methods
  from (
    select
      methods.method,
      coalesce(sum(s.amount_paid), 0)::numeric as revenue,
      sum(coalesce(sum(s.amount_paid), 0)) over ()::numeric as collected,
      count(s.id)::int as cnt
    from (
      select unnest(array['cash','card','transfer']) as method
    ) methods
    left join public.sales s
      on s.organization_id = p_organization_id
     and s.deleted_at is null
     and s.amount_paid > 0
     and s.payment_method = methods.method
     and (v_bounds.o_start is null or s.date >= v_bounds.o_start)
     and (v_bounds.o_end is null or s.date < v_bounds.o_end)
    group by methods.method
  ) m;

  with ranked as (
    select
      s.customer_id,
      case
        when s.customer_id is null then p_walk_in_label
        else coalesce(max(c.name), '?')
      end as customer_name,
      count(*)::int as sale_count,
      coalesce(sum(s.total), 0)::numeric as revenue
    from public.sales s
    left join public.contacts c on c.id = s.customer_id and c.deleted_at is null
    where s.organization_id = p_organization_id
      and s.deleted_at is null
      and (v_bounds.o_start is null or s.date >= v_bounds.o_start)
      and (v_bounds.o_end is null or s.date < v_bounds.o_end)
    group by s.customer_id
  )
  select
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'customer_id', r.customer_id,
            'customer_name', r.customer_name,
            'sale_count', r.sale_count,
            'revenue', r.revenue
          )
          order by r.revenue desc
        )
        from ranked r
      ),
      '[]'::jsonb
    ),
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'customer_id', t.customer_id,
            'customer_name', t.customer_name,
            'sale_count', t.sale_count,
            'revenue', t.revenue
          )
          order by t.revenue desc
        )
        from (
          select * from ranked order by revenue desc limit greatest(p_top_n, 1)
        ) t
      ),
      '[]'::jsonb
    )
  into v_customer_ranking, v_top_customers;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'date', d.day,
        'revenue', d.revenue,
        'count', d.cnt
      )
      order by d.revenue desc
    ),
    '[]'::jsonb
  )
  into v_top_days
  from (
    select
      (timezone(p_timezone, s.date))::date::text as day,
      coalesce(sum(s.total), 0)::numeric as revenue,
      count(*)::int as cnt
    from public.sales s
    where s.organization_id = p_organization_id
      and s.deleted_at is null
      and (v_bounds.o_start is null or s.date >= v_bounds.o_start)
      and (v_bounds.o_end is null or s.date < v_bounds.o_end)
    group by 1
    order by revenue desc
    limit greatest(p_top_n, 1)
  ) d;

  return jsonb_build_object(
    'kpis', jsonb_build_object(
      'sale_count', v_sale_count,
      'revenue', v_revenue,
      'avg_ticket', case when v_sale_count > 0 then v_revenue / v_sale_count else 0 end,
      'estimated_margin', v_margin,
      'accounts_receivable', v_ar,
      'open_credit_count', v_open_count,
      'collected_in_period', v_collected
    ),
    'payment_methods', coalesce(v_payment_methods, '[]'::jsonb),
    'top_customers', coalesce(v_top_customers, '[]'::jsonb),
    'customer_ranking', coalesce(v_customer_ranking, '[]'::jsonb),
    'top_days', coalesce(v_top_days, '[]'::jsonb)
  );
end;
$$;

revoke all on function public.get_sale_insights(uuid, text, text, int, text) from public, anon;
grant execute on function public.get_sale_insights(uuid, text, text, int, text) to authenticated;

create or replace function public.get_product_insights(
  p_organization_id uuid,
  p_period text default 'this_month',
  p_timezone text default 'America/El_Salvador'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_bounds record;
  v_inv_cost numeric;
  v_inv_retail numeric;
  v_active int;
  v_low int;
  v_out int;
  v_revenue numeric;
  v_units numeric;
  v_margin numeric;
  v_dead int;
  v_ranking jsonb;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  if not public.user_has_org_access(p_organization_id) then
    raise exception 'No access to organization';
  end if;

  select * into v_bounds
  from public.analytics_period_bounds(p_period, p_timezone);

  select
    coalesce(sum(p.stock * p.cost_price), 0),
    coalesce(sum(p.stock * p.sale_price), 0),
    count(*) filter (where p.is_active)::int,
    count(*) filter (
      where coalesce(p.min_stock, 0) > 0 and p.stock <= p.min_stock
    )::int,
    count(*) filter (where p.stock <= 0)::int
  into v_inv_cost, v_inv_retail, v_active, v_low, v_out
  from public.products p
  where p.organization_id = p_organization_id
    and p.deleted_at is null;

  select
    coalesce(sum(si.line_total), 0),
    coalesce(sum(si.quantity), 0),
    coalesce(sum(si.line_total - si.quantity * coalesce(si.unit_cost, 0)), 0)
  into v_revenue, v_units, v_margin
  from public.sale_items si
  join public.sales s on s.id = si.sale_id
  left join public.products pr on pr.id = si.product_id
  where s.organization_id = p_organization_id
    and s.deleted_at is null
    and si.deleted_at is null
    and (v_bounds.o_start is null or s.date >= v_bounds.o_start)
    and (v_bounds.o_end is null or s.date < v_bounds.o_end);

  select count(*)::int
  into v_dead
  from public.products p
  where p.organization_id = p_organization_id
    and p.deleted_at is null
    and p.stock > 0
    and not exists (
      select 1
      from public.sale_items si
      join public.sales s on s.id = si.sale_id
      where si.product_id = p.id
        and si.deleted_at is null
        and s.organization_id = p_organization_id
        and s.deleted_at is null
        and (v_bounds.o_start is null or s.date >= v_bounds.o_start)
        and (v_bounds.o_end is null or s.date < v_bounds.o_end)
    );

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'product_id', r.product_id,
        'product_name', r.product_name,
        'units_sold', r.units_sold,
        'revenue', r.revenue,
        'estimated_margin', r.estimated_margin,
        'stock', r.stock,
        'low_stock', r.low_stock,
        'out_of_stock', r.out_of_stock
      )
      order by r.revenue desc
    ),
    '[]'::jsonb
  )
  into v_ranking
  from (
    select
      si.product_id,
      coalesce(max(pr.name), si.product_id::text) as product_name,
      coalesce(sum(si.quantity), 0)::numeric as units_sold,
      coalesce(sum(si.line_total), 0)::numeric as revenue,
      coalesce(sum(si.line_total - si.quantity * coalesce(si.unit_cost, 0)), 0)::numeric as estimated_margin,
      coalesce(max(pr.stock), 0)::numeric as stock,
      (
        coalesce(max(pr.min_stock), 0) > 0
        and coalesce(max(pr.stock), 0) <= coalesce(max(pr.min_stock), 0)
      ) as low_stock,
      coalesce(max(pr.stock), 0) <= 0 as out_of_stock
    from public.sale_items si
    join public.sales s on s.id = si.sale_id
    left join public.products pr on pr.id = si.product_id
    where s.organization_id = p_organization_id
      and s.deleted_at is null
      and si.deleted_at is null
      and (v_bounds.o_start is null or s.date >= v_bounds.o_start)
      and (v_bounds.o_end is null or s.date < v_bounds.o_end)
    group by si.product_id
  ) r;

  return jsonb_build_object(
    'inventory', jsonb_build_object(
      'inventory_value_cost', v_inv_cost,
      'inventory_value_retail', v_inv_retail,
      'potential_margin', v_inv_retail - v_inv_cost,
      'active_products', v_active,
      'low_stock_count', v_low,
      'out_of_stock_count', v_out
    ),
    'period_sales', jsonb_build_object(
      'revenue', v_revenue,
      'units_sold', v_units,
      'estimated_margin', v_margin
    ),
    'dead_stock_count', v_dead,
    'ranking', coalesce(v_ranking, '[]'::jsonb)
  );
end;
$$;

revoke all on function public.get_product_insights(uuid, text, text) from public, anon;
grant execute on function public.get_product_insights(uuid, text, text) to authenticated;

