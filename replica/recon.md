# Recon map: Trioga QR (web)

Scope: the full product — free instant generator, 9 QR types, design studio, Google sign-in, dashboard of editable (dynamic) codes behind permanent short links, scan analytics, plans and billing.
For: a competing SaaS product to sell, under its own brand.
Date: 2026-11-22

Sources are public pages only. The dashboard was not opened (no account was used); its screens are inferred from the homepage, FAQ, pricing page and terms, and are marked as such.

## Sources

| # | source | URL | notes |
| --- | --- | --- | --- |
| 1 | marketing site / home | https://qr.trioga.in/ | sections, features, FAQ, design gallery, sample analytics |
| 2 | pricing page | https://qr.trioga.in/pricing | 4 plans, billing FAQ, "Soon" features |
| 3 | terms | https://qr.trioga.in/terms | limits, acceptable use; no anti-competitor clause |
| 4 | Wi-Fi generator page | https://qr.trioga.in/wifi-qr-code-generator | static-only type, fields |
| 5 | vCard generator page | https://qr.trioga.in/vcard-qr-code-generator | 14 fields, static vs dynamic behaviour |
| 6 | WhatsApp generator page | https://qr.trioga.in/whatsapp-qr-code-generator | fields |
| 7 | other type pages | /url-, /email-, /sms-, /phone-, /google-maps-, /text-qr-code-generator | same template as 4–6 |
| 8 | legal | /privacy, /refund-policy, /report, /contact | |

## Core loop

Create a QR code that points at a short link you own, print it, and change where it goes later — with scan counts to prove it works.

## Screens

| ID | screen | route / how to reach | purpose | key components | states seen |
| --- | --- | --- | --- | --- | --- |
| S01 | Home | / | pitch + instant generator | header, hero, instant tool, feature grid, design gallery, type selector, how-it-works, analytics preview, use cases, FAQ, CTA, footer | filled |
| S02 | Type generator page (x9) | /{type}-qr-code-generator | SEO landing + static generator for one type | type form, preview, download buttons, steps, FAQ, related types | empty preview, filled, invalid input |
| S03 | Pricing | /pricing | plans + billing FAQ | monthly/yearly toggle, plan cards, "Soon" badges, FAQ | filled |
| S04 | Sign in | /login | Google sign-in | Google button, callbackUrl | default, error |
| S05 | Dashboard: codes list | /dashboard | manage codes | search, filters, code rows, actions menu (duplicate, pause, delete), plan usage | empty, filled, (inferred) |
| S06 | New code | /dashboard/qr/new | create a code | type picker, type form, dynamic/static toggle, design panel, live preview | empty, filled, invalid, limit reached (inferred) |
| S07 | Code detail / edit | /dashboard/qr/{id} (inferred) | edit destination + design, download, stats | form, design panel, preview, downloads, analytics | active, paused (inferred) |
| S08 | Analytics overview | in dashboard (inferred) | scans over time, devices, top codes | stat tiles, line chart, breakdown bars, top list, date range | empty, filled |
| S09 | Billing | in dashboard (inferred) | plan, upgrade, cancel, invoices | plan card, upgrade buttons, invoices | free, paid, cancelling |
| S10 | Settings | in dashboard (inferred) | account, delete account | profile, danger zone | default, confirm |
| S11 | Scan landing page | short link for text/phone/SMS/email/vCard | one-button page | content, single action button | filled |
| S12 | Inactive code page | short link of a paused code | tells the scanner the code is off | message | — |
| S13 | Deleted code page | short link of a deleted code | tells the scanner the code is gone | message | — |
| S14 | Legal / contact / report | /privacy /terms /refund-policy /contact /report | legal + abuse reporting | prose, report form | — |

## Flows

```
F01 Visitor makes a free static code (no sign-up)
    S01 instant tool (or S02) -> enter URL -> preview -> download PNG/SVG
    happy path clicks: 2 (type URL, click download)
    edge: URL without scheme (add https://), non-http scheme rejected, empty input

F02 User creates a dynamic code
    S01 "Create QR code" -> S04 Google sign-in -> S06 pick type -> fill -> design -> save -> S07 download
    happy path clicks: ~6
    edge: plan limit reached, invalid destination, private/local address, own short link as destination

F03 User changes a dynamic code's destination
    S05 -> S07 -> edit destination -> save; next scan goes to new place
    edge: printed image must not change

F04 Someone scans a code
    short link -> 302 to destination (URL/WhatsApp/Maps) or S11 one-button page; scan recorded
    edge: paused -> S12, deleted -> S13, bots counted separately, no IP stored

F05 User reviews analytics
    S05 -> S08 (or S07 stats) -> change date range
    edge: no scans yet, timezone of ranges

F06 User manages codes
    S05 search / filter / duplicate / pause / delete
F07 User upgrades / cancels plan
    S03 or S09 -> checkout -> plan active; cancel -> runs to period end, then oldest 2 editable stay editable
F08 User deletes account
    S10 -> confirm -> codes, scans, logos removed
```

## Components

| component | variants | states | used on |
| --- | --- | --- | --- |
| Button | primary, secondary, ghost, danger | default, hover, focus, disabled, loading | all |
| Text input / textarea | text, url, tel, email | default, focus, error, disabled | S01, S02, S06, S07 |
| Select / checkbox | | | S02 Wi-Fi, S06 |
| Type picker | 9 tiles | selected | S01, S06 |
| QR preview | live | placeholder, rendered, unreadable-contrast warning | S01, S02, S06, S07 |
| Design panel | colours/gradient, 6 patterns, 6 corners, frames + CTA text, logo upload | | S06, S07 |
| Download buttons | PNG (size), SVG | | S01, S02, S07 |
| Code row | dynamic/static badge, status, scans, actions | active, paused | S05 |
| Stat tile, line chart, breakdown bars | | empty, filled | S08 |
| Plan card | free, pro, business, agency; monthly/yearly | current, soon badge | S03, S09 |
| FAQ accordion | | open/closed | S01, S02, S03 |
| Toast | success, error | | dashboard |
| Confirm dialog | danger | | delete code, delete account |

## Inferred data model

```
User        id, email, name, image, plan, plan_period_end, created_at
            evidence: Google sign-in, plans  confidence: high
QrCode      id, user_id, name, type (url|text|wifi|whatsapp|email|phone|sms|maps|vcard),
            dynamic (bool), slug (unguessable, permanent), data (json per type),
            design (json: fg, bg, gradient, pattern, corner, frame, frame_text, logo),
            status (active|paused|deleted), read_only (bool), created_at, updated_at
            evidence: home features, FAQ, terms  confidence: high (fields), medium (names)
Scan        id, code_id, at, device (mobile|tablet|desktop), browser, os, country, is_bot
            evidence: analytics section ("no IP addresses stored")  confidence: high
Subscription id, user_id, plan, interval, status, provider ids, current_period_end
            evidence: pricing FAQ (Razorpay, UPI Autopay)  confidence: medium
Invoice     via payment provider  confidence: guess
```

Relationships: User 1-n QrCode, QrCode 1-n Scan, User 1-1 Subscription.

## Feature matrix

See `features.csv`. Must: 26, should: 12, could: 3, skip: 5.

## Out of scope (cannot or should not be cloned)

- Trioga's name, logo, colours, copy and short-link domain.
- Their existing users, codes and scan data.
- "Soon" features (custom domains, team seats, CSV bulk, API, white-label) are not shipped by the original either; listed as could/skip.
- Razorpay merchant account: the user must open their own.

## Size

Screens 14, flows 8, entities 4. Hard parts: QR rendering with custom patterns/corners/frames/logo that still scans (and matching PNG/SVG); redirect service that's fast and records scans with bot filtering and no IP; plan limits + downgrade rules with recurring billing. Size: M (a few weeks to production polish; the core loop is buildable in one session).
