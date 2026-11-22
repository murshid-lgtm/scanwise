# Scanwise (working name)

QR code generator with editable short links, design studio and privacy-friendly scan analytics.

## Run locally
1. Postgres running; copy `.env.example` to `.env` and fill `DATABASE_URL`, `AUTH_SECRET` (`npx auth secret`), `APP_URL=http://localhost:3000`, `ALLOW_DEV_LOGIN=true`.
2. `npm install && npm run db:migrate && npm run dev`
3. Tests: `npx playwright test flows` (needs Chrome). Scan check: `npx tsx scripts/scan-check.ts`.

## Go live (you do the account steps)
- Database: Neon or Supabase Postgres → `DATABASE_URL`, then `npm run db:migrate`.
- Google sign-in: Google Cloud → OAuth client (web), redirect `https://YOURDOMAIN/api/auth/callback/google` → `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`.
- Payments: Stripe products for Pro/Business/Agency (monthly + yearly) → the six `STRIPE_PRICE_*` ids, `STRIPE_SECRET_KEY`, webhook to `/api/billing/webhook` (subscription events) → `STRIPE_WEBHOOK_SECRET`.
- Host on Vercel; never set `ALLOW_DEV_LOGIN` in production.

Planning docs from the Replica skills are in `replica/`.
