-- Run after the original schema and security-hardening migrations.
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
drop policy if exists projects_public_read on public.projects;
drop policy if exists projects_admin_manage on public.projects;
create policy projects_public_read on public.projects for select to anon,authenticated using (is_published or public.is_admin());
create policy projects_admin_manage on public.projects for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Homepage portfolio display count; public value only, editable by admins through settings.
insert into public.settings(key,value) values ('project_display_count','4'::jsonb)
on conflict(key) do nothing;
