# Build log — 2026-11-22

Stack: Next.js 15, Drizzle + Postgres, Auth.js (Google), Stripe, Tailwind v4. (Prisma was planned, but its engine download is blocked in this build environment, so it's Drizzle.)

- S01 home + instant generator: done
- S02 nine /qr/[type] pages: done
- S03 pricing: done (own prices, USD — revisit with /replica-entrepreneur)
- S04 sign-in: done (Google needs keys; dev email login for local only)
- S05 codes list (search, filters, pause, duplicate, delete): done
- S06/S07 studio (9 types, 6 patterns, 6 corners, gradient, eye colour, 4 frames, logo, contrast block, PNG 512–4096 + SVG): done
- S08 analytics (range, tz-aware days, device/browser/OS/country, bots apart, top codes, no IP): done
- S09 billing: Stripe adapter + dev plan switcher; live checkout untested without keys
- S10 settings + delete account: done
- S11–S13 one-button landing, inactive, removed pages: done
- Not built: time-of-day destination rules (original's Pro feature)

Checks: 9/9 end-to-end flow tests pass; 384 design combinations decode (ZXing, most also jsQR); sweep clean of the original's name/domain/colour.
