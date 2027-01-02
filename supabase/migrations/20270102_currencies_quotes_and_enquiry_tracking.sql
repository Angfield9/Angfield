-- Run after every earlier file, on new and existing projects. Safe to run more than once.
-- Adds: display currencies, sale prices, price units, enquiry tracking, quotations, bulk price changes.

-- Products: the price can be typed in any supported currency and is converted for display.
alter table public.products add column if not exists price_currency text not null default 'NGN';
alter table public.products add column if not exists price_unit text;
alter table public.products add column if not exists price_from boolean not null default false;
alter table public.products add column if not exists sale_price numeric(14,2);
alter table public.products add column if not exists sale_ends date;
alter table public.products drop constraint if exists products_price_currency_check;
alter table public.products add constraint products_price_currency_check check (price_currency ~ '^[A-Z]{3}$');
alter table public.products drop constraint if exists products_sale_price_check;
alter table public.products add constraint products_sale_price_check check (sale_price is null or sale_price >= 0);

-- Enquiries: follow-up stage and private notes. Visitors still cannot set either (column-limited insert grant).
alter table public.messages add column if not exists status text not null default 'New';
alter table public.messages add column if not exists owner_notes text;
alter table public.messages drop constraint if exists messages_status_check;
alter table public.messages add constraint messages_status_check check (status in ('New','Contacted','Quoted','Won','Lost'));
revoke insert on public.messages from anon, authenticated;
grant insert (name, phone, email, message) on public.messages to anon, authenticated;

-- Quotations are private to the owner.
create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity unique,
  status text not null default 'Draft' check (status in ('Draft','Sent','Accepted','Declined')),
  customer_name text not null,
  customer_phone text,
  customer_email text,
  customer_address text,
  title text,
  currency text not null default 'NGN' check (currency ~ '^[A-Z]{3}$'),
  lines jsonb not null default '[]'::jsonb,
  discount_percent numeric(5,2) not null default 0 check (discount_percent between 0 and 100),
  vat_percent numeric(5,2) not null default 0 check (vat_percent between 0 and 100),
  issue_date date not null default current_date,
  valid_until date,
  notes text,
  message_id uuid references public.messages(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists quotes_created_idx on public.quotes(created_at desc);
alter table public.quotes enable row level security;
drop policy if exists quotes_admin_manage on public.quotes;
create policy quotes_admin_manage on public.quotes for all to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.quotes from public, anon, authenticated;
grant select, insert, update, delete on public.quotes to authenticated;
drop trigger if exists audit_quotes on public.quotes;
create trigger audit_quotes after insert or update or delete on public.quotes
for each row execute function public.audit_admin_mutation();

-- Changes many prices in one step, so a dropped connection cannot leave half of them changed.
create or replace function public.adjust_prices(p_percent numeric, p_currency text, p_round numeric default 1, p_category uuid default null)
returns integer language plpgsql security invoker set search_path = public, pg_temp as $$
declare changed integer; factor numeric;
begin
  if not public.is_admin() then raise exception 'Not authorised'; end if;
  if p_percent is null or p_percent < -90 or p_percent > 500 or p_round is null or p_round <= 0 then
    raise exception 'Enter a percentage between -90 and 500';
  end if;
  factor := 1 + p_percent / 100;
  -- Rounding never turns a small price into zero.
  update public.products set
    price = coalesce(nullif(round(price * factor / p_round) * p_round, 0), round(price * factor, 2)),
    sale_price = coalesce(nullif(round(sale_price * factor / p_round) * p_round, 0), round(sale_price * factor, 2)),
    updated_at = now()
  where price is not null and price_currency = p_currency and (p_category is null or category_id = p_category);
  get diagnostics changed = row_count;
  return changed;
end $$;
revoke all on function public.adjust_prices(numeric, text, numeric, uuid) from public, anon;
grant execute on function public.adjust_prices(numeric, text, numeric, uuid) to authenticated;

-- Visitors may read the currency list and the announcement. The quotation defaults stay private.
drop policy if exists "public read settings" on public.settings;
drop policy if exists settings_public_read on public.settings;
create policy settings_public_read on public.settings for select to anon, authenticated
 using (key in ('company_name','whatsapp','phone','email','address','footer_text','primary_color','accent_color','logo_url','social_links','business_hours','project_display_count','currency','currencies','announcement'));

-- Rates are naira for one unit of each currency, as of 1 January 2027. The website refreshes them daily while "auto" is on.
insert into public.settings(key,value) values ('currencies',
 '{"auto":true,"round":100,"updated":"2027-01-01","list":[{"code":"USD","rate":1388.62,"visible":true},{"code":"GBP","rate":1758.9,"visible":true},{"code":"EUR","rate":1463.8,"visible":true}]}'::jsonb)
on conflict(key) do nothing;
