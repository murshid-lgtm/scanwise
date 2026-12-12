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

## Restaurant menu, POS and accounting

Under **Restaurants** in the dashboard. Code: `src/lib/restaurant/`, `src/app/dashboard/restaurants/`, `src/app/m/` (guest menu), `src/app/venue/` (staff screens), `src/app/api/{m,venue,pay,restaurants}/`. Details: `docs/restaurant.md`.

- Each table gets an editable ScanWise QR code (type `menu`); `/r/<slug>` opens `/m/<restaurant>/t/<table>`. Table codes don't count against the plan's editable codes; plans limit restaurants and tables instead.
- Guests: Arabic/English menu, allergens and diet filters, add-ons, order to the kitchen, call waiter, see the bill, split it and pay with a tip.
- Staff (PIN sign-in at `/venue/<restaurant id>`): kitchen display, POS (tables, takeaway, discounts, voids, split payments, cash change, card QR, move table, receipts), end-of-day Z report.
- Owner: menu builder with choices and recipes, tables and printable table cards, staff and roles, stock with deliveries/waste/counts and average cost, expenses, reports with P&L and food cost, Xero / QuickBooks journal export.
- Payments: `src/lib/restaurant/pay/` adapters — SkipCash (set the `SKIPCASH_*` keys, webhook `https://YOURDOMAIN/api/pay/webhook/skipcash`, check against their sandbox first) and test payments for development. SADAD is a planned adapter.
- Tests: `npx playwright test e2e/restaurant.spec.ts` (full loop: setup → guest order → kitchen → split pay → POS → day close → exports).

Planning docs from the Replica skills are in `replica/`.
