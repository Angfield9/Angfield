-- Run last, on new and existing projects. Safe to run more than once.

-- Supabase projects no longer expose new tables to the website automatically, so grant access
-- explicitly. Row Level Security policies still decide which rows each visitor or owner can use.
grant usage on schema public to anon, authenticated;
grant select on public.settings, public.pages, public.sections, public.items,
  public.product_categories, public.products, public.projects to anon, authenticated;
grant insert, update, delete on public.settings, public.pages, public.sections, public.items,
  public.product_categories, public.products, public.projects to authenticated;
-- Visitors may fill in only these four fields; the database sets the rest.
revoke insert on public.messages from anon, authenticated;
grant insert (name, phone, email, message) on public.messages to anon, authenticated;
grant select, update, delete on public.messages to authenticated;
-- The owner list can be read but never changed from the website.
revoke insert, update, delete, truncate, references, trigger on public.admin_users from anon, authenticated;
grant select on public.admin_users to authenticated;

-- The homepage reads project_display_count, so visitors must be allowed to read that key.
drop policy if exists "public read settings" on public.settings;
drop policy if exists settings_public_read on public.settings;
create policy settings_public_read on public.settings for select to anon, authenticated
 using (key in ('company_name','whatsapp','phone','email','address','footer_text','primary_color','accent_color','logo_url','social_links','business_hours','project_display_count','currency'));
insert into public.settings(key,value) values ('project_display_count','4'::jsonb) on conflict(key) do nothing;
