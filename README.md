# Geomatics Corporate Website & Owner CMS

A maintainable Next.js App Router website with Supabase Auth, Postgres, Storage and Row Level Security. The production application is in `src/`; `spck-preview/` is a separate offline visual prototype and is not the production CMS.

## Project structure

```text
src/
  app/                    Next.js routes (one route per page)
    admin/                Owner-only CMS routes (products, projects, pages, settings)
    projects/[slug]/      Published project detail pages
    api/                  Server API endpoints
    contact/              Contact page and form
    products/             Public product catalogue and detail routes
    [slug]/               CMS-driven public pages
  components/             Shared UI and admin components
    admin/                Product, project, page and settings editors
  features/               Reserved for domain-specific logic as the app grows
  lib/                    Supabase clients, authorization and validation
supabase/
  schema.sql              Fresh-install schema
  security-hardening.sql  Security policies and storage setup
  migrations/             Incremental changes for existing deployments
public/                   Static assets, PWA manifest and service worker
docs/                     Operational and deployment notes
spck-preview/             Standalone offline SPCK prototype only
```

CSS is split from markup and maintained in `src/app/globals.css` (global tokens/layout) with component-level styles added as the app grows. Do not place production pages or styles in `spck-preview/index.html`.

## Local development

Requirements: Node.js 20.9+ and npm.

```bash
cp .env.example .env.local
npm install
npm run typecheck
npm run lint
npm run build
npm run dev
```

## Supabase setup

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the SQL editor on a fresh project. For an existing project, run the original schema if not already applied, then `supabase/security-hardening.sql`, then migrations in timestamp order. Do not rerun an incompatible schema blindly on a live database; take a backup first.
3. Create the owner user through Supabase Auth, then insert their UUID into `public.admin_users` using the SQL editor.
4. Keep public sign-ups disabled. Enable TOTP MFA and require AAL2 for admin routes.
5. Set the project URL and anon/publishable key in Vercel environment variables. Never expose a service-role key in a `NEXT_PUBLIC_*` variable.
6. Configure Turnstile site and secret keys for contact form verification.

Required environment variables are listed in `.env.example`.

## CMS capabilities

- Products: create, edit, publish/unpublish, delete, set display order, upload a main image.
- Projects: create, edit, publish/unpublish, delete, upload cover and gallery images.
- Pages: create, edit SEO metadata, publish/unpublish, set navigation order and delete.
- Settings: edit company identity/contact details and upload a logo.
- Messages: view and manage contact submissions (owner-only).

All browser writes use the Supabase anon key and are constrained by RLS. Admin components are not a security boundary; the database policies and server-side `requireAdmin()` check are authoritative. Uploads are restricted to image types and size limits in the UI and Storage bucket policies.

## Deployment checklist

- Configure all environment variables in Vercel Production, Preview and Development as appropriate.
- Apply SQL migrations and verify RLS policies before publishing.
- Add the owner UUID to `admin_users`; test an unauthorised account cannot read drafts or write records.
- Enrol the owner in TOTP MFA and verify admin routes redirect until AAL2.
- Test product/project uploads, public image loading, form submission and admin editing on a real phone.
- Run `npm run typecheck`, `npm run lint`, and `npm run build` in CI. A successful ZIP creation is not proof of a successful production build.
- Configure backups, custom domain, HTTPS, Turnstile and monitoring before launch.

## Important limitations

The standalone SPCK preview is local-only and does not share data with Supabase. The current page editor manages page records and SEO/navigation metadata; rich section/block editing is a separate CMS enhancement. Project/product public presentation components should be wired to the new records as part of the final visual integration before launch. Review the deployed build and test the full owner workflow before announcing the site.


### Enquiry security
Enquiry deletion is handled by server actions, not client-side delete calls. The sole allow-listed owner must pass server-side identity and MFA checks and re-enter the account password; bulk clear additionally requires the exact confirmation phrase. Database RLS is the final access-control layer and database triggers record CMS mutations. The application cannot add or promote admin users: manage the owner allow-list only through the Supabase SQL editor. Public enquiry inserts are restricted to name, phone, email and message columns; the database owns read-state and timestamps. Apply `supabase/security-hardening.sql` and then all timestamped migrations in order.
