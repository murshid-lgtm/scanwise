# Architecture

## Stack

| layer | choice | why |
| --- | --- | --- |
| web app | Next.js 15 (App Router) + TypeScript | one codebase for marketing pages, dashboard, API and the redirect route |
| styling | Tailwind v4, tokens from replica/design | role-based tokens, rebrand by changing values |
| database | Postgres (Neon or Supabase in prod, local Postgres in dev) | relational, cheap at zero users |
| ORM | Drizzle + postgres.js | migrations + typed queries, pure JS (no engine binaries) |
| auth | Auth.js (NextAuth v5) with Google; dev-only email sign-in behind `ALLOW_DEV_LOGIN` | the original is Google-only; dev login lets tests run without Google keys |
| QR | `qrcode` package for the matrix only; own SVG renderer for patterns, corners, frames, logo | the same SVG is the preview, the SVG download and the source of the PNG — preview matches download |
| payments | Stripe Checkout + Customer Portal behind a `billing` adapter | swap for Paddle / Lemon Squeezy (merchant of record) or Razorpay without touching screens |
| hosting | Vercel | Next.js native; the redirect route runs at the edge of the same app |

One database, one app, no microservices.

## Schema (Drizzle, Postgres — src/db/schema.ts)

- `User` (Auth.js fields) + `plan` (free|pro|business|agency), `planPeriodEnd`, `stripeCustomerId`
- `Account`, `Session`, `VerificationToken` (Auth.js)
- `QrCode`: id uuid, userId FK cascade, name, type enum, dynamic bool, slug unique (10 chars, base62, unguessable, never reused), data jsonb, design jsonb, status enum (active|paused|deleted), readOnly bool, deletedAt, createdAt, updatedAt. Indexes: (userId, createdAt), slug unique.
- `Scan`: id, codeId FK cascade, at timestamptz, device, browser, os, country, isBot. Index (codeId, at). **No IP column.**

Access rule: every query in `lib/data.ts` filters by `userId` from the session; one `getOwnedCode(userId, id)` helper. Deleted codes keep their row (status=deleted, data wiped) so the slug is never reissued and the "deleted" page can show.

## Routes

| method path | what | who | flow |
| --- | --- | --- | --- |
| GET / | home + instant generator | anyone | F01 |
| GET /qr/[type] | per-type generator pages (9) | anyone | F01 |
| GET /pricing | plans | anyone | F07 |
| GET /login | sign in | anyone | F02 |
| GET /dashboard | codes list | user | F06 |
| GET /dashboard/new | create | user | F02 |
| GET /dashboard/codes/[id] | edit + download + stats | owner | F03, F05 |
| GET /dashboard/analytics | all-codes analytics | user | F05 |
| GET /dashboard/billing, /dashboard/settings | plan, delete account | user | F07, F08 |
| POST /api/codes | create (enforces plan limits, destination rules) | user | F02 |
| PATCH/DELETE /api/codes/[id] | edit, pause, delete | owner | F03, F06 |
| POST /api/codes/[id]/duplicate | duplicate | owner | F06 |
| GET /r/[slug] | redirect or landing page; records scan | anyone | F04 |
| POST /api/billing/checkout, /portal, /webhook | Stripe | user / Stripe | F07 |
| DELETE /api/account | delete everything | user | F08 |

## Parts that bite

- **Scannability:** custom patterns and logos break codes. Logo forces error correction H and caps the logo at ~22% of width; contrast check (≥ 3:1 luminance, dark-on-light) blocks save/download.
- **Redirect speed and privacy:** single 302, scan insert must not block on analytics parsing; UA parsed in-process; country only from the host header (`x-vercel-ip-country`); IP never read.
- **Bots:** UA-based bot detection (link previewers, crawlers) recorded with `isBot=true`, excluded from charts.
- **Destination rules:** http/https only, no localhost/private IPs, no own short-link domain (no loops).
- **Downgrade:** on downgrade, oldest N dynamic codes stay editable, rest `readOnly` (still redirect).
- **Webhooks:** verify signatures, idempotent by event id.
- **Time zones:** ranges computed in the viewer's zone.

## Build order

1. Vertical slice: sign in (dev), create dynamic URL code, scan `/r/slug`, see the scan count.
2. Must-haves: all 9 types, design studio, PNG/SVG, instant tool, dashboard actions, analytics, plan limits.
3. Should-haves: type landing pages, pricing page, billing adapter, frames, gradients.
4. Entrepreneur fixes (later).
