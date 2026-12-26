# Tablewise — restaurant module

Tablewise is its own app (`apps/menu`, menu.mellodeals.com) linked to Scanwise (`apps/qr`); see the README for how the two connect. Paths below under `src/` are inside `apps/menu`.

## How it fits together

```
Table QR (ScanWise dynamic code, type "menu")  →  /r/<slug>  →  /m/<restaurant slug>/t/<table token>
Guest menu ── POST /api/m/order ──►  tab (one per table until paid) → order (one per round) → order_item
                                       │                                     │
Kitchen display  ◄── GET /api/venue/<rid>/kitchen (polls every 4 s)          │ recipe_line → stock_move (sale), inventory on hand ↓
POS              ◄── GET /api/venue/<rid>/floor   (polls every 5 s)          │
Payments: guest phone (/api/m/pay → provider page → webhook) or staff (/api/venue/<rid>/tabs/<tid>/pay)
Paid in full → tab closed, invoice number, totals frozen → Z report (daily_close) → reports, P&L, Xero/QuickBooks CSV
```

Money is stored as integer dirhams (1 QAR = 100). Service charge applies after discount; tax (0 in Qatar today) on net + service.

## Roles

| Role | POS | Payments | Discounts / voids | Kitchen | Day close | Setup |
| --- | --- | --- | --- | --- | --- | --- |
| Owner (Google sign-in) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Manager (PIN) | ✓ | ✓ | ✓ | ✓ | ✓ | |
| Cashier (PIN) | ✓ | ✓ | | ✓ | | |
| Waiter (PIN) | ✓ | | | ✓ | | |
| Kitchen (PIN) | | | | ✓ | | |

PINs are scrypt-hashed; the staff cookie is HMAC-signed with `AUTH_SECRET` and lasts 14 hours. 5 wrong PINs lock that person out for 5 minutes (per server instance).

## Going live

1. Run `npm run db:migrate` (adds `drizzle/0001_restaurant.sql`).
2. Payments at the table: sign up with SkipCash, put the four `SKIPCASH_*` keys in Vercel, set the webhook to `https://YOURDOMAIN/api/pay/webhook/skipcash`, test with `SKIPCASH_ENV=sandbox`, then switch to `live`. Then choose SkipCash under the restaurant's Settings. The signing follows SkipCash's documented merchant API; confirm it against their sandbox before taking real money.
3. Never set `ALLOW_TEST_PAYMENTS` or `ALLOW_DEV_LOGIN` in production.
4. Set account codes under Settings to match your Xero / QuickBooks chart of accounts.

## Not built yet

- SADAD adapter (needs their merchant API docs and keys).
- Talabat / Snoonu order import (needs partner API access); the POS can already open "delivery" bills by hand.
- Refunds of closed bills (voids and discounts before closing are supported).
- Offline mode for the POS; thermal printer direct printing (receipts print from the browser at 80 mm).
- Loyalty, multi-branch shared menus, AI menu suggestions (Phase 3 in the plan).
- Live updates use polling (4–7 s), not websockets — fine for a restaurant, cheap on Vercel.
