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
npm ci
npm run typecheck
npm run lint
npm run build
npm run dev
```

## Supabase setup

1. Create a Supabase project.
2. In the SQL editor, run these files in this order:
   1. `supabase/schema.sql` (fresh projects only; it cannot be run twice)
   2. `supabase/security-hardening.sql`
   3. every file in `supabase/migrations/`, in date order

   All of them are needed on a fresh project too. `schema.sql` on its own does not enforce MFA in the database, and without the last migration Supabase refuses visitors access to the tables. For an existing project, take a backup first and skip `schema.sql`. If you re-run `security-hardening.sql` later, run the migrations again after it.
3. Create the owner user through Supabase Auth, then insert their UUID into `public.admin_users` using the SQL editor.
4. Keep public sign-ups disabled. Enable TOTP MFA and require AAL2 for admin routes.
5. Set the project URL and anon/publishable key in Vercel environment variables. Never expose a service-role key in a `NEXT_PUBLIC_*` variable.
6. Configure Turnstile site and secret keys for contact form verification.

Required environment variables are listed in `.env.example`.

## CMS capabilities

- Products: create, edit, publish/unpublish, delete, set category, brand, price and specifications, set display order, upload a main image and gallery. Prices can be typed in any listed currency, with a unit, a sale price and end date, and a features list. Change many prices at once, copy, search and filter.
- Currencies: naira is always the default. Choose which others visitors can switch to. Rates refresh daily from the free `currency-api` feed, or can be typed in. If the feed is unavailable, the last saved rates are used.
- Quotations: priced in any listed currency, with discount and VAT, a printable sheet and a WhatsApp summary.
- Projects: create, edit, publish/unpublish, delete, upload cover and gallery images.
- Pages: create, edit SEO metadata, publish/unpublish, set navigation order and delete. Each page has sections, and each section has items with an image, text and optional link.
- Settings: company identity, contact details, opening hours, social links, announcement bar, quotation defaults and logo.
- Messages: view contact submissions, mark them read or unread, track their stage, keep private notes, download them for Excel, and delete them after re-entering the owner password.
- Audit log: the latest 200 recorded content and enquiry changes (read-only).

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

The standalone SPCK preview is local-only and does not share data with Supabase. The built-in homepage banner text is set in `src/app/page.tsx` unless the Home page has a visible "hero" section, which replaces it. Review the deployed build and test the full owner workflow before announcing the site.
