# Maintenance guide

- Keep route components under `src/app/<route>/page.tsx`; avoid large single-file pages.
- Put reusable UI in `src/components/` and domain-specific components under `src/features/<domain>/`.
- Keep server-only authorization and privileged operations in `src/lib/`; never import server-only modules into client components.
- Keep global CSS in `src/app/globals.css`; move large feature styles into CSS modules beside their components when needed.
- Add database changes as timestamped SQL migrations. Update `schema.sql` for fresh installs as well.
- Do not commit `.env.local`, access tokens, service-role keys, or customer data.
- Before each deployment: run typecheck, lint, build, apply migrations, then smoke-test mobile and admin flows.

## CMS content workflow (phase update)
- Pages: create/edit/publish pages, set navigation order and SEO metadata.
- Sections: select a page and add, edit, hide, reorder or delete section records; section images upload to the `site-media` bucket.
- Products: upload a main image and multiple gallery images, then publish or feature the product.
- Categories: create, rename, reorder and delete catalogue categories.
- Projects: maintain the project portfolio and galleries from the Projects admin area.
- Homepage project count: set `project_display_count` in Settings (1–24; default 4).

The section editor manages section-level content and media. Individual `items` within sections are rendered on public pages, but a dedicated item CRUD editor is still a follow-up enhancement. Rich text formatting and drag-and-drop sorting are also not included yet; numeric order fields are used.

## Enquiry deletion security
- Enquiry list access is protected by the server-side owner allowlist and MFA (`requireAdmin(true)`).
- Individual deletion and bulk clearing run in Next.js server actions. The server re-verifies the signed-in owner's Supabase password and checks that the re-authenticated account ID matches the current MFA-verified owner session.
- Bulk clearing additionally requires the exact phrase `DELETE ALL ENQUIRIES`.
- The database RLS policy remains the final authorization boundary. Do not grant public delete/update access to `messages`.
- Enquiry insert/update/delete operations are recorded in `admin_audit_log` by a database trigger. Audit rows contain operation metadata and record IDs, not enquiry message contents or passwords.
- Apply `supabase/migrations/20261229_secure_enquiry_deletion.sql` to an existing database after `security-hardening.sql`.
- Passwords are never stored or logged. Supabase Auth's password-verification throttling applies; keep MFA enabled for all owner accounts.


## Page builder

Pages support section management and per-section content items. Item records include title, description, image, optional link, visibility and display order. Image uploads are stored beneath the authenticated owner UUID folder and are independently checked by Supabase Storage RLS.

## Security changes

The admin allow-list is not editable in the CMS. The public enquiry role can insert only name, phone, email and message; PostgreSQL supplies ID, read state and timestamp. Audit log table privileges are read-only for authenticated application users. Review `docs/PRODUCTION-READINESS.md` before deployment.
