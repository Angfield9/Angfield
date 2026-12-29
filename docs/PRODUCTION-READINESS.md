# Production readiness and security release gate

## Current status

The latest verification attempt and exact outcomes are recorded in [`VERIFICATION-RESULTS.md`](./VERIFICATION-RESULTS.md). Static JSON and local-import checks passed; dependency installation timed out, so lint, typecheck, audit, build and live Supabase checks remain outstanding.

This repository is a **deployment candidate, not yet certified production-ready**. The source archive can be reviewed locally, but a successful dependency install, lint, TypeScript check, production build, live Supabase policy test, and deployment smoke test are still required. Do not configure a production domain or accept real customer enquiries until every gate below passes.

## Application security model

- The browser is an untrusted presentation layer. Hiding controls or validating inputs in React is never treated as authorization.
- Server-rendered admin pages and Server Actions call `requireAdmin()`, which revalidates the Supabase user, checks the server-side `admin_users` allow-list, and requires AAL2.
- PostgreSQL RLS independently enforces read/write access. Direct browser requests cannot bypass these policies.
- The owner allow-list is deliberately not editable through the application. Add or remove the single owner UUID only through the Supabase SQL editor after verifying the account identity.
- Enquiry deletion is performed only by server actions. The current AAL2 session, allow-list membership, fresh password verification, and (for bulk clear) exact confirmation phrase are all required.
- Public enquiry inserts are limited to the four customer fields. The database supplies the UUID, read state and timestamp.
- The public contact endpoint requires a valid Cloudflare Turnstile token and exact hostname match. Configure rate limiting at the edge/WAF as a separate launch requirement.
- Storage writes require AAL2 admin authorization and a first-level folder matching the authenticated user's UUID. Public reads are limited to the public media bucket.
- Audit triggers record inserts, updates and deletes for CMS-managed tables. Application roles receive read-only access to the audit log.
- Never place a Supabase service-role key, SMTP password, Turnstile secret, or other secret in a `NEXT_PUBLIC_*` variable or in the public `settings` table.

## Required environment variables

Set in Vercel for the correct environments:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or the compatible Supabase publishable key)
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
- `TURNSTILE_SECRET_KEY` (server-only)

Use the same Turnstile hostname allow-list as the deployed site. Never use placeholder values in Production.

## Database setup order

For a brand-new Supabase project:

1. Create the project and configure Auth email/password sign-in, email confirmation, strong password policy, and TOTP MFA.
2. Run `supabase/schema.sql`.
3. Immediately run `supabase/security-hardening.sql`. **Do not expose the project between these steps.**
4. Run every file in `supabase/migrations/` in timestamp order.
5. Create the owner in Supabase Auth, verify the email, then add only that verified user's UUID to `public.admin_users` using the SQL editor.
6. Confirm the allow-list has exactly the intended owner account. Do not grant admin to a test account.
7. Confirm the `site-media` bucket and policies, and test uploads from the admin UI.

For an existing database, take a backup first, compare the current schema, then apply the hardening SQL and migrations in order. Do not blindly replay the fresh-install schema on a database with existing content.

## Mandatory test matrix before launch

### Build and dependency checks

- `npm install`
- `npm audit --omit=dev`
- `npm run lint`
- `npm run typecheck`
- `npm run build`

Use Node 20 or later. The project pins Next.js to the patched 15.5.31 line; keep `next` and `eslint-config-next` on the same patched release. Review advisories before every release.

### Authentication and authorization

- Unauthenticated visitor cannot open any `/admin/*` page or call admin Server Actions.
- Authenticated but non-allow-listed user is denied.
- Allow-listed owner without verified TOTP/AAL2 is redirected to MFA setup and cannot read/write CMS data.
- Owner with AAL2 can perform intended CMS operations.
- The application cannot insert, update or delete `admin_users` through PostgREST.
- Replaying a forged/expired cookie does not grant access; server-side user validation and RLS still deny access.

### Enquiry safety

- Anonymous public insert succeeds only with valid Turnstile and only with name, phone, email and message.
- Anonymous insert with `is_read`, `created_at` or a custom `id` is rejected by column privileges.
- Missing, invalid, expired or wrong-host Turnstile token is rejected.
- Non-admin cannot select, update or delete enquiries.
- Owner cannot delete an enquiry with a wrong password.
- Bulk clear fails unless password and exact phrase both pass.
- Failed deletion leaves all enquiry rows unchanged.
- Successful delete is recorded in `admin_audit_log`.
- Confirm audit log cannot be inserted, updated or deleted by `anon` or `authenticated` roles.

### Storage and content

- Anonymous visitor can read public media but cannot upload, overwrite or delete.
- Admin upload outside their own UUID folder is rejected.
- Admin upload inside their own UUID folder succeeds for JPG/PNG/WebP within configured size limit.
- Non-admin cannot edit pages, sections, items, categories, products, projects or settings.
- Public visitors see published/visible content only.

### Operational controls

- Enable Supabase SSL enforcement and network restrictions where compatible with the deployment.
- Enable automated database backups and test a restore procedure.
- Configure edge/WAF rate limiting for `/api/contact`, `/admin/login`, and `/admin/*`.
- Configure custom domain, HTTPS, email delivery/SMTP, Turnstile allowed hostnames, monitoring and error alerts.
- Test mobile layouts, contact form, email/phone/WhatsApp links, all nav links, project/product detail pages, and image loading.
- Keep a rollback deployment and database backup before every schema-changing release.

## Known deployment blockers

- This environment could not complete `npm install` because registry access timed out. Consequently no lockfile was generated and lint/typecheck/build have not been verified here.
- The app has not yet been connected to the real Supabase project, so RLS, MFA, Turnstile and deletion tests remain outstanding.
- Edge/WAF rate limiting and backup/restore are infrastructure configuration tasks, not guaranteed by the source code.
- Before a real launch, create and commit a package lockfile from a network-enabled trusted environment, run the full checks, and review `npm audit` output.
