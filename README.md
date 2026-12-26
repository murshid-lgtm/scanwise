# Scanwise (working name)

QR code generator with editable short links, design studio and privacy-friendly scan analytics.

## Run locally
1. Postgres running; copy `.env.example` to `.env` and fill `DATABASE_URL`, `AUTH_SECRET` (`npx auth secret`), `APP_URL=http://localhost:3000`, `ALLOW_DEV_LOGIN=true`.
2. `npm install && npm run db:migrate && npm run dev:qr`
3. Tests: `npx playwright test flows` (needs Chrome). Scan check: `npx tsx scripts/scan-check.ts`.

## Go live (you do the account steps)
- Database: Neon or Supabase Postgres → `DATABASE_URL`, then `npm run db:migrate`.
- Google sign-in: Google Cloud → OAuth client (web), redirect `https://YOURDOMAIN/api/auth/callback/google` → `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`.
- Payments: Stripe products for Pro/Business/Agency (monthly + yearly) → the six `STRIPE_PRICE_*` ids, `STRIPE_SECRET_KEY`, webhook to `/api/billing/webhook` (subscription events) → `STRIPE_WEBHOOK_SECRET`.
- Host on Vercel; never set `ALLOW_DEV_LOGIN` in production.

## Two apps: Scanwise and Tablewise

This repo holds two products that share one account, one database and one design system:

| | Scanwise | Tablewise |
| --- | --- | --- |
| What | QR codes you can edit after printing, scan analytics | Restaurant QR menu, ordering, kitchen screen, POS, billing and accounting |
| Code | `apps/qr` | `apps/menu` |
| Address | qr.mellodeals.com (`APP_URL`) | menu.mellodeals.com (`MENU_APP_URL`) |
| Dev | `npm run dev:qr:qr` → :3000 | `npm run dev:qr:menu` → :3001 |
| Plans | `PLANS` in `packages/core/src/lib/plans.ts` | `MENU_PLANS`, same file, billed separately |

Shared code is in `packages/core` (imported as `@core/...`): database schema and client, sign-in, QR rendering, billing, logos and UI pieces.

**How they're linked**
- One sign-in: users sign in on Scanwise; Tablewise's `/login` hands off there and comes back. The session cookie is set on `AUTH_COOKIE_DOMAIN` (e.g. `.mellodeals.com`) and both apps share `AUTH_SECRET`. On localhost, cookies are shared across ports, so no domain is needed.
- Table QR codes: Tablewise asks Scanwise for them through `packages/core/src/lib/table-codes.ts`. Each is a normal editable Scanwise code (type `menu`), so it gets Scanwise's designs, short link and scan analytics; scanning `qr…/r/<slug>` redirects to the table's page on Tablewise. In Scanwise they're listed apart from your own codes and don't count towards the editable-code limit.
- An app switcher in both sidebars; each app links to the other where it matters ("Style in Scanwise", "manage the table in Tablewise").
- One Stripe customer per user with a subscription per product. The Stripe webhook lives on Scanwise and updates both plans. Tablewise prices: `STRIPE_PRICE_MENU_<STARTER|PRO|GROUP>_<MONTHLY|YEARLY>`.

**Deploying:** two Vercel projects on this repo, root directories `apps/qr` and `apps/menu`. Both need `DATABASE_URL`, `AUTH_SECRET` (the same value), `APP_URL`, `MENU_APP_URL`, `AUTH_COOKIE_DOMAIN`, `AUTH_TRUST_HOST=true`. Google sign-in keys are only needed on Scanwise. Run `npm run db:migrate` once (from the repo root) before deploying a release with a new migration.

**Tests:** start both dev servers, then `npx playwright test e2e/restaurant.spec.ts` (full restaurant loop across both apps) and `e2e/flows.spec.ts` (Scanwise).

Restaurant module details: `docs/restaurant.md`.

Planning docs from the Replica skills are in `replica/`.
