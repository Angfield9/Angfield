create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create table if not exists public.pages (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  menu_order int not null default 0,
  is_published boolean not null default false,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now()
);
create table if not exists public.sections (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  type text not null check (type in ('hero','about','services_grid','featured_products','projects_grid','stats','team','testimonials','gallery','faq','cta','contact')),
  title text,
  subtitle text,
  content text,
  image_url text,
  sort_order int not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.sections(id) on delete cascade,
  title text not null,
  description text,
  image_url text,
  link text,
  sort_order int not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.product_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  category_id uuid references public.product_categories(id) on delete set null,
  brand text,
  short_description text,
  full_description text,
  price numeric(14,2),
  show_price boolean not null default false,
  stock_status text not null default 'On Request' check(stock_status in ('In Stock','Out of Stock','On Request')),
  main_image text,
  gallery_images jsonb not null default '[]'::jsonb,
  specifications jsonb not null default '{}'::jsonb,
  features jsonb not null default '[]'::jsonb,
  is_featured boolean not null default false,
  is_published boolean not null default false,
  sort_order int not null default 0,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  email text,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists sections_page_order_idx on public.sections(page_id,sort_order);
create index if not exists items_section_order_idx on public.items(section_id,sort_order);
create index if not exists products_category_idx on public.products(category_id);
create index if not exists products_public_featured_idx on public.products(is_published,is_featured,sort_order);
create index if not exists messages_created_idx on public.messages(created_at desc);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path=public,pg_temp set row_security=off
as $$ select (auth.jwt()->>'aal' = 'aal2') and exists(select 1 from public.admin_users where user_id=auth.uid()); $$;

alter table public.admin_users enable row level security;
alter table public.settings enable row level security;
alter table public.pages enable row level security;
alter table public.sections enable row level security;
alter table public.items enable row level security;
alter table public.product_categories enable row level security;
alter table public.products enable row level security;
alter table public.messages enable row level security;

create policy "admin read own allowlist row" on public.admin_users for select to authenticated using (user_id = auth.uid());
revoke insert, update, delete, truncate, references, trigger on public.admin_users from anon, authenticated;
grant select on public.admin_users to authenticated;
create policy "public read settings" on public.settings for select to anon,authenticated using (key in ('company_name','whatsapp','phone','email','address','footer_text','primary_color','accent_color','logo_url','social_links','business_hours','project_display_count','currency'));
create policy "admins manage settings" on public.settings for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "public read published pages" on public.pages for select to anon,authenticated using (is_published or public.is_admin());
create policy "admins manage pages" on public.pages for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "public read visible sections" on public.sections for select to anon,authenticated using ((is_visible and exists(select 1 from public.pages p where p.id=page_id and p.is_published)) or public.is_admin());
create policy "admins manage sections" on public.sections for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "public read visible items" on public.items for select to anon,authenticated using ((is_visible and exists(select 1 from public.sections s join public.pages p on p.id=s.page_id where s.id=section_id and s.is_visible and p.is_published)) or public.is_admin());
create policy "admins manage items" on public.items for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "public read categories" on public.product_categories for select to anon,authenticated using (true);
create policy "admins manage categories" on public.product_categories for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "public read published products" on public.products for select to anon,authenticated using (is_published or public.is_admin());
create policy "admins manage products" on public.products for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "public submit messages" on public.messages for insert to anon,authenticated with check (is_read=false and char_length(name) between 2 and 100 and char_length(phone) between 5 and 30 and (email is null or char_length(email)<=160) and char_length(message) between 10 and 3000);
revoke insert on public.messages from anon,authenticated;
grant insert (name,phone,email,message) on public.messages to anon,authenticated;
create policy "admins read messages" on public.messages for select to authenticated using (public.is_admin());
create policy "admins update messages" on public.messages for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins delete messages" on public.messages for delete to authenticated using (public.is_admin());

-- Storage bucket: public image reads; allow-listed admins only can write.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('site-media','site-media',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=true,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
create policy "public read site media" on storage.objects for select to anon,authenticated using (bucket_id='site-media');
create policy "admin upload site media" on storage.objects for insert to authenticated with check (bucket_id='site-media' and public.is_admin() and (storage.foldername(name))[1]=auth.uid()::text);
create policy "admin update site media" on storage.objects for update to authenticated using (bucket_id='site-media' and public.is_admin() and (storage.foldername(name))[1]=auth.uid()::text) with check (bucket_id='site-media' and public.is_admin() and (storage.foldername(name))[1]=auth.uid()::text);
create policy "admin delete site media" on storage.objects for delete to authenticated using (bucket_id='site-media' and public.is_admin() and (storage.foldername(name))[1]=auth.uid()::text);

-- Initial empty pages; replace titles/content from the CMS after first admin login.
insert into public.pages(title,slug,menu_order,is_published) values
('Home','',0,true),('About','about',1,true),('Services','services',2,true),
('Projects','projects',3,true),('Contact','contact',5,true)
on conflict(slug) do nothing;

insert into public.product_categories(name,slug,sort_order) values
('Total Stations','total-stations',0),('GNSS Receivers','gnss-receivers',1),
('Levels','levels',2),('Drones','drones',3),('Accessories','accessories',4)
on conflict(slug) do nothing;

insert into public.settings(key,value) values
('company_name','"Company Name"'::jsonb),('whatsapp','""'::jsonb),('phone','""'::jsonb),
('email','""'::jsonb),('address','""'::jsonb),('footer_text','""'::jsonb),
('primary_color','"#10243a"'::jsonb),('accent_color','"#f2b705"'::jsonb)
on conflict(key) do nothing;

-- Seed service content under Services page.
insert into public.sections(page_id,type,title,subtitle,content,sort_order,is_visible)
select id,'services_grid','Our Services','Surveying and geospatial capabilities','Service information is editable from the CMS.',0,true
from public.pages where slug='services'
and not exists(select 1 from public.sections s where s.page_id=public.pages.id);

insert into public.items(section_id,title,description,sort_order,is_visible)
select s.id,v.title,v.description,v.ord,true
from public.sections s
cross join (values
 ('Land Surveying','Boundary, topographic and cadastral survey services.',0),
 ('Engineering Survey','Setting out, construction control and as-built surveys.',1),
 ('Hydrography','Bathymetric and waterbody mapping services.',2),
 ('Photogrammetry','Image-based mapping and 3D reconstruction.',3),
 ('Remote Sensing','Earth observation and geospatial imagery analysis.',4),
 ('Geospatial Analysis','Spatial data processing, modelling and decision support.',5)
) as v(title,description,ord)
join public.pages p on p.id=s.page_id and p.slug='services'
where s.type='services_grid'
and not exists(select 1 from public.items i where i.section_id=s.id);

-- Sample catalogue records are unpublished until an admin reviews details and adds real imagery.
insert into public.products(name,slug,short_description,full_description,stock_status,is_published,sort_order)
values
('Survey Total Station','sample-total-station','Sample product — replace with actual model details.','Add verified product specifications, warranty and usage information before publishing.','On Request',false,0),
('GNSS Receiver','sample-gnss-receiver','Sample product — replace with actual model details.','Add verified product specifications, warranty and usage information before publishing.','On Request',false,1),
('Automatic Level','sample-automatic-level','Sample product — replace with actual model details.','Add verified product specifications, warranty and usage information before publishing.','On Request',false,2),
('Mapping Drone','sample-mapping-drone','Sample product — replace with actual model details.','Add verified product specifications, warranty and usage information before publishing.','On Request',false,3)
on conflict(slug) do nothing;

-- Dedicated portfolio records: project data and gallery media are independent of page layout.
create table if not exists public.projects (
 id uuid primary key default gen_random_uuid(), title text not null, slug text not null unique,
 category text, location text, client text, project_year int, summary text, overview text,
 cover_image text, gallery_images jsonb not null default '[]'::jsonb,
 is_published boolean not null default false, sort_order int not null default 0,
 seo_title text, seo_description text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists projects_public_order_idx on public.projects(is_published,sort_order);
alter table public.projects enable row level security;
drop policy if exists "public read published projects" on public.projects;
drop policy if exists "admins manage projects" on public.projects;
create policy "public read published projects" on public.projects for select to anon,authenticated using (is_published or public.is_admin());
create policy "admins manage projects" on public.projects for all to authenticated using (public.is_admin()) with check (public.is_admin());
