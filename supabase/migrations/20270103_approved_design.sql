-- Run after every earlier file, on new and existing projects. Safe to run more than once.
-- Adds the content behind the approved design: services, testimonials, FAQs, project outcomes,
-- the homepage text setting, and the "service required" field on enquiries.

-- Starting content is added only when a table is first created, so anything you delete later stays deleted.
do $$ begin
  if to_regclass('public.services') is null then
    create table public.services (
      id uuid primary key default gen_random_uuid(),
      title text not null check (char_length(title) between 1 and 160),
      description text,
      icon text not null default 'crosshair' check (icon ~ '^[a-z-]{1,30}$'),
      image_url text,
      is_published boolean not null default false,
      sort_order int not null default 0,
      created_at timestamptz not null default now()
    );
    insert into public.services(title, description, is_published, sort_order) values
      ('Land & Engineering Surveying', 'Boundary, cadastral, topographical and engineering surveys.', true, 0),
      ('Geographic Information Systems', 'GIS mapping, spatial analysis and geospatial data management.', true, 1),
      ('Photogrammetry & Remote Sensing', 'Image-based mapping, drone surveys and terrain modelling.', true, 2),
      ('Hydrographic Surveying', 'Bathymetric surveys and waterbody mapping.', true, 3),
      ('Environmental Design', 'Environmental data, planning support and technical assessment.', true, 4),
      ('Survey Equipment & Support', 'Survey technology, equipment and professional support.', true, 5);
  end if;

  if to_regclass('public.testimonials') is null then
    create table public.testimonials (
      id uuid primary key default gen_random_uuid(),
      name text not null check (char_length(name) between 1 and 120),
      role text,
      quote text not null check (char_length(quote) between 1 and 1500),
      is_published boolean not null default false,
      sort_order int not null default 0,
      created_at timestamptz not null default now()
    );
    -- Sample from the prototype, kept hidden until the owner confirms it is real client feedback.
    insert into public.testimonials(name, role, quote, is_published) values
      ('Project Client', 'Property Developer', 'The team was professional, responsive and delivered clear survey information that helped us move our project forward.', false);
  end if;

  if to_regclass('public.faqs') is null then
    create table public.faqs (
      id uuid primary key default gen_random_uuid(),
      question text not null check (char_length(question) between 1 and 300),
      answer text not null check (char_length(answer) between 1 and 3000),
      is_published boolean not null default false,
      sort_order int not null default 0,
      created_at timestamptz not null default now()
    );
    insert into public.faqs(question, answer, is_published, sort_order) values
      ('What information should I provide to request a survey?', 'Share the project location, purpose of the survey, available land documents and your preferred timeline. Our team can guide you on any additional requirements.', true, 0),
      ('Do you provide services outside your city?', 'Yes. Share your project location and requirements so we can confirm logistics, availability and the best approach.', true, 1),
      ('How can I receive a quotation?', 'Use the contact form or WhatsApp button and include the service you need, project location and any relevant details.', true, 2);
  end if;
end $$;

-- The prototype's four projects are added as hidden drafts, once, when the new project fields are first created.
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'projects' and column_name = 'outcomes') then
    alter table public.projects add column outcomes jsonb not null default '[]'::jsonb;
    alter table public.projects add column if not exists scope text;
    insert into public.projects(title, slug, category, location, project_year, client, summary, outcomes, scope, is_published, sort_order) values
      ('Ajebo Market Topographical Survey', 'ajebo-market-topographical-survey', 'Land & Engineering Surveying', 'Makun Omi, Ogun Waterside LGA, Ogun State', 2026, 'Engineering and Construction Firm',
       'Comprehensive topographical survey of two land parcels covering approximately 13,492 sqm. The project involved control establishment, detailed field survey, and production of high-accuracy terrain data for planning and development.',
       '["Accurate terrain and elevation data","Reliable control establishment","Detailed survey information for planning"]', 'Control establishment, detailed field observations, topographic data processing and preparation of survey deliverables.', false, 0),
      ('Boundary Verification & Beacon Recovery', 'boundary-verification-beacon-recovery', 'Cadastral Survey', 'Port Harcourt, Rivers State', 2025, 'Private Property Developer',
       'Boundary verification and beacon recovery to support property documentation and development planning.',
       '["Verified boundary positions","Recovered and referenced survey beacons","Clear documentation for the client"]', 'Records review, field reconnaissance, boundary measurements and preparation of survey notes.', false, 1),
      ('Construction Setting-Out Survey', 'construction-setting-out-survey', 'Engineering Survey', 'Abuja, FCT', 2025, 'Construction Company',
       'Engineering survey support for construction alignment, positioning and site control.',
       '["Accurate setting-out points","Consistent site control","Construction-ready coordinates"]', 'Site control, alignment setting-out, level transfer and as-built checks.', false, 2),
      ('GIS Mapping & Spatial Data Project', 'gis-mapping-spatial-data-project', 'GIS & Geospatial Mapping', 'Rivers State, Nigeria', 2025, 'Institutional Client',
       'Spatial data capture and GIS mapping to support asset planning, location intelligence and informed decision-making.',
       '["Structured geospatial dataset","Clear thematic map outputs","Improved spatial planning support"]', 'Spatial data collection, data cleaning, GIS analysis and map production.', false, 3)
    on conflict (slug) do nothing;

    -- The prototype's two products replace the untouched placeholder records from the first setup.
    update public.products set name = 'Total Station', slug = 'total-station', short_description = 'Precision electronic surveying instrument.', full_description = null, is_published = true
      where slug = 'sample-total-station' and short_description like 'Sample product%' and not exists (select 1 from public.products where slug = 'total-station');
    update public.products set name = 'GNSS Receiver', slug = 'gnss-receiver', short_description = 'Satellite positioning equipment.', full_description = null, is_published = true
      where slug = 'sample-gnss-receiver' and short_description like 'Sample product%' and not exists (select 1 from public.products where slug = 'gnss-receiver');
  end if;
end $$;
alter table public.projects add column if not exists scope text;
alter table public.projects drop constraint if exists projects_outcomes_check;
alter table public.projects add constraint projects_outcomes_check check (jsonb_typeof(outcomes) = 'array');

-- Visitors read published rows only. Only the owner, signed in with an authenticator code, can change them.
do $$ declare t text; begin
  foreach t in array array['services','testimonials','faqs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_public_read', t);
    execute format('create policy %I on public.%I for select to anon, authenticated using (is_published or public.is_admin())', t || '_public_read', t);
    execute format('drop policy if exists %I on public.%I', t || '_admin_manage', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t || '_admin_manage', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create index if not exists %I on public.%I (is_published, sort_order)', t || '_public_order_idx', t);
    execute format('drop trigger if exists %I on public.%I', 'audit_' || t, t);
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.audit_admin_mutation()', 'audit_' || t, t);
  end loop;
end $$;

-- Enquiries: which service the visitor asked about.
alter table public.messages add column if not exists service text;
drop policy if exists "public submit messages" on public.messages;
drop policy if exists messages_public_insert on public.messages;
create policy messages_public_insert on public.messages for insert to anon, authenticated with check (
  is_read = false and char_length(name) between 2 and 100 and char_length(phone) between 5 and 30
  and (email is null or char_length(email) <= 160) and (service is null or char_length(service) <= 160)
  and char_length(message) between 10 and 3000);
revoke insert on public.messages from anon, authenticated;
grant insert (name, phone, email, service, message) on public.messages to anon, authenticated;

-- A flood of automated messages is refused by the database itself, even if it goes around the website's form.
create or replace function public.limit_message_rate() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if (select count(*) from public.messages where created_at > now() - interval '10 minutes') >= 20 then
    raise exception 'Too many messages. Please try again later.' using errcode = 'PT429';
  end if;
  return new;
end $$;
revoke all on function public.limit_message_rate() from public, anon, authenticated;
drop trigger if exists limit_message_rate on public.messages;
create trigger limit_message_rate before insert on public.messages for each row execute function public.limit_message_rate();

-- The homepage text is public; everything else private stays private.
drop policy if exists "public read settings" on public.settings;
drop policy if exists settings_public_read on public.settings;
create policy settings_public_read on public.settings for select to anon, authenticated
 using (key in ('company_name','whatsapp','phone','email','address','footer_text','primary_color','accent_color','logo_url','social_links','business_hours','project_display_count','currency','currencies','announcement','home'));
