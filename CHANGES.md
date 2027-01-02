# Approved design update (2 January 2027)

- The public site follows the approved HTML prototype: header and MENU drawer, hero, figures, About, services, projects with pop-up, products, testimonials, FAQs, contact and footer.
- New owner pages: Homepage, Services, Testimonials, FAQs. Projects gain a scope and key outcomes. Everything can be added, edited, published, hidden, reordered and deleted.
- Images: tap or drag, preview, replace. Photos are shrunk in the browser, and the server checks the real file contents before storing them.
- Every owner change goes through a server action that checks the session, owner list and authenticator code again, then validates the data (`src/app/admin/actions.ts`, `src/lib/schemas.ts`).
- The database limits enquiries to 20 in ten minutes. Images and data may only come from this site's own Supabase project.
- Run `supabase/migrations/20270103_approved_design.sql` after the earlier files and before deploying.

# Changes, 2 January 2027

- Prices show in naira by default, and visitors can switch to other currencies. New Currencies page for the owner.
- Products: sale prices, price units, "From" prices, features, bulk price changes, copy, search, filters and quick publish.
- Messages: follow-up stages, private notes, Excel download and a "Write a quotation" button.
- New Quotations page with a printable sheet and WhatsApp summary.
- New overview page with things to finish, latest messages and rates.
- Settings: announcement bar, opening hours, social links and quotation defaults. Local WhatsApp numbers (080...) now work.
- Project gallery images can be removed one at a time.
- Run `supabase/migrations/20270102_currencies_quotes_and_enquiry_tracking.sql` before deploying this version. The old `currency` setting is no longer used.

# Changes, 1 January 2027

## Combined with the GitHub version
- Kept from GitHub: the section item editor, the audit log, password checks before enquiries are deleted, and the stricter database rules for enquiries and the owner list.
- Included the dependency updates from the `fix/security-dependencies-dec-2026` branch.
- `20270101_data_api_grants_and_public_settings.sql` now keeps those stricter rules when it grants table access.
- Enquiries can also be marked unread. A "hero" section on the Home page replaces the built-in banner and looks like one. Links on section items now work on the public site.

## Added: product fields
- The product editor now has category, brand, price, a "Show price" switch and specifications, which keep the order you enter.
- Settings has a currency field (such as $ or NGN), shown before every price. Prices use thousands separators.
- If you already ran the migration from the first fixed copy, run `20270101_data_api_grants_and_public_settings.sql` again so that visitors can see the currency.

## Stopped the site from building
- Fixed a syntax error in the shared header (`site-shell.tsx`) and type errors in the Supabase helpers.
- Repaired the ESLint setup, added the missing `package-lock.json`, and switched CI to `npm ci`.
- Updated `zod` and the `postcss` copy used by Next.js to clear known security warnings.
- Allowed `npm run dev` to work with the site's security headers.

## Database (run the SQL files in the order given in README.md)
- New migration `20270101_data_api_grants_and_public_settings.sql`: grants table access, which Supabase no longer does automatically, and lets the homepage read the project count setting.
- `security-hardening.sql` can now be run more than once, as its heading says.

## Admin area
- Image uploads for products, projects, sections and the logo were rejected by the storage rules. They now use the required folder.
- Upload errors are no longer hidden by a success message, and the same photo can be chosen twice in a row.
- A half-finished authenticator setup no longer blocks a new one.
- Accounts without permission now see why they were refused.
- Messages can be marked read or unread, and deleted after re-entering the owner password.
- Switching page while editing a section no longer moves that section to the other page.
- Settings cannot be saved before they have loaded, which could have blanked them.
- Page addresses are cleaned up when saved ("Our Team" becomes `our-team`).
- The dashboard also counts projects.

## Public site
- Returning visitors kept seeing an old saved homepage. Pages now always load fresh.
- Headings are shown at heading size again.
- The contact form shows a confirmation or a clear error on the page.
- The homepage banner is at the top, above the CMS sections.
- The menu lists each page once, and the footer uses the same links.
- The Projects page lists the published projects.
- Section images, contact page sections, SEO titles and descriptions, and the two colour settings now take effect.
- Line breaks in longer text are kept. Internal section type names are no longer shown.
- The Featured Products heading is hidden when there are none.
