-- Apply after security-hardening.sql. Re-runnable.
-- Every enquiry insert/update/delete is recorded by the existing SECURITY DEFINER audit trigger.
create table if not exists public.admin_audit_log (
  id bigint generated always as identity primary key,
  actor uuid,
  table_name text not null,
  operation text not null,
  row_id text,
  occurred_at timestamptz not null default now()
);
alter table public.admin_audit_log enable row level security;
revoke all on public.admin_audit_log from public, anon, authenticated;
grant select on public.admin_audit_log to authenticated;
drop policy if exists admin_audit_read on public.admin_audit_log;
create policy admin_audit_read on public.admin_audit_log for select to authenticated using (public.is_admin());

create or replace function public.audit_admin_mutation()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare rid text;
begin
  if tg_op='DELETE' then
    rid=coalesce(to_jsonb(old)->>'id',to_jsonb(old)->>'key',to_jsonb(old)->>'slug');
    insert into public.admin_audit_log(actor,table_name,operation,row_id) values(auth.uid(),tg_table_name,tg_op,rid);
    return old;
  else
    rid=coalesce(to_jsonb(new)->>'id',to_jsonb(new)->>'key',to_jsonb(new)->>'slug');
    insert into public.admin_audit_log(actor,table_name,operation,row_id) values(auth.uid(),tg_table_name,tg_op,rid);
    return new;
  end if;
end $$;
revoke all on function public.audit_admin_mutation() from public;

-- The allow-list is deliberately not mutable through the application, even by an existing admin.
drop policy if exists admin_users_admin_manage on public.admin_users;

-- Audit all CMS-managed records, including page-builder content and portfolio records.
drop trigger if exists audit_messages on public.messages;
create trigger audit_messages after insert or update or delete on public.messages
for each row execute function public.audit_admin_mutation();
drop trigger if exists audit_pages on public.pages;
create trigger audit_pages after insert or update or delete on public.pages
for each row execute function public.audit_admin_mutation();
drop trigger if exists audit_sections on public.sections;
create trigger audit_sections after insert or update or delete on public.sections
for each row execute function public.audit_admin_mutation();
drop trigger if exists audit_items on public.items;
create trigger audit_items after insert or update or delete on public.items
for each row execute function public.audit_admin_mutation();
drop trigger if exists audit_products on public.products;
create trigger audit_products after insert or update or delete on public.products
for each row execute function public.audit_admin_mutation();
drop trigger if exists audit_categories on public.product_categories;
create trigger audit_categories after insert or update or delete on public.product_categories
for each row execute function public.audit_admin_mutation();
drop trigger if exists audit_projects on public.projects;
create trigger audit_projects after insert or update or delete on public.projects
for each row execute function public.audit_admin_mutation();
drop trigger if exists audit_settings on public.settings;
create trigger audit_settings after insert or update or delete on public.settings
for each row execute function public.audit_admin_mutation();
