-- Structure of the store database, only for the automated tests (scripts/test-database.mjs).
-- Taken from the test project on 2026-12-29, with migrations up to 20261228020000 applied.
-- Not a migration: never run it on Supabase. Newer files in supabase/migrations are
-- applied on top of it by the tests, so it does not need to change with each one.

create type public.account_type as enum ('cash', 'bank', 'credit', 'investment');

create type public.budget_period as enum ('weekly', 'monthly', 'yearly');

create type public.category_type as enum ('income', 'expense');

create type public.recurring_frequency as enum ('daily', 'weekly', 'monthly', 'yearly');

create type public.recurring_transaction_type as enum ('income', 'expense');

create type public.transaction_type as enum ('income', 'expense', 'transfer');

create type public.unit_of_measure as enum ('unit', 'lb', 'kg', 'package', 'box', 'liter');

create table public.accounts (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  name text not null,
  type account_type not null,
  balance numeric(15,2) default 0.00 not null,
  color text,
  is_active boolean default true not null,
  created_at timestamp with time zone default now() not null,
  credit_limit numeric,
  interest_rate numeric,
  minimum_payment numeric,
  billing_cycle text,
  due_date date
);

create table public.budgets (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  category_id uuid not null,
  amount numeric(15,2) not null,
  period budget_period not null,
  start_date date not null,
  end_date date not null
);

create table public.cash_counts (
  id uuid default gen_random_uuid() not null,
  organization_id uuid not null,
  user_id uuid not null,
  cash_amount numeric(14,2) not null,
  bank_amount numeric(14,2) default 0 not null,
  counted_at timestamp with time zone default now() not null,
  created_at timestamp with time zone default now() not null
);

create table public.categories (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  name text not null,
  type category_type not null,
  parent_category_id uuid,
  icon text,
  color text
);

create table public.contacts (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  name text not null,
  type text not null,
  phone text,
  email text,
  created_at timestamp with time zone default now() not null,
  deleted_at timestamp with time zone,
  organization_id uuid
);

create table public.expenses (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  organization_id uuid not null,
  amount numeric(14,2) not null,
  date timestamp with time zone default now() not null,
  category text not null,
  subcategory text not null,
  payment_method text not null,
  is_recurring boolean default false not null,
  notes text,
  created_at timestamp with time zone default now() not null,
  deleted_at timestamp with time zone
);

create table public.loans (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  account_id uuid not null,
  principal_amount numeric not null,
  interest_rate numeric not null,
  term_months integer not null,
  start_date date not null,
  end_date date not null,
  monthly_payment numeric not null,
  status text not null
);

create table public.organization_users (
  organization_id uuid not null,
  user_id uuid not null,
  role text not null
);

create table public.organizations (
  id uuid default gen_random_uuid() not null,
  owner_user_id uuid not null,
  name text not null,
  type text not null,
  legal_name text,
  tax_id text,
  base_currency character varying default 'USD'::character varying not null,
  created_at timestamp with time zone default now() not null
);

create table public.products (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  name text not null,
  sku text,
  sale_price numeric(12,2) default 0 not null,
  cost_price numeric(12,2) default 0 not null,
  stock numeric(12,2) default 0 not null,
  min_stock numeric(12,2) default 0,
  is_active boolean default true not null,
  created_at timestamp with time zone default now() not null,
  deleted_at timestamp with time zone,
  organization_id uuid,
  unit_of_measure unit_of_measure default 'unit'::unit_of_measure not null,
  barcode text
);

create table public.profiles (
  id uuid not null,
  first_name text,
  base_currency character varying default 'USD'::character varying,
  theme_preference character varying default 'light'::character varying,
  created_at timestamp with time zone default now() not null,
  locale text default 'es'::text not null
);

create table public.purchase_items (
  id uuid default gen_random_uuid() not null,
  purchase_id uuid not null,
  product_id uuid not null,
  quantity numeric(12,2) not null,
  unit_cost numeric not null,
  line_total numeric(12,2) not null,
  deleted_at timestamp with time zone,
  unit_of_measure unit_of_measure,
  quantity_ordered numeric not null,
  quantity_received numeric
);

create table public.purchase_payments (
  id uuid default gen_random_uuid() not null,
  organization_id uuid not null,
  purchase_id uuid not null,
  user_id uuid not null,
  amount numeric not null,
  payment_method text not null,
  date timestamp with time zone default now() not null,
  notes text,
  deleted_at timestamp with time zone
);

create table public.purchases (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  supplier_id uuid,
  date timestamp with time zone default now() not null,
  total numeric(12,2) default 0 not null,
  notes text,
  deleted_at timestamp with time zone,
  organization_id uuid,
  receipt_status text default 'received'::text not null,
  expected_at timestamp with time zone,
  received_at timestamp with time zone,
  subtotal numeric default 0 not null,
  fees_amount numeric default 0 not null,
  fees_notes text,
  payment_method text default 'cash'::text not null,
  payment_status text default 'paid'::text not null,
  amount_paid numeric default 0 not null,
  balance_due numeric generated always as ((total - amount_paid)) stored
);

create table public.recurring_transactions (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  account_id uuid not null,
  category_id uuid not null,
  type recurring_transaction_type not null,
  amount numeric(15,2) not null,
  frequency recurring_frequency not null,
  start_date date not null,
  next_occurrence_date date not null,
  end_date date,
  description text,
  is_active boolean default true not null
);

create table public.sale_items (
  id uuid default gen_random_uuid() not null,
  sale_id uuid not null,
  product_id uuid not null,
  quantity numeric(12,2) not null,
  unit_price numeric(12,2) not null,
  line_total numeric(12,2) not null,
  deleted_at timestamp with time zone,
  unit_of_measure unit_of_measure,
  unit_cost numeric,
  cost_estimated boolean default false not null
);

create table public.sale_payments (
  id uuid default gen_random_uuid() not null,
  organization_id uuid not null,
  sale_id uuid not null,
  user_id uuid not null,
  amount numeric not null,
  payment_method text not null,
  date timestamp with time zone default now() not null,
  notes text,
  deleted_at timestamp with time zone
);

create table public.sales (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  customer_id uuid,
  date timestamp with time zone default now() not null,
  total numeric(12,2) default 0 not null,
  notes text,
  deleted_at timestamp with time zone,
  organization_id uuid,
  payment_method text default 'cash'::text not null,
  subtotal numeric default 0 not null,
  card_surcharge_rate numeric,
  card_surcharge_amount numeric default 0 not null,
  apply_card_surcharge boolean default false not null,
  payment_status text default 'paid'::text not null,
  amount_paid numeric default 0 not null,
  balance_due numeric generated always as ((total - amount_paid)) stored
);

create table public.stock_movements (
  id uuid default gen_random_uuid() not null,
  organization_id uuid not null,
  product_id uuid not null,
  user_id uuid not null,
  quantity_delta numeric not null,
  reason text not null,
  notes text,
  stock_before numeric not null,
  stock_after numeric not null,
  created_at timestamp with time zone default now() not null,
  reference_id uuid
);

create table public.tags (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  name text not null,
  color text
);

create table public.transaction_tags (
  transaction_id uuid not null,
  tag_id uuid not null
);

create table public.transactions (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  account_id uuid not null,
  category_id uuid,
  type transaction_type not null,
  amount numeric(15,2) not null,
  date timestamp with time zone not null,
  destination_account_id uuid,
  description text,
  created_at timestamp with time zone default now() not null
);

alter table public.accounts add constraint accounts_pkey PRIMARY KEY (id);

alter table public.budgets add constraint budgets_pkey PRIMARY KEY (id);

alter table public.cash_counts add constraint cash_counts_bank_amount_check CHECK ((bank_amount >= (0)::numeric));

alter table public.cash_counts add constraint cash_counts_cash_amount_check CHECK ((cash_amount >= (0)::numeric));

alter table public.cash_counts add constraint cash_counts_pkey PRIMARY KEY (id);

alter table public.categories add constraint categories_pkey PRIMARY KEY (id);

alter table public.contacts add constraint contacts_pkey PRIMARY KEY (id);

alter table public.contacts add constraint contacts_type_check CHECK ((type = ANY (ARRAY['customer'::text, 'supplier'::text, 'both'::text])));

alter table public.expenses add constraint expenses_amount_check CHECK ((amount > (0)::numeric));

alter table public.expenses add constraint expenses_category_check CHECK ((category = ANY (ARRAY['operating'::text, 'financial'::text, 'personal'::text])));

alter table public.expenses add constraint expenses_payment_method_check CHECK ((payment_method = ANY (ARRAY['petty_cash'::text, 'bank'::text, 'sales_cash'::text])));

alter table public.expenses add constraint expenses_pkey PRIMARY KEY (id);

alter table public.loans add constraint loans_pkey PRIMARY KEY (id);

alter table public.organization_users add constraint organization_users_pkey PRIMARY KEY (organization_id, user_id);

alter table public.organization_users add constraint organization_users_role_check CHECK ((role = ANY (ARRAY['owner'::text, 'admin'::text, 'accountant'::text, 'seller'::text, 'viewer'::text])));

alter table public.organizations add constraint organizations_pkey PRIMARY KEY (id);

alter table public.organizations add constraint organizations_type_check CHECK ((type = ANY (ARRAY['personal'::text, 'business'::text])));

alter table public.products add constraint products_pkey PRIMARY KEY (id);

alter table public.profiles add constraint profiles_pkey PRIMARY KEY (id);

alter table public.purchase_items add constraint purchase_items_pkey PRIMARY KEY (id);

alter table public.purchase_payments add constraint purchase_payments_amount_check CHECK ((amount > (0)::numeric));

alter table public.purchase_payments add constraint purchase_payments_payment_method_check CHECK ((payment_method = ANY (ARRAY['cash'::text, 'transfer'::text, 'credit'::text])));

alter table public.purchase_payments add constraint purchase_payments_pkey PRIMARY KEY (id);

alter table public.purchases add constraint purchases_payment_method_check CHECK ((payment_method = ANY (ARRAY['cash'::text, 'transfer'::text, 'credit'::text])));

alter table public.purchases add constraint purchases_payment_status_check CHECK ((payment_status = ANY (ARRAY['unpaid'::text, 'partial'::text, 'paid'::text, 'credit'::text])));

alter table public.purchases add constraint purchases_pkey PRIMARY KEY (id);

alter table public.purchases add constraint purchases_receipt_status_check CHECK ((receipt_status = ANY (ARRAY['pending'::text, 'received'::text, 'cancelled'::text])));

alter table public.recurring_transactions add constraint recurring_transactions_pkey PRIMARY KEY (id);

alter table public.sale_items add constraint sale_items_pkey PRIMARY KEY (id);

alter table public.sale_payments add constraint sale_payments_amount_check CHECK ((amount > (0)::numeric));

alter table public.sale_payments add constraint sale_payments_payment_method_check CHECK ((payment_method = ANY (ARRAY['cash'::text, 'card'::text, 'transfer'::text])));

alter table public.sale_payments add constraint sale_payments_pkey PRIMARY KEY (id);

alter table public.sales add constraint sales_payment_method_check CHECK ((payment_method = ANY (ARRAY['cash'::text, 'card'::text, 'transfer'::text])));

alter table public.sales add constraint sales_payment_status_check CHECK ((payment_status = ANY (ARRAY['paid'::text, 'partial'::text, 'credit'::text])));

alter table public.sales add constraint sales_pkey PRIMARY KEY (id);

alter table public.stock_movements add constraint stock_movements_pkey PRIMARY KEY (id);

alter table public.stock_movements add constraint stock_movements_reason_check CHECK ((reason = ANY (ARRAY['count_correction'::text, 'personal_use'::text, 'waste'::text, 'gift'::text, 'other'::text, 'initial_stock'::text, 'sale'::text, 'sale_void'::text, 'purchase_receive'::text, 'purchase_edit'::text, 'purchase_void'::text, 'system_correction'::text])));

alter table public.tags add constraint tags_pkey PRIMARY KEY (id);

alter table public.transaction_tags add constraint transaction_tags_pkey PRIMARY KEY (transaction_id, tag_id);

alter table public.transactions add constraint transactions_amount_check CHECK ((amount >= (0)::numeric));

alter table public.transactions add constraint transactions_pkey PRIMARY KEY (id);

alter table public.accounts add constraint accounts_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;

alter table public.budgets add constraint budgets_category_id_fkey FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE;

alter table public.budgets add constraint budgets_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;

alter table public.cash_counts add constraint cash_counts_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;

alter table public.cash_counts add constraint cash_counts_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id);

alter table public.categories add constraint categories_parent_category_id_fkey FOREIGN KEY (parent_category_id) REFERENCES categories(id) ON DELETE CASCADE;

alter table public.categories add constraint categories_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;

alter table public.contacts add constraint contacts_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table public.contacts add constraint contacts_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id);

alter table public.expenses add constraint expenses_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;

alter table public.expenses add constraint expenses_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.loans add constraint loans_account_id_fkey FOREIGN KEY (account_id) REFERENCES accounts(id);

alter table public.loans add constraint loans_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id);

alter table public.organization_users add constraint organization_users_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table public.organization_users add constraint organization_users_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id);

alter table public.organizations add constraint organizations_owner_user_id_fkey FOREIGN KEY (owner_user_id) REFERENCES profiles(id);

alter table public.products add constraint products_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table public.products add constraint products_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id);

alter table public.profiles add constraint profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON UPDATE CASCADE ON DELETE CASCADE;

alter table public.purchase_items add constraint purchase_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id);

alter table public.purchase_items add constraint purchase_items_purchase_id_fkey FOREIGN KEY (purchase_id) REFERENCES purchases(id) ON DELETE CASCADE;

alter table public.purchase_payments add constraint purchase_payments_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table public.purchase_payments add constraint purchase_payments_purchase_id_fkey FOREIGN KEY (purchase_id) REFERENCES purchases(id);

alter table public.purchase_payments add constraint purchase_payments_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id);

alter table public.purchases add constraint purchases_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table public.purchases add constraint purchases_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES contacts(id);

alter table public.purchases add constraint purchases_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id);

alter table public.recurring_transactions add constraint recurring_transactions_account_id_fkey FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE;

alter table public.recurring_transactions add constraint recurring_transactions_category_id_fkey FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE;

alter table public.recurring_transactions add constraint recurring_transactions_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;

alter table public.sale_items add constraint sale_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id);

alter table public.sale_items add constraint sale_items_sale_id_fkey FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE;

alter table public.sale_payments add constraint sale_payments_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table public.sale_payments add constraint sale_payments_sale_id_fkey FOREIGN KEY (sale_id) REFERENCES sales(id);

alter table public.sale_payments add constraint sale_payments_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id);

alter table public.sales add constraint sales_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES contacts(id);

alter table public.sales add constraint sales_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table public.sales add constraint sales_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id);

alter table public.stock_movements add constraint stock_movements_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table public.stock_movements add constraint stock_movements_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id);

alter table public.stock_movements add constraint stock_movements_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id);

alter table public.tags add constraint tags_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;

alter table public.transaction_tags add constraint transaction_tags_tag_id_fkey FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE;

alter table public.transaction_tags add constraint transaction_tags_transaction_id_fkey FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE;

alter table public.transactions add constraint transactions_account_id_fkey FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE;

alter table public.transactions add constraint transactions_category_id_fkey FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL;

alter table public.transactions add constraint transactions_destination_account_id_fkey FOREIGN KEY (destination_account_id) REFERENCES accounts(id) ON DELETE SET NULL;

alter table public.transactions add constraint transactions_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;

CREATE INDEX idx_accounts_type ON public.accounts USING btree (type);

CREATE INDEX idx_accounts_user_id ON public.accounts USING btree (user_id);

CREATE INDEX idx_budgets_category_id ON public.budgets USING btree (category_id);

CREATE INDEX idx_budgets_end_date ON public.budgets USING btree (end_date);

CREATE INDEX idx_budgets_period ON public.budgets USING btree (period);

CREATE INDEX idx_budgets_start_date ON public.budgets USING btree (start_date);

CREATE INDEX idx_budgets_user_id ON public.budgets USING btree (user_id);

CREATE INDEX cash_counts_org_latest_idx ON public.cash_counts USING btree (organization_id, counted_at DESC, created_at DESC);

CREATE INDEX cash_counts_user_idx ON public.cash_counts USING btree (user_id);

CREATE INDEX idx_categories_parent_category_id ON public.categories USING btree (parent_category_id);

CREATE INDEX idx_categories_type ON public.categories USING btree (type);

CREATE INDEX idx_categories_user_id ON public.categories USING btree (user_id);

CREATE INDEX contacts_org_active_idx ON public.contacts USING btree (organization_id) WHERE (deleted_at IS NULL);

CREATE INDEX contacts_org_name_trgm_idx ON public.contacts USING gin (name gin_trgm_ops) WHERE (deleted_at IS NULL);

CREATE INDEX contacts_user_active_idx ON public.contacts USING btree (user_id) WHERE (deleted_at IS NULL);

CREATE INDEX expenses_org_active_date_idx ON public.expenses USING btree (organization_id, date DESC) WHERE (deleted_at IS NULL);

CREATE INDEX expenses_org_category_date_idx ON public.expenses USING btree (organization_id, category, date DESC) WHERE (deleted_at IS NULL);

CREATE INDEX products_org_active_idx ON public.products USING btree (organization_id) WHERE (deleted_at IS NULL);

CREATE INDEX products_org_barcode_trgm_idx ON public.products USING gin (barcode gin_trgm_ops) WHERE ((deleted_at IS NULL) AND (barcode IS NOT NULL));

CREATE INDEX products_org_name_trgm_idx ON public.products USING gin (name gin_trgm_ops) WHERE (deleted_at IS NULL);

CREATE INDEX products_org_sku_trgm_idx ON public.products USING gin (sku gin_trgm_ops) WHERE ((deleted_at IS NULL) AND (sku IS NOT NULL));

CREATE INDEX products_user_active_idx ON public.products USING btree (user_id) WHERE (deleted_at IS NULL);

CREATE UNIQUE INDEX products_org_barcode_unique ON public.products USING btree (organization_id, barcode) WHERE ((barcode IS NOT NULL) AND (deleted_at IS NULL));

CREATE INDEX purchase_items_product_active_idx ON public.purchase_items USING btree (product_id) WHERE (deleted_at IS NULL);

CREATE INDEX purchase_items_purchase_id_active_idx ON public.purchase_items USING btree (purchase_id) WHERE (deleted_at IS NULL);

CREATE INDEX purchase_payments_org_idx ON public.purchase_payments USING btree (organization_id);

CREATE INDEX purchase_payments_purchase_idx ON public.purchase_payments USING btree (purchase_id, date DESC);

CREATE INDEX purchases_notes_trgm_idx ON public.purchases USING gin (notes gin_trgm_ops) WHERE ((deleted_at IS NULL) AND (notes IS NOT NULL));

CREATE INDEX purchases_org_active_date_idx ON public.purchases USING btree (organization_id, date DESC) WHERE (deleted_at IS NULL);

CREATE INDEX purchases_org_supplier_open_idx ON public.purchases USING btree (organization_id, supplier_id, date) WHERE ((deleted_at IS NULL) AND (payment_status = ANY (ARRAY['partial'::text, 'credit'::text])));

CREATE INDEX purchases_user_active_date_idx ON public.purchases USING btree (user_id, date DESC) WHERE (deleted_at IS NULL);

CREATE INDEX idx_recurring_transactions_account_id ON public.recurring_transactions USING btree (account_id);

CREATE INDEX idx_recurring_transactions_category_id ON public.recurring_transactions USING btree (category_id);

CREATE INDEX idx_recurring_transactions_next_occurrence_date ON public.recurring_transactions USING btree (next_occurrence_date);

CREATE INDEX idx_recurring_transactions_type ON public.recurring_transactions USING btree (type);

CREATE INDEX idx_recurring_transactions_user_id ON public.recurring_transactions USING btree (user_id);

CREATE INDEX sale_items_product_id_active_idx ON public.sale_items USING btree (product_id) WHERE (deleted_at IS NULL);

CREATE INDEX sale_items_sale_id_active_idx ON public.sale_items USING btree (sale_id) WHERE (deleted_at IS NULL);

CREATE INDEX sale_payments_org_date_active_idx ON public.sale_payments USING btree (organization_id, date) WHERE (deleted_at IS NULL);

CREATE INDEX sale_payments_org_idx ON public.sale_payments USING btree (organization_id);

CREATE INDEX sale_payments_sale_idx ON public.sale_payments USING btree (sale_id, date DESC);

CREATE INDEX sales_notes_trgm_idx ON public.sales USING gin (notes gin_trgm_ops) WHERE ((deleted_at IS NULL) AND (notes IS NOT NULL));

CREATE INDEX sales_org_active_date_idx ON public.sales USING btree (organization_id, date DESC) WHERE (deleted_at IS NULL);

CREATE INDEX sales_org_customer_open_date_idx ON public.sales USING btree (organization_id, customer_id, date, id) WHERE ((deleted_at IS NULL) AND (payment_status <> 'paid'::text) AND (customer_id IS NOT NULL));

CREATE INDEX sales_user_active_date_idx ON public.sales USING btree (user_id, date DESC) WHERE (deleted_at IS NULL);

CREATE INDEX stock_movements_org_created_idx ON public.stock_movements USING btree (organization_id, created_at DESC);

CREATE INDEX stock_movements_product_created_idx ON public.stock_movements USING btree (product_id, created_at DESC);

CREATE INDEX stock_movements_reference_idx ON public.stock_movements USING btree (reference_id) WHERE (reference_id IS NOT NULL);

CREATE INDEX idx_tags_name ON public.tags USING btree (name);

CREATE INDEX idx_tags_user_id ON public.tags USING btree (user_id);

CREATE INDEX idx_transaction_tags_tag_id ON public.transaction_tags USING btree (tag_id);

CREATE INDEX idx_transaction_tags_transaction_id ON public.transaction_tags USING btree (transaction_id);

CREATE INDEX idx_transactions_account_id ON public.transactions USING btree (account_id);

CREATE INDEX idx_transactions_category_id ON public.transactions USING btree (category_id);

CREATE INDEX idx_transactions_date ON public.transactions USING btree (date);

CREATE INDEX idx_transactions_destination_account_id ON public.transactions USING btree (destination_account_id);

CREATE INDEX idx_transactions_type ON public.transactions USING btree (type);

CREATE INDEX idx_transactions_user_id ON public.transactions USING btree (user_id);

CREATE INDEX transactions_user_date_idx ON public.transactions USING btree (user_id, date DESC);

CREATE OR REPLACE FUNCTION public._business_cash_movements(p_organization_id uuid)
 RETURNS TABLE(moved_at timestamp with time zone, kind text, account text, amount numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public._business_pnl(p_organization_id uuid, p_start timestamp with time zone, p_end timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public._escape_ilike_pattern(p_term text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select replace(replace(replace(p_term, '\', '\\'), '%', '\%'), '_', '\_');
$function$
;

CREATE OR REPLACE FUNCTION public._product_cost_at(p_product_id uuid, p_at timestamp with time zone)
 RETURNS numeric
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.analytics_period_bounds(p_period text, p_timezone text DEFAULT 'America/El_Salvador'::text, OUT o_start timestamp with time zone, OUT o_end timestamp with time zone)
 RETURNS record
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
declare
  v_today date;
  v_month_start date;
  v_year int;
  v_month int;
begin
  if p_period is null then
    raise exception 'Invalid period';
  end if;

  if p_period = 'all_time' then
    o_start := null;
    o_end := null;
    return;
  end if;

  if p_period ~ '^\d{4}-(0[1-9]|1[0-2])$' then
    v_year := split_part(p_period, '-', 1)::int;
    v_month := split_part(p_period, '-', 2)::int;
    v_month_start := make_date(v_year, v_month, 1);
    o_start := (v_month_start::timestamp at time zone p_timezone);
    o_end := ((v_month_start + interval '1 month')::timestamp at time zone p_timezone);
    return;
  end if;

  if p_period not in ('today', 'this_month', 'last_month', 'last_30_days') then
    raise exception 'Invalid period';
  end if;

  v_today := (timezone(p_timezone, now()))::date;

  if p_period = 'today' then
    o_start := (v_today::timestamp at time zone p_timezone);
    o_end := ((v_today + 1)::timestamp at time zone p_timezone);
  elsif p_period = 'this_month' then
    v_month_start := date_trunc('month', v_today::timestamp)::date;
    o_start := (v_month_start::timestamp at time zone p_timezone);
    o_end := ((v_month_start + interval '1 month')::timestamp at time zone p_timezone);
  elsif p_period = 'last_month' then
    v_month_start := date_trunc('month', v_today::timestamp)::date;
    o_start := (((v_month_start - interval '1 month')::date)::timestamp at time zone p_timezone);
    o_end := (v_month_start::timestamp at time zone p_timezone);
  else
    o_start := ((v_today - 30)::timestamp at time zone p_timezone);
    o_end := ((v_today + 1)::timestamp at time zone p_timezone);
  end if;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.apply_stock_movement(p_organization_id uuid, p_product_id uuid, p_delta numeric, p_reason text, p_reference_id uuid DEFAULT NULL::uuid, p_notes text DEFAULT NULL::text, p_allow_negative boolean DEFAULT false, p_user_id uuid DEFAULT NULL::uuid, p_require_active boolean DEFAULT false, p_insufficient_message text DEFAULT NULL::text)
 RETURNS stock_movements
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_product public.products;
  v_after numeric;
  v_movement public.stock_movements;
begin
  if p_delta is null or p_delta = 0 then
    return null;
  end if;

  select * into v_product
  from public.products
  where id = p_product_id
    and organization_id = p_organization_id
  for update;

  if v_product.id is null or (p_require_active and v_product.deleted_at is not null) then
    raise exception 'Product not found';
  end if;

  v_after := v_product.stock + p_delta;

  if v_after < 0 and not coalesce(p_allow_negative, false) then
    raise exception '%', coalesce(
      p_insufficient_message,
      format('Insufficient stock for product %s', p_product_id)
    );
  end if;

  update public.products
  set stock = v_after
  where id = p_product_id;

  insert into public.stock_movements (
    organization_id, product_id, user_id,
    quantity_delta, reason, notes, stock_before, stock_after, reference_id
  )
  values (
    p_organization_id, p_product_id,
    coalesce(p_user_id, auth.uid(), v_product.user_id),
    p_delta, p_reason, p_notes, v_product.stock, v_after, p_reference_id
  )
  returning * into v_movement;

  return v_movement;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.cancel_pending_purchase(p_purchase_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_purchase public.purchases;
  v_ts timestamptz := now();
begin
  select * into v_purchase from public.purchases
  where id = p_purchase_id and deleted_at is null;

  if v_purchase.id is null then return; end if;
  if v_purchase.user_id <> auth.uid() then raise exception 'Forbidden'; end if;
  if not public.user_has_org_access(v_purchase.organization_id) then
    raise exception 'Forbidden';
  end if;
  if v_purchase.receipt_status <> 'pending' then
    raise exception 'Only pending purchases can be cancelled';
  end if;

  update public.purchase_items set deleted_at = v_ts
  where purchase_id = p_purchase_id and deleted_at is null;

  update public.purchases
  set receipt_status = 'cancelled', deleted_at = v_ts
  where id = p_purchase_id;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.create_purchase_with_items(p_organization_id uuid, p_supplier_id uuid, p_date timestamp with time zone, p_notes text, p_receipt_status text, p_items jsonb, p_expected_at timestamp with time zone DEFAULT NULL::timestamp with time zone, p_payment_method text DEFAULT 'cash'::text, p_amount_paid numeric DEFAULT NULL::numeric, p_fees_amount numeric DEFAULT 0, p_fees_notes text DEFAULT NULL::text)
 RETURNS purchases
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_purchase public.purchases;
  v_item jsonb;
  v_product_id uuid;
  v_qty_ordered numeric;
  v_qty_received numeric;
  v_unit_cost numeric;
  v_line_total numeric;
  v_subtotal numeric := 0;
  v_fees numeric := 0;
  v_total numeric := 0;
  v_amount_paid numeric;
  v_payment_status text;
  v_uom public.unit_of_measure;
  v_received_at timestamptz;
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;
  if not public.user_has_org_access(p_organization_id) then
    raise exception 'No access to organization';
  end if;
  if p_receipt_status is null or p_receipt_status not in ('pending', 'received') then
    raise exception 'Invalid receipt status';
  end if;
  if p_payment_method is null or p_payment_method not in ('cash', 'transfer', 'credit') then
    raise exception 'Invalid payment method';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Add at least one line item';
  end if;

  v_fees := coalesce(p_fees_amount, 0);

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty_ordered := coalesce(
      (v_item->>'quantity_ordered')::numeric,
      (v_item->>'quantity')::numeric
    );
    v_unit_cost := (v_item->>'unit_cost')::numeric;
    if (v_item->>'product_id') is null then
      raise exception 'Product is required';
    end if;
    if v_qty_ordered is null or v_qty_ordered <= 0 then
      raise exception 'Quantity ordered must be positive';
    end if;
    if v_unit_cost is null or v_unit_cost < 0 then
      raise exception 'Unit cost must be non-negative';
    end if;

    if p_receipt_status = 'received' then
      v_qty_received := coalesce(
        (v_item->>'quantity_received')::numeric,
        v_qty_ordered
      );
      if v_qty_received is null or v_qty_received <= 0 then
        raise exception 'Quantity received must be positive';
      end if;
      v_line_total := trunc(v_qty_received * v_unit_cost, 3);
    else
      v_line_total := trunc(v_qty_ordered * v_unit_cost, 3);
    end if;

    v_subtotal := v_subtotal + v_line_total;
  end loop;

  v_total := trunc(v_subtotal + v_fees, 3);

  if p_receipt_status = 'received' then
    v_amount_paid := coalesce(p_amount_paid, v_total);
    if v_amount_paid < 0 or v_amount_paid > v_total then
      raise exception 'Amount paid must be between 0 and total';
    end if;
    if v_amount_paid < v_total and p_supplier_id is null then
      raise exception 'Supplier required for partial or credit purchases';
    end if;
    if v_amount_paid >= v_total then
      v_payment_status := 'paid';
      v_amount_paid := v_total;
    elsif v_amount_paid > 0 then
      v_payment_status := 'partial';
    else
      v_payment_status := 'credit';
    end if;
    v_received_at := p_date;
  else
    v_amount_paid := 0;
    v_payment_status := 'unpaid';
    v_received_at := null;
  end if;

  insert into public.purchases (
    user_id, organization_id, supplier_id, date, notes,
    receipt_status, expected_at, received_at,
    subtotal, fees_amount, fees_notes, total,
    payment_method, payment_status, amount_paid, deleted_at
  )
  values (
    v_user_id, p_organization_id, p_supplier_id, p_date, p_notes,
    p_receipt_status, p_expected_at, v_received_at,
    v_subtotal, v_fees, p_fees_notes, v_total,
    p_payment_method, v_payment_status, v_amount_paid, null
  )
  returning * into v_purchase;

  if p_receipt_status = 'received' and v_amount_paid > 0 and v_payment_status <> 'paid' then
    insert into public.purchase_payments (
      organization_id, purchase_id, user_id, amount, payment_method, date, notes
    )
    values (
      p_organization_id, v_purchase.id, v_user_id, v_amount_paid,
      p_payment_method, p_date, p_notes
    );
  end if;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_product_id := (v_item->>'product_id')::uuid;
    v_qty_ordered := coalesce(
      (v_item->>'quantity_ordered')::numeric,
      (v_item->>'quantity')::numeric
    );
    v_unit_cost := (v_item->>'unit_cost')::numeric;

    if p_receipt_status = 'received' then
      v_qty_received := coalesce(
        (v_item->>'quantity_received')::numeric,
        v_qty_ordered
      );
      v_line_total := trunc(v_qty_received * v_unit_cost, 3);
    else
      v_qty_received := null;
      v_line_total := trunc(v_qty_ordered * v_unit_cost, 3);
    end if;

    select unit_of_measure into v_uom from public.products
    where id = v_product_id and organization_id = p_organization_id and deleted_at is null;

    if v_uom is null then
      raise exception 'Product not found';
    end if;

    insert into public.purchase_items (
      purchase_id, product_id, quantity, quantity_ordered, quantity_received,
      unit_cost, line_total, unit_of_measure, deleted_at
    )
    values (
      v_purchase.id, v_product_id, coalesce(v_qty_received, v_qty_ordered),
      v_qty_ordered, v_qty_received, v_unit_cost, v_line_total, v_uom, null
    );

    if p_receipt_status = 'received' then
      perform public.apply_stock_movement(
        p_organization_id, v_product_id, v_qty_received, 'purchase_receive',
        v_purchase.id, null, true, v_user_id, true, null
      );
    end if;
  end loop;

  return v_purchase;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.create_sale_with_items(p_organization_id uuid, p_customer_id uuid, p_date timestamp with time zone, p_notes text, p_payment_method text, p_apply_card_surcharge boolean, p_amount_paid numeric, p_items jsonb)
 RETURNS sales
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_sale public.sales;
  v_item jsonb;
  v_product_id uuid;
  v_qty numeric;
  v_unit_price numeric;
  v_line_total numeric;
  v_subtotal numeric := 0;
  v_surcharge numeric := 0;
  v_total numeric := 0;
  v_amount_paid numeric;
  v_payment_status text;
  v_uom public.unit_of_measure;
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;
  if not public.user_has_org_access(p_organization_id) then
    raise exception 'No access to organization';
  end if;
  if p_payment_method is null or p_payment_method not in ('cash', 'card', 'transfer') then
    raise exception 'Invalid payment method';
  end if;
  if p_apply_card_surcharge and p_payment_method <> 'card' then
    raise exception 'Card surcharge only applies to card payments';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Add at least one line item';
  end if;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item->>'quantity')::numeric;
    v_unit_price := (v_item->>'unit_price')::numeric;
    if (v_item->>'product_id') is null then
      raise exception 'Product is required';
    end if;
    if v_qty is null or v_qty <= 0 then
      raise exception 'Quantity must be positive';
    end if;
    if v_unit_price is null or v_unit_price < 0 then
      raise exception 'Unit price must be non-negative';
    end if;
    v_line_total := trunc(v_qty * v_unit_price, 3);
    v_subtotal := v_subtotal + v_line_total;
  end loop;

  if p_payment_method = 'card' then
    v_surcharge := trunc(v_subtotal * 0.05, 3);
  end if;

  if coalesce(p_apply_card_surcharge, false) then
    v_total := v_subtotal + v_surcharge;
  else
    v_total := v_subtotal;
  end if;

  v_amount_paid := coalesce(p_amount_paid, v_total);
  if v_amount_paid < 0 or v_amount_paid > v_total then
    raise exception 'Amount paid must be between 0 and total';
  end if;

  if v_amount_paid < v_total and p_customer_id is null then
    raise exception 'Customer required for partial or credit sales';
  end if;

  if v_amount_paid >= v_total then
    v_payment_status := 'paid';
    v_amount_paid := v_total;
  elsif v_amount_paid > 0 then
    v_payment_status := 'partial';
  else
    v_payment_status := 'credit';
  end if;

  insert into public.sales (
    user_id, organization_id, customer_id, date, notes,
    subtotal, card_surcharge_rate, card_surcharge_amount, apply_card_surcharge,
    total, payment_method, payment_status, amount_paid, deleted_at
  )
  values (
    v_user_id, p_organization_id, p_customer_id, p_date, p_notes,
    v_subtotal,
    case when p_payment_method = 'card' then 0.05 else null end,
    v_surcharge,
    coalesce(p_apply_card_surcharge, false),
    v_total, p_payment_method, v_payment_status, v_amount_paid, null
  )
  returning * into v_sale;

  if v_amount_paid > 0 and v_payment_status <> 'paid' then
    insert into public.sale_payments (
      organization_id, sale_id, user_id, amount, payment_method, date, notes
    )
    values (
      p_organization_id, v_sale.id, v_user_id, v_amount_paid,
      p_payment_method, p_date, p_notes
    );
  end if;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_product_id := (v_item->>'product_id')::uuid;
    v_qty := (v_item->>'quantity')::numeric;
    v_unit_price := (v_item->>'unit_price')::numeric;
    v_line_total := trunc(v_qty * v_unit_price, 3);

    select unit_of_measure into v_uom from public.products
    where id = v_product_id and organization_id = p_organization_id and deleted_at is null;

    if v_uom is null then
      raise exception 'Product not found';
    end if;

    insert into public.sale_items (sale_id, product_id, quantity, unit_price, line_total, unit_of_measure, deleted_at)
    values (v_sale.id, v_product_id, v_qty, v_unit_price, v_line_total, v_uom, null);

    perform public.apply_stock_movement(
      p_organization_id, v_product_id, -v_qty, 'sale',
      v_sale.id, null, false, v_user_id, true,
      format('Insufficient stock for product %s', v_product_id)
    );
  end loop;

  return v_sale;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.create_stock_adjustment(p_organization_id uuid, p_product_id uuid, p_quantity_delta numeric, p_reason text, p_notes text DEFAULT NULL::text)
 RETURNS stock_movements
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;
  if not public.user_has_org_access(p_organization_id) then
    raise exception 'No access to organization';
  end if;
  if p_quantity_delta is null or p_quantity_delta = 0 then
    raise exception 'Quantity delta must be non-zero';
  end if;
  if p_reason is null or p_reason not in ('count_correction', 'personal_use', 'waste', 'gift', 'other') then
    raise exception 'Invalid adjustment reason';
  end if;

  return public.apply_stock_movement(
    p_organization_id, p_product_id, p_quantity_delta, p_reason,
    null, p_notes, false, v_user_id, true,
    'Insufficient stock for adjustment'
  );
end;
$function$
;

CREATE OR REPLACE FUNCTION public.get_business_overview(p_organization_id uuid, p_timezone text DEFAULT 'America/El_Salvador'::text, p_period text DEFAULT 'this_month'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.get_customer_balances_agg(p_organization_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  if not public.user_has_org_access(p_organization_id) then
    raise exception 'No access to organization';
  end if;

  return coalesce(
    (
      select jsonb_agg(
        jsonb_build_object(
          'customer_id', x.customer_id,
          'balance_due', x.balance_due,
          'open_sale_count', x.open_sale_count
        )
        order by x.balance_due desc
      )
      from (
        select
          s.customer_id,
          coalesce(sum(s.balance_due), 0)::numeric as balance_due,
          count(*)::int as open_sale_count
        from public.sales s
        where s.organization_id = p_organization_id
          and s.deleted_at is null
          and s.payment_status <> 'paid'
          and s.customer_id is not null
        group by s.customer_id
      ) x
    ),
    '[]'::jsonb
  );
end;
$function$
;

CREATE OR REPLACE FUNCTION public.get_product_insights(p_organization_id uuid, p_period text DEFAULT 'this_month'::text, p_timezone text DEFAULT 'America/El_Salvador'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.get_sale_insights(p_organization_id uuid, p_period text DEFAULT 'this_month'::text, p_timezone text DEFAULT 'America/El_Salvador'::text, p_top_n integer DEFAULT 5, p_walk_in_label text DEFAULT 'Walk-in'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.get_supplier_balances_agg(p_organization_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  if not public.user_has_org_access(p_organization_id) then
    raise exception 'No access to organization';
  end if;

  return coalesce(
    (
      select jsonb_agg(
        jsonb_build_object(
          'supplier_id', x.supplier_id,
          'balance_due', x.balance_due,
          'open_purchase_count', x.open_purchase_count
        )
        order by x.balance_due desc
      )
      from (
        select
          p.supplier_id,
          coalesce(sum(p.total - p.amount_paid), 0)::numeric as balance_due,
          count(*)::int as open_purchase_count
        from public.purchases p
        where p.organization_id = p_organization_id
          and p.deleted_at is null
          and p.receipt_status = 'received'
          and p.payment_status in ('partial', 'credit')
          and p.supplier_id is not null
          and p.total - p.amount_paid > 0
        group by p.supplier_id
      ) x
    ),
    '[]'::jsonb
  );
end;
$function$
;

CREATE OR REPLACE FUNCTION public.get_user_month_expense_total(p_timezone text DEFAULT 'America/El_Salvador'::text)
 RETURNS numeric
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_bounds record;
  v_total numeric;
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_bounds
  from public.analytics_period_bounds('this_month', p_timezone);

  select coalesce(sum(t.amount), 0)
  into v_total
  from public.transactions t
  where t.user_id = v_user_id
    and t.type = 'expense'
    and t.date >= v_bounds.o_start
    and t.date < v_bounds.o_end;

  return v_total;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  insert into public.profiles (id, first_name)
  values (new.id, new.raw_user_meta_data ->> 'first_name')
  on conflict (id) do nothing;
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.list_purchases_paginated(p_organization_id uuid, p_page integer DEFAULT 1, p_page_size integer DEFAULT 10, p_search text DEFAULT NULL::text, p_date_from timestamp with time zone DEFAULT NULL::timestamp with time zone, p_date_to timestamp with time zone DEFAULT NULL::timestamp with time zone, p_receipt_status text DEFAULT NULL::text, p_payment_status text DEFAULT NULL::text, p_payment_method text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_page int := greatest(coalesce(p_page, 1), 1);
  v_page_size int := least(greatest(coalesce(p_page_size, 10), 1), 100);
  v_offset int;
  v_term text;
  v_pattern text;
  v_result jsonb;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  if not public.user_has_org_access(p_organization_id) then
    raise exception 'No access to organization';
  end if;

  v_offset := (v_page - 1) * v_page_size;
  v_term := nullif(trim(coalesce(p_search, '')), '');
  if v_term is not null then
    v_pattern := '%' || public._escape_ilike_pattern(v_term) || '%';
  end if;

  with filtered as (
    select p.*
    from public.purchases p
    where p.organization_id = p_organization_id
      and p.deleted_at is null
      and (p_date_from is null or p.date >= p_date_from)
      and (p_date_to is null or p.date <= p_date_to)
      and (p_receipt_status is null or p_receipt_status = 'all' or p.receipt_status = p_receipt_status)
      and (p_payment_status is null or p_payment_status = 'all' or p.payment_status = p_payment_status)
      and (p_payment_method is null or p_payment_method = 'all' or p.payment_method = p_payment_method)
      and (
        v_pattern is null
        or p.notes ilike v_pattern escape '\'
        or p.fees_notes ilike v_pattern escape '\'
        or p.total::text ilike v_pattern escape '\'
        or exists (
          select 1
          from public.contacts c
          where c.id = p.supplier_id
            and c.deleted_at is null
            and c.name ilike v_pattern escape '\'
        )
        or exists (
          select 1
          from public.purchase_items pi
          join public.products pr on pr.id = pi.product_id
          where pi.purchase_id = p.id
            and pi.deleted_at is null
            and (
              pr.name ilike v_pattern escape '\'
              or coalesce(pr.sku, '') ilike v_pattern escape '\'
              or coalesce(pr.barcode, '') ilike v_pattern escape '\'
            )
        )
      )
  ),
  counted as (
    select count(*)::int as total from filtered
  ),
  page_rows as (
    select
      to_jsonb(p) || jsonb_build_object(
        'purchase_items',
        (
          select coalesce(
            jsonb_agg(
              jsonb_build_object(
                'id', pi.id,
                'quantity', coalesce(pi.quantity_ordered, pi.quantity),
                'deleted_at', pi.deleted_at,
                'products', case
                  when pr.id is null then null
                  else jsonb_build_object('name', pr.name)
                end
              )
              order by pi.id
            ),
            '[]'::jsonb
          )
          from public.purchase_items pi
          left join public.products pr on pr.id = pi.product_id
          where pi.purchase_id = p.id
        )
      ) as row_data
    from filtered p
    order by p.date desc, p.id desc
    limit v_page_size
    offset v_offset
  )
  select jsonb_build_object(
    'data', coalesce((select jsonb_agg(row_data) from page_rows), '[]'::jsonb),
    'total', (select total from counted),
    'page', v_page,
    'page_size', v_page_size
  )
  into v_result;

  return v_result;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.list_sales_paginated(p_organization_id uuid, p_page integer DEFAULT 1, p_page_size integer DEFAULT 10, p_search text DEFAULT NULL::text, p_date_from timestamp with time zone DEFAULT NULL::timestamp with time zone, p_date_to timestamp with time zone DEFAULT NULL::timestamp with time zone, p_payment_method text DEFAULT NULL::text, p_payment_status text DEFAULT NULL::text, p_customer_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_page int := greatest(coalesce(p_page, 1), 1);
  v_page_size int := least(greatest(coalesce(p_page_size, 10), 1), 100);
  v_offset int;
  v_term text;
  v_pattern text;
  v_result jsonb;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  if not public.user_has_org_access(p_organization_id) then
    raise exception 'No access to organization';
  end if;

  v_offset := (v_page - 1) * v_page_size;
  v_term := nullif(trim(coalesce(p_search, '')), '');
  if v_term is not null then
    v_pattern := '%' || public._escape_ilike_pattern(v_term) || '%';
  end if;

  with filtered as (
    select s.*
    from public.sales s
    where s.organization_id = p_organization_id
      and s.deleted_at is null
      and (p_date_from is null or s.date >= p_date_from)
      and (p_date_to is null or s.date <= p_date_to)
      and (p_payment_method is null or p_payment_method = 'all' or s.payment_method = p_payment_method)
      and (p_payment_status is null or p_payment_status = 'all' or s.payment_status = p_payment_status)
      and (p_customer_id is null or s.customer_id = p_customer_id)
      and (
        v_pattern is null
        or s.notes ilike v_pattern escape '\'
        or s.total::text ilike v_pattern escape '\'
        or exists (
          select 1
          from public.contacts c
          where c.id = s.customer_id
            and c.deleted_at is null
            and c.name ilike v_pattern escape '\'
        )
        or exists (
          select 1
          from public.sale_items si
          join public.products p on p.id = si.product_id
          where si.sale_id = s.id
            and si.deleted_at is null
            and (
              p.name ilike v_pattern escape '\'
              or coalesce(p.sku, '') ilike v_pattern escape '\'
              or coalesce(p.barcode, '') ilike v_pattern escape '\'
            )
        )
      )
  ),
  counted as (
    select count(*)::int as total from filtered
  ),
  page_rows as (
    select
      to_jsonb(s) || jsonb_build_object(
        'sale_items',
        (
          select coalesce(
            jsonb_agg(
              jsonb_build_object(
                'quantity', si.quantity,
                'deleted_at', si.deleted_at,
                'products', case
                  when pr.id is null then null
                  else jsonb_build_object('name', pr.name)
                end
              )
              order by si.id
            ),
            '[]'::jsonb
          )
          from public.sale_items si
          left join public.products pr on pr.id = si.product_id
          where si.sale_id = s.id
        )
      ) as row_data
    from filtered s
    order by s.date desc, s.id desc
    limit v_page_size
    offset v_offset
  )
  select jsonb_build_object(
    'data', coalesce((select jsonb_agg(row_data) from page_rows), '[]'::jsonb),
    'total', (select total from counted),
    'page', v_page,
    'page_size', v_page_size
  )
  into v_result;

  return v_result;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.products_guard_stock_update()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  if new.stock is distinct from old.stock
     and current_user in ('anon', 'authenticated') then
    raise exception 'Stock can only change through sales, purchases, or stock adjustments';
  end if;
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.products_log_initial_stock()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if coalesce(new.stock, 0) <> 0 and new.organization_id is not null then
    insert into public.stock_movements (
      organization_id, product_id, user_id,
      quantity_delta, reason, notes, stock_before, stock_after
    )
    values (
      new.organization_id, new.id, coalesce(auth.uid(), new.user_id),
      new.stock, 'initial_stock', null, 0, new.stock
    );
  end if;
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.purchase_payment_status_from_amounts(p_amount_paid numeric, p_total numeric)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select case
    when coalesce(p_amount_paid, 0) >= p_total then 'paid'
    when coalesce(p_amount_paid, 0) > 0 then 'partial'
    else 'credit'
  end;
$function$
;

CREATE OR REPLACE FUNCTION public.receive_purchase(p_purchase_id uuid, p_items jsonb, p_date timestamp with time zone DEFAULT NULL::timestamp with time zone, p_notes text DEFAULT NULL::text, p_payment_method text DEFAULT 'cash'::text, p_amount_paid numeric DEFAULT NULL::numeric, p_fees_amount numeric DEFAULT 0, p_fees_notes text DEFAULT NULL::text)
 RETURNS purchases
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_purchase public.purchases;
  v_item jsonb;
  v_product_id uuid;
  v_qty_ordered numeric;
  v_qty_received numeric;
  v_unit_cost numeric;
  v_line_total numeric;
  v_subtotal numeric := 0;
  v_fees numeric := 0;
  v_total numeric := 0;
  v_amount_paid numeric;
  v_payment_status text;
  v_uom public.unit_of_measure;
  v_received_at timestamptz := coalesce(p_date, now());
  v_ts timestamptz := now();
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;
  if p_payment_method is null or p_payment_method not in ('cash', 'transfer', 'credit') then
    raise exception 'Invalid payment method';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Add at least one line item';
  end if;

  select * into v_purchase from public.purchases
  where id = p_purchase_id and deleted_at is null
  for update;

  if v_purchase.id is null then
    raise exception 'Purchase not found';
  end if;
  if not public.user_has_org_access(v_purchase.organization_id) then
    raise exception 'No access to organization';
  end if;
  if v_purchase.receipt_status <> 'pending' then
    raise exception 'Only pending purchases can be received';
  end if;

  v_fees := coalesce(p_fees_amount, 0);

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty_received := coalesce(
      (v_item->>'quantity_received')::numeric,
      (v_item->>'quantity_ordered')::numeric,
      (v_item->>'quantity')::numeric
    );
    v_unit_cost := (v_item->>'unit_cost')::numeric;
    if (v_item->>'product_id') is null then
      raise exception 'Product is required';
    end if;
    if v_qty_received is null or v_qty_received <= 0 then
      raise exception 'Quantity received must be positive';
    end if;
    if v_unit_cost is null or v_unit_cost < 0 then
      raise exception 'Unit cost must be non-negative';
    end if;
    v_line_total := trunc(v_qty_received * v_unit_cost, 3);
    v_subtotal := v_subtotal + v_line_total;
  end loop;

  v_total := trunc(v_subtotal + v_fees, 3);
  v_amount_paid := coalesce(p_amount_paid, v_total);

  if v_amount_paid < 0 or v_amount_paid > v_total then
    raise exception 'Amount paid must be between 0 and total';
  end if;
  if v_amount_paid < v_total and v_purchase.supplier_id is null then
    raise exception 'Supplier required for partial or credit purchases';
  end if;

  if v_amount_paid >= v_total then
    v_payment_status := 'paid';
    v_amount_paid := v_total;
  elsif v_amount_paid > 0 then
    v_payment_status := 'partial';
  else
    v_payment_status := 'credit';
  end if;

  update public.purchase_items set deleted_at = v_ts
  where purchase_id = p_purchase_id and deleted_at is null;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_product_id := (v_item->>'product_id')::uuid;
    v_qty_ordered := coalesce(
      (v_item->>'quantity_ordered')::numeric,
      (v_item->>'quantity_received')::numeric,
      (v_item->>'quantity')::numeric
    );
    v_qty_received := coalesce(
      (v_item->>'quantity_received')::numeric,
      v_qty_ordered
    );
    v_unit_cost := (v_item->>'unit_cost')::numeric;
    v_line_total := trunc(v_qty_received * v_unit_cost, 3);

    select unit_of_measure into v_uom from public.products
    where id = v_product_id and organization_id = v_purchase.organization_id and deleted_at is null;

    if v_uom is null then
      raise exception 'Product not found';
    end if;

    insert into public.purchase_items (
      purchase_id, product_id, quantity, quantity_ordered, quantity_received,
      unit_cost, line_total, unit_of_measure, deleted_at
    )
    values (
      p_purchase_id, v_product_id, v_qty_received, v_qty_ordered, v_qty_received,
      v_unit_cost, v_line_total, v_uom, null
    );

    perform public.apply_stock_movement(
      v_purchase.organization_id, v_product_id, v_qty_received, 'purchase_receive',
      p_purchase_id, null, true, v_user_id, true, null
    );
  end loop;

  update public.purchases
  set
    receipt_status = 'received',
    received_at = v_received_at,
    date = coalesce(p_date, date),
    notes = coalesce(p_notes, notes),
    subtotal = v_subtotal,
    fees_amount = v_fees,
    fees_notes = coalesce(p_fees_notes, fees_notes),
    total = v_total,
    payment_method = p_payment_method,
    payment_status = v_payment_status,
    amount_paid = v_amount_paid
  where id = p_purchase_id
  returning * into v_purchase;

  if v_amount_paid > 0 then
    insert into public.purchase_payments (
      organization_id, purchase_id, user_id, amount, payment_method, date, notes
    )
    values (
      v_purchase.organization_id, p_purchase_id, v_user_id, v_amount_paid,
      p_payment_method, v_received_at, p_notes
    );
  end if;

  return v_purchase;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.record_customer_payment(p_organization_id uuid, p_customer_id uuid, p_amount numeric, p_payment_method text, p_date timestamp with time zone DEFAULT now(), p_notes text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_sale public.sales;
  v_remaining numeric;
  v_apply numeric;
  v_balance numeric;
  v_new_paid numeric;
  v_total_balance numeric := 0;
  v_allocations jsonb := '[]'::jsonb;
  v_pay_date timestamptz := coalesce(p_date, now());
  v_amount numeric;
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;
  if not public.user_has_org_access(p_organization_id) then
    raise exception 'No access to organization';
  end if;
  if p_customer_id is null then
    raise exception 'Customer is required';
  end if;

  v_amount := round(p_amount, 3);

  if v_amount is null or v_amount <= 0 then
    raise exception 'Payment amount must be positive';
  end if;
  if p_payment_method is null or p_payment_method not in ('cash', 'card', 'transfer') then
    raise exception 'Invalid payment method';
  end if;

  select coalesce(sum(s.total - s.amount_paid), 0)
  into v_total_balance
  from public.sales s
  where s.organization_id = p_organization_id
    and s.customer_id = p_customer_id
    and s.deleted_at is null
    and s.payment_status <> 'paid';

  if v_total_balance <= 0 then
    raise exception 'No open balance for customer';
  end if;
  if v_amount > v_total_balance then
    raise exception 'Payment exceeds balance due';
  end if;

  v_remaining := v_amount;

  for v_sale in
    select *
    from public.sales
    where organization_id = p_organization_id
      and customer_id = p_customer_id
      and deleted_at is null
      and payment_status <> 'paid'
    order by date asc, id asc
    for update
  loop
    exit when v_remaining <= 0;

    v_balance := v_sale.total - v_sale.amount_paid;
    if v_balance <= 0 then
      continue;
    end if;

    v_apply := least(v_remaining, v_balance);

    insert into public.sale_payments (
      organization_id, sale_id, user_id, amount, payment_method, date, notes
    )
    values (
      p_organization_id, v_sale.id, v_user_id, v_apply,
      p_payment_method, v_pay_date, p_notes
    );

    v_new_paid := v_sale.amount_paid + v_apply;

    update public.sales
    set
      amount_paid = v_new_paid,
      payment_status = case
        when v_new_paid >= total then 'paid'
        when v_new_paid > 0 then 'partial'
        else 'credit'
      end
    where id = v_sale.id;

    v_allocations := v_allocations || jsonb_build_array(
      jsonb_build_object('sale_id', v_sale.id, 'amount', v_apply)
    );
    v_remaining := v_remaining - v_apply;
  end loop;

  if v_remaining > 0 then
    raise exception 'Payment exceeds balance due';
  end if;

  return jsonb_build_object(
    'customer_id', p_customer_id,
    'amount', v_amount,
    'allocations', v_allocations
  );
end;
$function$
;

CREATE OR REPLACE FUNCTION public.record_purchase_payment(p_purchase_id uuid, p_amount numeric, p_payment_method text, p_date timestamp with time zone DEFAULT now(), p_notes text DEFAULT NULL::text)
 RETURNS purchases
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_purchase public.purchases;
  v_new_paid numeric;
  v_balance numeric;
  v_amount numeric;
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  v_amount := round(p_amount, 3);

  if v_amount is null or v_amount <= 0 then
    raise exception 'Payment amount must be positive';
  end if;
  if p_payment_method is null or p_payment_method not in ('cash', 'transfer', 'credit') then
    raise exception 'Invalid payment method';
  end if;

  select * into v_purchase from public.purchases
  where id = p_purchase_id and deleted_at is null
  for update;

  if v_purchase.id is null then
    raise exception 'Purchase not found';
  end if;
  if not public.user_has_org_access(v_purchase.organization_id) then
    raise exception 'No access to organization';
  end if;
  if v_purchase.receipt_status <> 'received' then
    raise exception 'Cannot record payment until purchase is received';
  end if;
  if v_purchase.payment_status = 'paid' then
    raise exception 'Purchase is already fully paid';
  end if;

  v_balance := v_purchase.total - v_purchase.amount_paid;
  if v_amount > v_balance then
    raise exception 'Payment exceeds balance due';
  end if;

  insert into public.purchase_payments (
    organization_id, purchase_id, user_id, amount, payment_method, date, notes
  )
  values (
    v_purchase.organization_id, p_purchase_id, v_user_id, v_amount,
    p_payment_method, coalesce(p_date, now()), p_notes
  );

  v_new_paid := v_purchase.amount_paid + v_amount;

  update public.purchases
  set
    amount_paid = v_new_paid,
    payment_status = public.purchase_payment_status_from_amounts(v_new_paid, total)
  where id = p_purchase_id
  returning * into v_purchase;

  return v_purchase;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.record_sale_payment(p_sale_id uuid, p_amount numeric, p_payment_method text, p_date timestamp with time zone DEFAULT now(), p_notes text DEFAULT NULL::text)
 RETURNS sales
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_sale public.sales;
  v_new_paid numeric;
  v_balance numeric;
  v_amount numeric;
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  v_amount := round(p_amount, 3);

  if v_amount is null or v_amount <= 0 then
    raise exception 'Payment amount must be positive';
  end if;
  if p_payment_method is null or p_payment_method not in ('cash', 'card', 'transfer') then
    raise exception 'Invalid payment method';
  end if;

  select * into v_sale from public.sales
  where id = p_sale_id and deleted_at is null
  for update;

  if v_sale.id is null then
    raise exception 'Sale not found';
  end if;
  if not public.user_has_org_access(v_sale.organization_id) then
    raise exception 'No access to organization';
  end if;
  if v_sale.payment_status = 'paid' then
    raise exception 'Sale is already fully paid';
  end if;

  v_balance := v_sale.total - v_sale.amount_paid;
  if v_amount > v_balance then
    raise exception 'Payment exceeds balance due';
  end if;

  insert into public.sale_payments (
    organization_id, sale_id, user_id, amount, payment_method, date, notes
  )
  values (
    v_sale.organization_id, p_sale_id, v_user_id, v_amount,
    p_payment_method, coalesce(p_date, now()), p_notes
  );

  v_new_paid := v_sale.amount_paid + v_amount;

  update public.sales
  set
    amount_paid = v_new_paid,
    payment_status = case
      when v_new_paid >= total then 'paid'
      when v_new_paid > 0 then 'partial'
      else 'credit'
    end
  where id = p_sale_id
  returning * into v_sale;

  return v_sale;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.record_supplier_payment(p_organization_id uuid, p_supplier_id uuid, p_amount numeric, p_payment_method text, p_date timestamp with time zone DEFAULT now(), p_notes text DEFAULT NULL::text, p_purchase_ids uuid[] DEFAULT NULL::uuid[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_purchase public.purchases;
  v_amount numeric;
  v_remaining numeric;
  v_balance numeric;
  v_apply numeric;
  v_new_paid numeric;
  v_total_balance numeric := 0;
  v_allocations jsonb := '[]'::jsonb;
  v_pay_date timestamptz := coalesce(p_date, now());
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;
  if not public.user_has_org_access(p_organization_id) then
    raise exception 'No access to organization';
  end if;
  if p_supplier_id is null then
    raise exception 'Supplier is required';
  end if;

  v_amount := round(p_amount, 3);

  if v_amount is null or v_amount <= 0 then
    raise exception 'Payment amount must be positive';
  end if;
  if p_payment_method is null or p_payment_method not in ('cash', 'transfer', 'credit') then
    raise exception 'Invalid payment method';
  end if;
  if p_purchase_ids is not null and cardinality(p_purchase_ids) = 0 then
    raise exception 'Select at least one purchase';
  end if;

  -- Lock the open purchases first so the balance check and the split agree.
  perform 1
  from public.purchases
  where organization_id = p_organization_id
    and supplier_id = p_supplier_id
    and deleted_at is null
    and receipt_status = 'received'
    and payment_status in ('partial', 'credit')
    and (p_purchase_ids is null or id = any (p_purchase_ids))
  order by date asc, id asc
  for update;

  select coalesce(sum(total - amount_paid), 0)
  into v_total_balance
  from public.purchases
  where organization_id = p_organization_id
    and supplier_id = p_supplier_id
    and deleted_at is null
    and receipt_status = 'received'
    and payment_status in ('partial', 'credit')
    and (p_purchase_ids is null or id = any (p_purchase_ids));

  if v_total_balance <= 0 then
    raise exception 'No open balance for supplier';
  end if;
  if v_amount > v_total_balance then
    raise exception 'Payment exceeds balance due';
  end if;

  v_remaining := v_amount;

  for v_purchase in
    select *
    from public.purchases
    where organization_id = p_organization_id
      and supplier_id = p_supplier_id
      and deleted_at is null
      and receipt_status = 'received'
      and payment_status in ('partial', 'credit')
      and (p_purchase_ids is null or id = any (p_purchase_ids))
    order by date asc, id asc
  loop
    exit when v_remaining <= 0;

    v_balance := v_purchase.total - v_purchase.amount_paid;
    if v_balance <= 0 then
      continue;
    end if;

    v_apply := least(v_remaining, v_balance);

    insert into public.purchase_payments (
      organization_id, purchase_id, user_id, amount, payment_method, date, notes
    )
    values (
      p_organization_id, v_purchase.id, v_user_id, v_apply,
      p_payment_method, v_pay_date, p_notes
    );

    v_new_paid := v_purchase.amount_paid + v_apply;

    update public.purchases
    set
      amount_paid = v_new_paid,
      payment_status = public.purchase_payment_status_from_amounts(v_new_paid, total)
    where id = v_purchase.id;

    v_allocations := v_allocations || jsonb_build_array(
      jsonb_build_object('purchase_id', v_purchase.id, 'amount', v_apply)
    );
    v_remaining := v_remaining - v_apply;
  end loop;

  if v_remaining > 0 then
    raise exception 'Payment exceeds balance due';
  end if;

  return jsonb_build_object(
    'supplier_id', p_supplier_id,
    'amount', v_amount,
    'allocations', v_allocations
  );
end;
$function$
;

CREATE OR REPLACE FUNCTION public.sale_items_set_cost()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  new.unit_cost := public._product_cost_at(
    new.product_id,
    (select s.date from public.sales s where s.id = new.sale_id)
  );
  new.cost_estimated := false;
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.soft_delete_purchase(p_purchase_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_purchase public.purchases;
  v_item record;
  v_ts timestamptz := now();
  v_payment_count int;
begin
  select * into v_purchase from public.purchases where id = p_purchase_id and deleted_at is null for update;
  if v_purchase.id is null then return; end if;
  if v_purchase.user_id <> auth.uid() then raise exception 'Forbidden'; end if;
  if v_purchase.organization_id is not null and not public.user_has_org_access(v_purchase.organization_id) then
    raise exception 'Forbidden';
  end if;

  if v_purchase.receipt_status = 'pending' then
    update public.purchase_items set deleted_at = v_ts
    where purchase_id = p_purchase_id and deleted_at is null;
    update public.purchases set deleted_at = v_ts where id = p_purchase_id;
    return;
  end if;

  if v_purchase.payment_status in ('partial', 'credit') then
    raise exception 'Cannot delete purchase with outstanding balance';
  end if;

  select count(*) into v_payment_count
  from public.purchase_payments
  where purchase_id = p_purchase_id and deleted_at is null;

  if v_payment_count > 0 then
    raise exception 'Cannot delete purchase with payment records';
  end if;

  for v_item in
    select
      product_id,
      sum(coalesce(quantity_received, quantity_ordered, quantity)) as qty
    from public.purchase_items
    where purchase_id = p_purchase_id and deleted_at is null
    group by product_id
    order by product_id
  loop
    if v_item.qty > 0 then
      perform public.apply_stock_movement(
        v_purchase.organization_id, v_item.product_id, -v_item.qty, 'purchase_void',
        p_purchase_id, null, false, auth.uid(), false,
        'Insufficient stock to reduce purchase quantity'
      );
    end if;
  end loop;

  update public.purchase_items set deleted_at = v_ts
  where purchase_id = p_purchase_id and deleted_at is null;

  update public.purchases set deleted_at = v_ts where id = p_purchase_id;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.soft_delete_sale(p_sale_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_sale public.sales;
  v_item record;
  v_ts timestamptz := now();
begin
  select * into v_sale from public.sales where id = p_sale_id and deleted_at is null for update;
  if v_sale.id is null then return; end if;
  if v_sale.user_id <> auth.uid() then raise exception 'Forbidden'; end if;
  if v_sale.organization_id is not null and not public.user_has_org_access(v_sale.organization_id) then
    raise exception 'Forbidden';
  end if;

  update public.sale_payments
  set deleted_at = v_ts
  where sale_id = p_sale_id and deleted_at is null;

  for v_item in
    select * from public.sale_items where sale_id = p_sale_id and deleted_at is null
  loop
    perform public.apply_stock_movement(
      v_sale.organization_id, v_item.product_id, v_item.quantity, 'sale_void',
      p_sale_id, null, true, auth.uid(), false, null
    );
    update public.sale_items set deleted_at = v_ts where id = v_item.id;
  end loop;

  update public.sales set deleted_at = v_ts where id = p_sale_id;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.update_account_balance_from_transactions()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
DECLARE
    amount_to_adjust DECIMAL(15, 2);
BEGIN
    -- En caso de DELETE, regresamos el OLD.amount
    -- En caso de INSERT, usamos NEW.amount
    -- En caso de UPDATE, usamos la diferencia entre NEW.amount y OLD.amount
    --
    -- Ambos casos (INSERT y DELETE) se mapean fácilmente con:
    --   amount := NEW.amount (si INSERT) o 0
    --   amount := -OLD.amount (si DELETE) o 0
    --   amount := NEW.amount - OLD.amount (si UPDATE)

    IF TG_OP = 'INSERT' THEN
        amount_to_adjust := NEW.amount;
    ELSIF TG_OP = 'DELETE' THEN
        amount_to_adjust := -OLD.amount;
    ELSIF TG_OP = 'UPDATE' THEN
        amount_to_adjust := NEW.amount - OLD.amount;
    ELSE
        RAISE EXCEPTION 'Operación no soportada: %', TG_OP;
    END IF;

    -- Ajustar cuenta de origen
    IF NEW.type = 'expense' THEN
        -- Destino: nada, solo resta de la cuenta
        UPDATE accounts
        SET balance = balance - amount_to_adjust
        WHERE id = NEW.account_id;
    ELSIF NEW.type = 'income' THEN
        -- Destino: añade a la cuenta
        UPDATE accounts
        SET balance = balance + amount_to_adjust
        WHERE id = NEW.account_id;
    ELSIF NEW.type = 'transfer' THEN
        -- Para transferencias:
        -- - NEW.account_id pierde dinero
        -- - NEW.destination_account_id gana dinero
        UPDATE accounts
        SET balance = balance - amount_to_adjust
        WHERE id = NEW.account_id;

        -- Transferencia: el mismo monto va a la otra cuenta
        IF NEW.destination_account_id IS NOT NULL THEN
            UPDATE accounts
            SET balance = balance + amount_to_adjust
            WHERE id = NEW.destination_account_id;
        END IF;
    END IF;

    RETURN NULL; -- AFTER ROW trigger, no retorna fila
END;
$function$
;

CREATE OR REPLACE FUNCTION public.update_pending_purchase(p_purchase_id uuid, p_supplier_id uuid, p_date timestamp with time zone, p_notes text, p_items jsonb, p_expected_at timestamp with time zone DEFAULT NULL::timestamp with time zone, p_fees_amount numeric DEFAULT 0, p_fees_notes text DEFAULT NULL::text)
 RETURNS purchases
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_purchase public.purchases;
  v_item jsonb;
  v_product_id uuid;
  v_qty_ordered numeric;
  v_unit_cost numeric;
  v_line_total numeric;
  v_subtotal numeric := 0;
  v_fees numeric := 0;
  v_total numeric := 0;
  v_uom public.unit_of_measure;
  v_ts timestamptz := now();
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_purchase from public.purchases
  where id = p_purchase_id and deleted_at is null
  for update;

  if v_purchase.id is null then
    raise exception 'Purchase not found';
  end if;
  if not public.user_has_org_access(v_purchase.organization_id) then
    raise exception 'No access to organization';
  end if;
  if v_purchase.receipt_status <> 'pending' then
    raise exception 'Only pending purchases can be updated this way';
  end if;

  v_fees := coalesce(p_fees_amount, 0);

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty_ordered := coalesce(
      (v_item->>'quantity_ordered')::numeric,
      (v_item->>'quantity')::numeric
    );
    v_unit_cost := (v_item->>'unit_cost')::numeric;
    if v_qty_ordered is null or v_qty_ordered <= 0 then
      raise exception 'Quantity ordered must be positive';
    end if;
    if v_unit_cost is null or v_unit_cost < 0 then
      raise exception 'Unit cost must be non-negative';
    end if;
    v_line_total := trunc(v_qty_ordered * v_unit_cost, 3);
    v_subtotal := v_subtotal + v_line_total;
  end loop;

  v_total := trunc(v_subtotal + v_fees, 3);

  update public.purchase_items set deleted_at = v_ts
  where purchase_id = p_purchase_id and deleted_at is null;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_product_id := (v_item->>'product_id')::uuid;
    v_qty_ordered := coalesce(
      (v_item->>'quantity_ordered')::numeric,
      (v_item->>'quantity')::numeric
    );
    v_unit_cost := (v_item->>'unit_cost')::numeric;
    v_line_total := trunc(v_qty_ordered * v_unit_cost, 3);

    select unit_of_measure into v_uom from public.products
    where id = v_product_id and organization_id = v_purchase.organization_id and deleted_at is null;

    if v_uom is null then
      raise exception 'Product not found';
    end if;

    insert into public.purchase_items (
      purchase_id, product_id, quantity, quantity_ordered, quantity_received,
      unit_cost, line_total, unit_of_measure, deleted_at
    )
    values (
      p_purchase_id, v_product_id, v_qty_ordered, v_qty_ordered, null,
      v_unit_cost, v_line_total, v_uom, null
    );
  end loop;

  update public.purchases
  set
    supplier_id = p_supplier_id,
    date = p_date,
    notes = p_notes,
    expected_at = p_expected_at,
    subtotal = v_subtotal,
    fees_amount = v_fees,
    fees_notes = p_fees_notes,
    total = v_total
  where id = p_purchase_id
  returning * into v_purchase;

  return v_purchase;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.update_received_purchase(p_purchase_id uuid, p_supplier_id uuid, p_date timestamp with time zone, p_notes text, p_items jsonb, p_fees_amount numeric DEFAULT 0, p_fees_notes text DEFAULT NULL::text)
 RETURNS purchases
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_purchase public.purchases;
  v_item jsonb;
  v_product_id uuid;
  v_qty_ordered numeric;
  v_qty_received numeric;
  v_unit_cost numeric;
  v_line_total numeric;
  v_subtotal numeric := 0;
  v_fees numeric := 0;
  v_total numeric := 0;
  v_uom public.unit_of_measure;
  v_ts timestamptz := now();
  v_delta record;
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_purchase from public.purchases
  where id = p_purchase_id and deleted_at is null
  for update;

  if v_purchase.id is null then
    raise exception 'Purchase not found';
  end if;
  if not public.user_has_org_access(v_purchase.organization_id) then
    raise exception 'No access to organization';
  end if;
  if v_purchase.receipt_status <> 'received' then
    raise exception 'Only received purchases can be updated this way';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Add at least one line item';
  end if;

  v_fees := coalesce(p_fees_amount, 0);

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_product_id := (v_item->>'product_id')::uuid;
    if v_product_id is null then
      raise exception 'Product is required';
    end if;

    v_qty_received := coalesce(
      (v_item->>'quantity_received')::numeric,
      (v_item->>'quantity_ordered')::numeric,
      (v_item->>'quantity')::numeric
    );
    v_unit_cost := (v_item->>'unit_cost')::numeric;
    if v_qty_received is null or v_qty_received <= 0 then
      raise exception 'Quantity received must be positive';
    end if;
    if v_unit_cost is null or v_unit_cost < 0 then
      raise exception 'Unit cost must be non-negative';
    end if;
    v_line_total := trunc(v_qty_received * v_unit_cost, 3);
    v_subtotal := v_subtotal + v_line_total;
  end loop;

  v_total := trunc(v_subtotal + v_fees, 3);

  for v_delta in
    with old_qty as (
      select
        product_id,
        sum(coalesce(quantity_received, quantity_ordered, quantity)) as qty
      from public.purchase_items
      where purchase_id = p_purchase_id
        and deleted_at is null
      group by product_id
    ),
    new_qty as (
      select
        (item->>'product_id')::uuid as product_id,
        sum(
          coalesce(
            (item->>'quantity_received')::numeric,
            (item->>'quantity_ordered')::numeric,
            (item->>'quantity')::numeric
          )
        ) as qty
      from jsonb_array_elements(p_items) as item
      group by 1
    )
    select
      coalesce(n.product_id, o.product_id) as product_id,
      coalesce(n.qty, 0) - coalesce(o.qty, 0) as delta
    from old_qty o
    full outer join new_qty n on n.product_id = o.product_id
    where coalesce(n.qty, 0) - coalesce(o.qty, 0) <> 0
    order by 1
  loop
    perform public.apply_stock_movement(
      v_purchase.organization_id, v_delta.product_id, v_delta.delta, 'purchase_edit',
      p_purchase_id, null, false, v_user_id, false,
      'Insufficient stock to reduce purchase quantity'
    );
  end loop;

  update public.purchase_items
  set deleted_at = v_ts
  where purchase_id = p_purchase_id
    and deleted_at is null;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_product_id := (v_item->>'product_id')::uuid;
    v_qty_ordered := coalesce(
      (v_item->>'quantity_ordered')::numeric,
      (v_item->>'quantity_received')::numeric,
      (v_item->>'quantity')::numeric
    );
    v_qty_received := coalesce(
      (v_item->>'quantity_received')::numeric,
      v_qty_ordered
    );
    v_unit_cost := (v_item->>'unit_cost')::numeric;
    v_line_total := trunc(v_qty_received * v_unit_cost, 3);

    select unit_of_measure into v_uom
    from public.products
    where id = v_product_id
      and organization_id = v_purchase.organization_id;

    if v_uom is null then
      raise exception 'Product not found';
    end if;

    insert into public.purchase_items (
      purchase_id, product_id, quantity, quantity_ordered, quantity_received,
      unit_cost, line_total, unit_of_measure, deleted_at
    )
    values (
      p_purchase_id, v_product_id, v_qty_received, v_qty_ordered, v_qty_received,
      v_unit_cost, v_line_total, v_uom, null
    );
  end loop;

  update public.purchases
  set
    supplier_id = p_supplier_id,
    date = p_date,
    notes = p_notes,
    subtotal = v_subtotal,
    fees_amount = v_fees,
    fees_notes = p_fees_notes,
    total = v_total,
    amount_paid = least(amount_paid, v_total),
    payment_status = public.purchase_payment_status_from_amounts(least(amount_paid, v_total), v_total)
  where id = p_purchase_id
  returning * into v_purchase;

  return v_purchase;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.user_has_org_access(org_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (
    select 1 from public.organization_users ou
    where ou.organization_id = org_id and ou.user_id = auth.uid()
  );
$function$
;

CREATE TRIGGER products_guard_stock_update BEFORE UPDATE OF stock ON public.products FOR EACH ROW EXECUTE FUNCTION products_guard_stock_update();

CREATE TRIGGER products_log_initial_stock AFTER INSERT ON public.products FOR EACH ROW EXECUTE FUNCTION products_log_initial_stock();

CREATE TRIGGER sale_items_set_cost BEFORE INSERT ON public.sale_items FOR EACH ROW EXECUTE FUNCTION sale_items_set_cost();

CREATE TRIGGER trigger_update_account_balance AFTER INSERT OR DELETE OR UPDATE ON public.transactions FOR EACH ROW EXECUTE FUNCTION update_account_balance_from_transactions();

alter table public.accounts enable row level security;

alter table public.budgets enable row level security;

alter table public.cash_counts enable row level security;

alter table public.categories enable row level security;

alter table public.contacts enable row level security;

alter table public.expenses enable row level security;

alter table public.loans enable row level security;

alter table public.organization_users enable row level security;

alter table public.organizations enable row level security;

alter table public.products enable row level security;

alter table public.profiles enable row level security;

alter table public.purchase_items enable row level security;

alter table public.purchase_payments enable row level security;

alter table public.purchases enable row level security;

alter table public.recurring_transactions enable row level security;

alter table public.sale_items enable row level security;

alter table public.sale_payments enable row level security;

alter table public.sales enable row level security;

alter table public.stock_movements enable row level security;

alter table public.tags enable row level security;

alter table public.transaction_tags enable row level security;

alter table public.transactions enable row level security;

create policy "Enable insert for users based on user_id" on public.accounts as permissive for insert to public with check ((( SELECT auth.uid() AS uid) = user_id));

create policy "Enable users to view their own data only" on public.accounts as permissive for select to authenticated using ((( SELECT auth.uid() AS uid) = user_id));

create policy "UPDATE their own rows" on public.accounts as permissive for update to authenticated using ((auth.uid() = user_id));

create policy accounts_all_own on public.accounts as permissive for all to public using ((user_id = auth.uid())) with check ((user_id = auth.uid()));

create policy "Enable insert for users based on user_id" on public.budgets as permissive for insert to public with check ((( SELECT auth.uid() AS uid) = user_id));

create policy "Enable users to view their own data only" on public.budgets as permissive for select to authenticated using ((( SELECT auth.uid() AS uid) = user_id));

create policy "UPDATE their OWN rows" on public.budgets as permissive for update to public using ((auth.uid() = user_id));

create policy budgets_all_own on public.budgets as permissive for all to public using ((user_id = auth.uid())) with check ((user_id = auth.uid()));

create policy cash_counts_insert on public.cash_counts as permissive for insert to authenticated with check (((user_id = ( SELECT auth.uid() AS uid)) AND user_has_org_access(organization_id) AND (counted_at <= (now() + '00:05:00'::interval))));

create policy cash_counts_select on public.cash_counts as permissive for select to authenticated using (user_has_org_access(organization_id));

create policy "Enable insert for users based on user_id" on public.categories as permissive for insert to public with check ((( SELECT auth.uid() AS uid) = user_id));

create policy "Enable users to view their own data only" on public.categories as permissive for select to authenticated using ((( SELECT auth.uid() AS uid) = user_id));

create policy categories_all_own on public.categories as permissive for all to public using ((user_id = auth.uid())) with check ((user_id = auth.uid()));

create policy contacts_org on public.contacts as permissive for all to public using (((user_id = auth.uid()) AND ((organization_id IS NULL) OR user_has_org_access(organization_id)))) with check (((user_id = auth.uid()) AND (organization_id IS NOT NULL) AND user_has_org_access(organization_id)));

create policy expenses_org on public.expenses as permissive for all to public using (((user_id = auth.uid()) AND user_has_org_access(organization_id))) with check (((user_id = auth.uid()) AND (organization_id IS NOT NULL) AND user_has_org_access(organization_id)));

create policy "Enable users to view their own data only" on public.organization_users as permissive for select to authenticated using ((( SELECT auth.uid() AS uid) = user_id));

create policy org_users_insert on public.organization_users as permissive for insert to authenticated with check (((user_id = ( SELECT auth.uid() AS uid)) AND (role = 'owner'::text) AND (EXISTS ( SELECT 1
   FROM organizations o
  WHERE ((o.id = organization_users.organization_id) AND (o.owner_user_id = ( SELECT auth.uid() AS uid)))))));

create policy org_users_select on public.organization_users as permissive for select to public using (((user_id = auth.uid()) OR user_has_org_access(organization_id)));

create policy "Enable insert for users based on user_id" on public.organizations as permissive for insert to public with check ((( SELECT auth.uid() AS uid) = owner_user_id));

create policy "Enable users to view their own data only" on public.organizations as permissive for select to authenticated using ((( SELECT auth.uid() AS uid) = owner_user_id));

create policy organizations_insert_own on public.organizations as permissive for insert to public with check ((owner_user_id = auth.uid()));

create policy organizations_select_member on public.organizations as permissive for select to public using ((user_has_org_access(id) OR (owner_user_id = auth.uid())));

create policy organizations_update_owner on public.organizations as permissive for update to public using ((owner_user_id = auth.uid()));

create policy products_org on public.products as permissive for all to public using (((user_id = auth.uid()) AND ((organization_id IS NULL) OR user_has_org_access(organization_id)))) with check (((user_id = auth.uid()) AND (organization_id IS NOT NULL) AND user_has_org_access(organization_id)));

create policy "Enable insert for users based on user_id" on public.profiles as permissive for insert to public with check ((( SELECT auth.uid() AS uid) = id));

create policy "Enable users to view their own data only" on public.profiles as permissive for select to authenticated using ((( SELECT auth.uid() AS uid) = id));

create policy profiles_select_own on public.profiles as permissive for select to public using ((id = auth.uid()));

create policy profiles_update_own on public.profiles as permissive for update to public using ((id = auth.uid()));

create policy purchase_items_org on public.purchase_items as permissive for all to public using ((EXISTS ( SELECT 1
   FROM purchases p
  WHERE ((p.id = purchase_items.purchase_id) AND (p.user_id = auth.uid()) AND ((p.organization_id IS NULL) OR user_has_org_access(p.organization_id))))));

create policy purchase_payments_select on public.purchase_payments as permissive for select to public using (user_has_org_access(organization_id));

create policy purchases_org on public.purchases as permissive for all to public using (((user_id = auth.uid()) AND ((organization_id IS NULL) OR user_has_org_access(organization_id)))) with check (((user_id = auth.uid()) AND (organization_id IS NOT NULL) AND user_has_org_access(organization_id)));

create policy sale_items_org on public.sale_items as permissive for all to public using ((EXISTS ( SELECT 1
   FROM sales s
  WHERE ((s.id = sale_items.sale_id) AND (s.user_id = auth.uid()) AND ((s.organization_id IS NULL) OR user_has_org_access(s.organization_id))))));

create policy sale_payments_select on public.sale_payments as permissive for select to public using (user_has_org_access(organization_id));

create policy sales_org on public.sales as permissive for all to public using (((user_id = auth.uid()) AND ((organization_id IS NULL) OR user_has_org_access(organization_id)))) with check (((user_id = auth.uid()) AND (organization_id IS NOT NULL) AND user_has_org_access(organization_id)));

create policy stock_movements_select on public.stock_movements as permissive for select to public using (user_has_org_access(organization_id));

create policy "Enable delete for users based on user_id" on public.transactions as permissive for delete to public using ((( SELECT auth.uid() AS uid) = user_id));

create policy "Enable insert for users based on user_id" on public.transactions as permissive for insert to public with check ((( SELECT auth.uid() AS uid) = user_id));

create policy "Enable users to view their own data only" on public.transactions as permissive for select to authenticated using ((( SELECT auth.uid() AS uid) = user_id));

create policy transactions_all_own on public.transactions as permissive for all to public using ((user_id = auth.uid())) with check ((user_id = auth.uid()));

create policy "update their own" on public.transactions as permissive for update to public using ((( SELECT auth.uid() AS uid) = user_id));

grant select, insert, update, delete on public.accounts to anon;

grant select, insert, update, delete on public.accounts to authenticated;

grant select, insert, update, delete on public.budgets to anon;

grant select, insert, update, delete on public.budgets to authenticated;

grant select, insert on public.cash_counts to authenticated;

grant select, insert, update, delete on public.categories to anon;

grant select, insert, update, delete on public.categories to authenticated;

grant select, insert, update, delete on public.contacts to anon;

grant select, insert, update, delete on public.contacts to authenticated;

grant select, insert, update, delete on public.expenses to anon;

grant select, insert, update, delete on public.expenses to authenticated;

grant select, insert, update, delete on public.loans to anon;

grant select, insert, update, delete on public.loans to authenticated;

grant select, insert, update, delete on public.organization_users to anon;

grant select, insert, update, delete on public.organization_users to authenticated;

grant select, insert, update, delete on public.organizations to anon;

grant select, insert, update, delete on public.organizations to authenticated;

grant select, insert, update, delete on public.products to anon;

grant select, insert, update, delete on public.products to authenticated;

grant select, insert, update, delete on public.profiles to anon;

grant select, insert, update, delete on public.profiles to authenticated;

grant select, insert, update, delete on public.purchase_items to anon;

grant select, insert, update, delete on public.purchase_items to authenticated;

grant select, insert, update, delete on public.purchase_payments to anon;

grant select, insert, update, delete on public.purchase_payments to authenticated;

grant select, insert, update, delete on public.purchases to anon;

grant select, insert, update, delete on public.purchases to authenticated;

grant select, insert, update, delete on public.recurring_transactions to anon;

grant select, insert, update, delete on public.recurring_transactions to authenticated;

grant select, insert, update, delete on public.sale_items to anon;

grant select, insert, update, delete on public.sale_items to authenticated;

grant select, insert, update, delete on public.sale_payments to anon;

grant select, insert, update, delete on public.sale_payments to authenticated;

grant select, insert, update, delete on public.sales to anon;

grant select, insert, update, delete on public.sales to authenticated;

grant select on public.stock_movements to anon;

grant select on public.stock_movements to authenticated;

grant select, insert, update, delete on public.tags to anon;

grant select, insert, update, delete on public.tags to authenticated;

grant select, insert, update, delete on public.transaction_tags to anon;

grant select, insert, update, delete on public.transaction_tags to authenticated;

grant select, insert, update, delete on public.transactions to anon;

grant select, insert, update, delete on public.transactions to authenticated;

revoke execute on function _business_cash_movements(uuid) from public, anon;

revoke execute on function _business_cash_movements(uuid) from public, authenticated;

revoke execute on function _business_pnl(uuid,timestamp with time zone,timestamp with time zone) from public, anon;

revoke execute on function _business_pnl(uuid,timestamp with time zone,timestamp with time zone) from public, authenticated;

grant execute on function _escape_ilike_pattern(text) to anon;

grant execute on function _escape_ilike_pattern(text) to authenticated;

revoke execute on function _product_cost_at(uuid,timestamp with time zone) from public, anon;

revoke execute on function _product_cost_at(uuid,timestamp with time zone) from public, authenticated;

grant execute on function analytics_period_bounds(text,text) to anon;

grant execute on function analytics_period_bounds(text,text) to authenticated;

revoke execute on function apply_stock_movement(uuid,uuid,numeric,text,uuid,text,boolean,uuid,boolean,text) from public, anon;

revoke execute on function apply_stock_movement(uuid,uuid,numeric,text,uuid,text,boolean,uuid,boolean,text) from public, authenticated;

revoke execute on function cancel_pending_purchase(uuid) from public, anon;

grant execute on function cancel_pending_purchase(uuid) to authenticated;

revoke execute on function create_purchase_with_items(uuid,uuid,timestamp with time zone,text,text,jsonb,timestamp with time zone,text,numeric,numeric,text) from public, anon;

grant execute on function create_purchase_with_items(uuid,uuid,timestamp with time zone,text,text,jsonb,timestamp with time zone,text,numeric,numeric,text) to authenticated;

revoke execute on function create_sale_with_items(uuid,uuid,timestamp with time zone,text,text,boolean,numeric,jsonb) from public, anon;

grant execute on function create_sale_with_items(uuid,uuid,timestamp with time zone,text,text,boolean,numeric,jsonb) to authenticated;

revoke execute on function create_stock_adjustment(uuid,uuid,numeric,text,text) from public, anon;

grant execute on function create_stock_adjustment(uuid,uuid,numeric,text,text) to authenticated;

revoke execute on function get_business_overview(uuid,text,text) from public, anon;

grant execute on function get_business_overview(uuid,text,text) to authenticated;

revoke execute on function get_customer_balances_agg(uuid) from public, anon;

grant execute on function get_customer_balances_agg(uuid) to authenticated;

revoke execute on function get_product_insights(uuid,text,text) from public, anon;

grant execute on function get_product_insights(uuid,text,text) to authenticated;

revoke execute on function get_sale_insights(uuid,text,text,integer,text) from public, anon;

grant execute on function get_sale_insights(uuid,text,text,integer,text) to authenticated;

revoke execute on function get_supplier_balances_agg(uuid) from public, anon;

grant execute on function get_supplier_balances_agg(uuid) to authenticated;

revoke execute on function get_user_month_expense_total(text) from public, anon;

grant execute on function get_user_month_expense_total(text) to authenticated;

grant execute on function handle_new_user() to anon;

grant execute on function handle_new_user() to authenticated;

revoke execute on function list_purchases_paginated(uuid,integer,integer,text,timestamp with time zone,timestamp with time zone,text,text,text) from public, anon;

grant execute on function list_purchases_paginated(uuid,integer,integer,text,timestamp with time zone,timestamp with time zone,text,text,text) to authenticated;

revoke execute on function list_sales_paginated(uuid,integer,integer,text,timestamp with time zone,timestamp with time zone,text,text,uuid) from public, anon;

grant execute on function list_sales_paginated(uuid,integer,integer,text,timestamp with time zone,timestamp with time zone,text,text,uuid) to authenticated;

grant execute on function products_guard_stock_update() to anon;

grant execute on function products_guard_stock_update() to authenticated;

grant execute on function products_log_initial_stock() to anon;

grant execute on function products_log_initial_stock() to authenticated;

grant execute on function purchase_payment_status_from_amounts(numeric,numeric) to anon;

grant execute on function purchase_payment_status_from_amounts(numeric,numeric) to authenticated;

revoke execute on function receive_purchase(uuid,jsonb,timestamp with time zone,text,text,numeric,numeric,text) from public, anon;

grant execute on function receive_purchase(uuid,jsonb,timestamp with time zone,text,text,numeric,numeric,text) to authenticated;

revoke execute on function record_customer_payment(uuid,uuid,numeric,text,timestamp with time zone,text) from public, anon;

grant execute on function record_customer_payment(uuid,uuid,numeric,text,timestamp with time zone,text) to authenticated;

revoke execute on function record_purchase_payment(uuid,numeric,text,timestamp with time zone,text) from public, anon;

grant execute on function record_purchase_payment(uuid,numeric,text,timestamp with time zone,text) to authenticated;

revoke execute on function record_sale_payment(uuid,numeric,text,timestamp with time zone,text) from public, anon;

grant execute on function record_sale_payment(uuid,numeric,text,timestamp with time zone,text) to authenticated;

revoke execute on function record_supplier_payment(uuid,uuid,numeric,text,timestamp with time zone,text,uuid[]) from public, anon;

grant execute on function record_supplier_payment(uuid,uuid,numeric,text,timestamp with time zone,text,uuid[]) to authenticated;

revoke execute on function sale_items_set_cost() from public, anon;

revoke execute on function sale_items_set_cost() from public, authenticated;

revoke execute on function soft_delete_purchase(uuid) from public, anon;

grant execute on function soft_delete_purchase(uuid) to authenticated;

revoke execute on function soft_delete_sale(uuid) from public, anon;

grant execute on function soft_delete_sale(uuid) to authenticated;

grant execute on function update_account_balance_from_transactions() to anon;

grant execute on function update_account_balance_from_transactions() to authenticated;

revoke execute on function update_pending_purchase(uuid,uuid,timestamp with time zone,text,jsonb,timestamp with time zone,numeric,text) from public, anon;

grant execute on function update_pending_purchase(uuid,uuid,timestamp with time zone,text,jsonb,timestamp with time zone,numeric,text) to authenticated;

revoke execute on function update_received_purchase(uuid,uuid,timestamp with time zone,text,jsonb,numeric,text) from public, anon;

grant execute on function update_received_purchase(uuid,uuid,timestamp with time zone,text,jsonb,numeric,text) to authenticated;

grant execute on function user_has_org_access(uuid) to anon;

grant execute on function user_has_org_access(uuid) to authenticated;
