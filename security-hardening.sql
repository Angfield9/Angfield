-- Apply after schema.sql. Re-runnable hardening migration.
-- Keep admin_users as a private allow-list; each user can read only their own row.
create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public, pg_temp
set row_security = off
as $$ select (auth.jwt()->>'aal' = 'aal2') and exists (select 1 from public.admin_users where user_id = auth.uid()); $$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

alter table public.admin_users enable row level security;
alter table public.settings enable row level security;
alter table public.pages enable row level security;
alter table public.sections enable row level security;
alter table public.items enable row level security;
alter table public.product_categories enable row level security;
alter table public.products enable row level security;
alter table public.messages enable row level security;

-- Remove older permissive policies before recreating the intended set.
do $$ declare p record; begin
 for p in select schemaname, tablename, policyname from pg_policies where schemaname='public' and tablename in ('admin_users','settings','pages','sections','items','product_categories','products','messages','projects') loop
  execute format('drop policy if exists %I on %I.%I',p.policyname,p.schemaname,p.tablename);
 end loop;
end $$;

create policy admin_users_read_own on public.admin_users for select to authenticated using (user_id = auth.uid());
-- Admin allow-list changes are owner/operator-only database tasks. Never expose self-service grants.
drop policy if exists admin_users_admin_manage on public.admin_users;
drop policy if exists "admins manage admin allowlist" on public.admin_users;

-- Public settings are restricted to explicitly public keys. Never store secrets here.
create policy settings_public_read on public.settings for select to anon, authenticated
 using (key in ('company_name','whatsapp','phone','email','address','footer_text','primary_color','accent_color','logo_url','social_links','business_hours','project_display_count','currency'));
create policy settings_admin_manage on public.settings for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy pages_public_read on public.pages for select to anon, authenticated using (is_published or public.is_admin());
create policy pages_admin_manage on public.pages for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy sections_public_read on public.sections for select to anon, authenticated using ((is_visible and exists(select 1 from public.pages p where p.id=page_id and p.is_published)) or public.is_admin());
create policy sections_admin_manage on public.sections for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy items_public_read on public.items for select to anon, authenticated using ((is_visible and exists(select 1 from public.sections s join public.pages p on p.id=s.page_id where s.id=section_id and s.is_visible and p.is_published)) or public.is_admin());
create policy items_admin_manage on public.items for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy categories_public_read on public.product_categories for select to anon, authenticated using (true);
create policy categories_admin_manage on public.product_categories for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy products_public_read on public.products for select to anon, authenticated using (is_published or public.is_admin());
create policy products_admin_manage on public.products for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy messages_public_insert on public.messages for insert to anon, authenticated with check (is_read = false and char_length(name) between 2 and 100 and char_length(phone) between 5 and 30 and (email is null or char_length(email) <= 160) and char_length(message) between 10 and 3000);
-- Public callers may insert only customer-supplied fields; database defaults own id/read-state/timestamp.
revoke insert on public.messages from anon, authenticated;
grant insert (name, phone, email, message) on public.messages to anon, authenticated;
create policy messages_admin_read on public.messages for select to authenticated using (public.is_admin());
create policy messages_admin_update on public.messages for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy messages_admin_delete on public.messages for delete to authenticated using (public.is_admin());

-- Public read, admin-only writes, and strict bucket limits.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('site-media','site-media',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=true,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
drop policy if exists "public read site media" on storage.objects;
drop policy if exists "admin upload site media" on storage.objects;
drop policy if exists "admin update site media" on storage.objects;
drop policy if exists "admin delete site media" on storage.objects;
drop policy if exists site_media_public_read on storage.objects;
drop policy if exists site_media_admin_insert on storage.objects;
drop policy if exists site_media_admin_update on storage.objects;
drop policy if exists site_media_admin_delete on storage.objects;
create policy site_media_public_read on storage.objects for select to anon, authenticated using (bucket_id='site-media');
create policy site_media_admin_insert on storage.objects for insert to authenticated with check (bucket_id='site-media' and public.is_admin() and (storage.foldername(name))[1] = auth.uid()::text);
create policy site_media_admin_update on storage.objects for update to authenticated using (bucket_id='site-media' and public.is_admin() and (storage.foldername(name))[1] = auth.uid()::text) with check (bucket_id='site-media' and public.is_admin() and (storage.foldername(name))[1] = auth.uid()::text);
create policy site_media_admin_delete on storage.objects for delete to authenticated using (bucket_id='site-media' and public.is_admin() and (storage.foldername(name))[1] = auth.uid()::text);

-- Audit trail: records security-sensitive content mutations without storing secrets.
create table if not exists public.admin_audit_log (id bigint generated always as identity primary key, actor uuid, table_name text not null, operation text not null, row_id text, occurred_at timestamptz not null default now());
alter table public.admin_audit_log enable row level security;
drop policy if exists admin_audit_read on public.admin_audit_log;
create policy admin_audit_read on public.admin_audit_log for select to authenticated using (public.is_admin());
revoke all on public.admin_audit_log from public, anon, authenticated;
grant select on public.admin_audit_log to authenticated;
create or replace function public.audit_admin_mutation() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare rid text; begin
 if tg_op='DELETE' then rid=coalesce(to_jsonb(old)->>'id',to_jsonb(old)->>'key',to_jsonb(old)->>'slug'); else rid=coalesce(to_jsonb(new)->>'id',to_jsonb(new)->>'key',to_jsonb(new)->>'slug'); end if;
 insert into public.admin_audit_log(actor,table_name,operation,row_id) values(auth.uid(),tg_table_name,tg_op,rid);
 if tg_op='DELETE' then return old; else return new; end if;
end $$;
drop trigger if exists audit_pages on public.pages; create trigger audit_pages after insert or update or delete on public.pages for each row execute function public.audit_admin_mutation();
drop trigger if exists audit_products on public.products; create trigger audit_products after insert or update or delete on public.products for each row execute function public.audit_admin_mutation();
drop trigger if exists audit_settings on public.settings; create trigger audit_settings after insert or update or delete on public.settings for each row execute function public.audit_admin_mutation();

-- Enquiry mutations are included in the immutable audit trail as well.
drop trigger if exists audit_messages on public.messages;
create trigger audit_messages after insert or update or delete on public.messages
for each row execute function public.audit_admin_mutation();

-- Projects may be introduced by the projects migration on an existing installation.
do $$ begin
 if to_regclass('public.projects') is not null then
  execute 'alter table public.projects enable row level security';
  execute 'drop policy if exists projects_public_read on public.projects';
  execute 'drop policy if exists projects_admin_manage on public.projects';
  execute 'create policy projects_public_read on public.projects for select to anon, authenticated using (is_published or public.is_admin())';
  execute 'create policy projects_admin_manage on public.projects for all to authenticated using (public.is_admin()) with check (public.is_admin())';
 end if;
end $$;

-- Prevent application users from changing the allow-list through PostgREST.
revoke insert, update, delete, truncate, references, trigger on public.admin_users from anon, authenticated;
grant select on public.admin_users to authenticated;

-- Audit remaining CMS content tables.
drop trigger if exists audit_sections on public.sections;
create trigger audit_sections after insert or update or delete on public.sections for each row execute function public.audit_admin_mutation();
drop trigger if exists audit_items on public.items;
create trigger audit_items after insert or update or delete on public.items for each row execute function public.audit_admin_mutation();
drop trigger if exists audit_categories on public.product_categories;
create trigger audit_categories after insert or update or delete on public.product_categories for each row execute function public.audit_admin_mutation();
do $$ begin if to_regclass('public.projects') is not null then
 execute 'drop trigger if exists audit_projects on public.projects';
 execute 'create trigger audit_projects after insert or update or delete on public.projects for each row execute function public.audit_admin_mutation()';
end if; end $$;
