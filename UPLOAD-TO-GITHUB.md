# GitHub upload package

This archive contains the production Next.js project files intended for the GitHub repository. Extract this archive and upload the CONTENTS of `geomatics-corporate-website/` to the root of your new private GitHub repository.

## Included
- `src/` application routes, components, server logic and styles
- `public/` public assets and PWA files
- `supabase/` schema, security SQL and migrations
- `.github/workflows/` automated CI workflow files
- `package.json`, TypeScript, Next.js, ESLint and Tailwind configuration
- `.env.example` template only (contains no credentials)
- `docs/` deployment and maintenance notes

## Intentionally excluded
- Real `.env` / `.env.local` files and credentials
- `node_modules/`, `.next/`, `.git/`, build output and caches
- `spck-preview/`: this is a separate offline prototype, not part of the production Next.js application
- Lockfiles: none was present in the source archive; generate and commit `package-lock.json` with `npm install` after extracting, before treating CI as final.

## Before pushing
1. Confirm no real secrets have been added to `.env.example` or source files.
2. Keep the GitHub repository private.
3. Upload all files including hidden `.github/` and `.gitignore` folders/files.
4. Do not add Supabase service-role keys, passwords, Turnstile secret keys or production `.env` files.
5. After upload, check the GitHub Actions workflow. A green workflow is required before deployment.

The source has not yet been certified by a successful production build or live Supabase security test.
