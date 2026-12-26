import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@core/auth";
import { BRAND, MENU_BRAND } from "@core/lib/brand";
import { qrUrl } from "@core/lib/apps";
import { TablewiseWordmark, ScanwiseMark } from "@core/components/Logos";
import { renderSvg } from "@core/lib/qr/render";
import { MenuPlans } from "@/components/site/MenuPlans";

export const metadata = {
  title: "Tablewise — QR menu, table ordering, POS and accounting for restaurants in Qatar",
  description: "Guests scan, order in Arabic or English and pay at the table. Orders reach the kitchen screen, the POS takes cash and card, and the books close themselves. Prices in QAR.",
};

/* One evening, start to finish: a real sequence, so the times are the structure. */
const EVENING: [string, string, string][] = [
  ["19:02", "A family sits at table 7", "They scan the code on the table. The menu opens in Arabic, with photos, allergens and tonight's happy-hour prices."],
  ["19:05", "The order goes straight to the kitchen", "No waiting for a waiter. Two machboos and a karak appear on the kitchen screen, with “no onions” in bold."],
  ["19:24", "Ready, then served", "The chef taps Ready, the guests' phones update, and stock comes off by recipe: 700 g of chicken, 400 g of rice."],
  ["20:10", "They split the bill four ways", "Each person pays their share by card with a tip, adds their mobile for loyalty points, and gets a tax invoice."],
  ["23:40", "The day closes itself", "Count the cash, see what's over or short, and the day's sales, food cost and profit are ready to export to Xero or QuickBooks."],
];

const ROLES: { who: string; line: string; points: string[] }[] = [
  { who: "Guests", line: "Order and pay without waving at anyone.", points: ["Arabic and English menu, one tap to switch", "Photos, allergens, diet filters and add-ons", "Split equally or pay any amount, with a tip", "Order pickup or delivery from your own page", "Book a table and see it confirmed"] },
  { who: "Your team", line: "Fewer trips, fewer mistakes.", points: ["Kitchen screen with new, cooking and ready", "POS for tables, takeaway and delivery", "Cash with change, card, split payments", "Staff PINs with roles: waiter, cashier, kitchen, manager", "Loyalty and promo codes at the till"] },
  { who: "You", line: "Know what you made, every night.", points: ["Day close with cash count and Z report", "Stock, recipes and food cost per plate", "Expenses with receipt photos", "Profit and loss, Xero and QuickBooks export", "Insights that tell you what to change"] },
];

const FAQ: [string, string][] = [
  ["Do guests need to download an app?", "No. They scan the code on the table and the menu opens in the phone's browser."],
  ["Which payments work?", "Cash and card at the POS from day one. Guests paying on their own phone uses SkipCash, the card payments most restaurants in Qatar already use."],
  ["Can I change the menu after the codes are printed?", "Yes, as often as you like. Every table's code is a ScanWise editable code, so prices, dishes and photos change without reprinting."],
  ["Do you take a commission on online orders?", "No. Orders from your own ordering page are yours: you pay your plan, nothing per order."],
  ["What does it cost?", "Free for one small place with six tables. Paid plans start at QAR 99 a month, and paying yearly gives you 2 months free. To upgrade, pick a plan and send us the WhatsApp message it writes for you. Every account includes ScanWise Free."],
  ["I have more than one branch.", "Growth covers three restaurants and Scale up to twenty. Branches can share one menu and keep their own prices, and the group report puts them side by side."],
];

function PhoneMenu() {
  const items: [string, string, string, string | null][] = [
    ["مجبوس دجاج", "Chicken machboos", "QAR 44.00", "QAR 55.00"],
    ["برجر واغيو", "Wagyu burger", "QAR 68.00", null],
    ["شاي كرك", "Karak tea", "QAR 8.00", null],
  ];
  return (
    <div className="relative mx-auto w-[280px] rounded-[44px] bg-ink p-2.5 shadow-pop" aria-hidden>
      <div className="overflow-hidden rounded-[36px] bg-surface">
        <div className="bg-white px-5 pb-4 pt-8">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-accent text-lg font-bold">ك</span>
            <div><p className="display-sm text-lg leading-tight">Corniche Kitchen</p><p className="text-xs text-muted">مطبخ الكورنيش</p></div>
            <span className="ms-auto rounded-full bg-surface px-2.5 py-1 text-xs font-semibold">عربي</span>
          </div>
          <span className="mt-3 inline-flex rounded-full bg-accent px-3 py-1 text-xs font-semibold">Table 7</span>
        </div>
        <div dir="rtl" className="space-y-2 px-3 py-3">
          {items.map(([ar, en, price, was]) => (
            <div key={en} className="flex items-center gap-3 rounded-2xl bg-white p-3">
              <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{ar}</p><p className="text-[11px] text-muted" dir="ltr">{en}</p>
                <p className="mt-1 flex items-center gap-1.5 whitespace-nowrap text-xs" dir="ltr"><b>{price}</b>{was && <><s className="text-muted">{was}</s><span className="rounded-full bg-accent px-1.5 text-[10px] font-semibold">−20%</span></>}</p></div>
              <span className="grid size-8 place-items-center rounded-full bg-ink text-white">+</span>
            </div>
          ))}
        </div>
        <div className="px-3 pb-5"><div className="flex h-12 items-center justify-between rounded-full bg-accent px-4 text-sm font-semibold"><span>أرسل الطلب</span><span dir="ltr">QAR 120.00</span></div></div>
      </div>
    </div>
  );
}

function KitchenTicket() {
  return (
    <div className="w-60 rotate-[3deg] rounded-xl bg-white p-4 shadow-pop ring-1 ring-border" aria-hidden>
      <div className="flex items-center justify-between"><p className="font-semibold">Table 7</p><span className="rounded-full bg-[#fff1cc] px-2 py-0.5 text-xs font-semibold text-warning">New · 0:42</span></div>
      <p className="text-xs text-muted">Order #18 · from the table</p>
      <ul className="mt-3 space-y-1.5 text-sm"><li><b>2 ×</b> Chicken machboos</li><li><b>1 ×</b> Wagyu burger <span className="text-muted">· Medium · Fries</span></li><li className="rounded bg-surface px-2 py-1 text-xs font-semibold">No onions, please</li><li><b>2 ×</b> Karak tea</li></ul>
      <div className="mt-3 h-9 rounded-full bg-ink text-center text-sm font-semibold leading-9 text-white">Start</div>
    </div>
  );
}

export default async function Home() {
  if ((await auth())?.user) redirect("/restaurants");
  const tableCode = renderSvg("https://qr.mellodeals.com/r/Table7Demo", { pattern: "soft", corner: "round", fg: "#18181b" }, { size: 120 }).svg;
  return (
    <main className="min-h-dvh overflow-x-clip bg-white">
      <header className="sticky top-0 z-30 border-b border-transparent bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-5 py-4">
          <TablewiseWordmark />
          <nav aria-label="Sections" className="hidden gap-6 text-sm text-muted md:flex">
            <a href="#evening" className="hover:text-ink">How it works</a><a href="#grow" className="hover:text-ink">Grow</a><a href="#plans" className="hover:text-ink">Pricing</a><a href="#faq" className="hover:text-ink">Questions</a>
          </nav>
          <div className="ms-auto flex gap-2"><Link href="/login" className="btn-ghost btn-sm">Sign in</Link><Link href="/login" className="btn-primary btn-sm">Start free</Link></div>
        </div>
      </header>

      {/* hero: the guest's phone and the ticket it creates */}
      <section className="relative">
        <div aria-hidden className="bg-dots fade-edges pointer-events-none absolute inset-0 opacity-60" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-12 lg:grid-cols-[1.05fr_1fr] lg:pt-20">
          <div>
            <a href={qrUrl()} className="inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1.5 text-sm text-muted hover:text-ink"><ScanwiseMark className="size-4" />Runs on {BRAND.name} QR codes</a>
            <h1 className="display mt-6 text-[clamp(48px,7vw,96px)]">Scan. Order. Pay. Close the day.</h1>
            <p className="mt-6 max-w-[46ch] text-lg text-muted">{MENU_BRAND.name} is the menu, ordering, kitchen screen, POS and books for restaurants and cafés in Qatar, in Arabic and English. Set it up tonight with a sample menu, on the free plan.</p>
            <div className="mt-8 flex flex-wrap gap-3"><Link href="/login" className="btn-primary btn-lg">Set up your restaurant free</Link><a href="#plans" className="btn-secondary btn-lg">Plans from QAR 99</a></div>
            <p className="mt-5 text-sm text-muted">No app for guests. No commission on online orders. Pay yearly and get 2 months free.</p>
          </div>
          <div className="relative mx-auto h-[600px] w-full max-w-[460px] origin-top max-sm:-mb-24 max-sm:scale-[.84]">
            <div className="tw-rise absolute left-0 top-4"><PhoneMenu /></div>
            <div className="tw-drop absolute -bottom-2 right-0 sm:-right-6"><KitchenTicket /></div>
            <div className="absolute right-6 top-0 w-28 -rotate-6 rounded-2xl bg-white p-3 shadow-paper ring-1 ring-border" aria-hidden>
              <div className="[&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: tableCode }} />
              <p className="mt-1 text-center text-[11px] font-semibold">Scan to order · Table 7</p>
            </div>
          </div>
        </div>
      </section>

      {/* one evening, in order */}
      <section id="evening" className="scroll-mt-20 bg-surface py-24">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="display max-w-[18ch] text-[clamp(40px,5.5vw,72px)]">One evening at table 7.</h2>
          <p className="mt-5 max-w-[52ch] text-lg text-muted">Everything below happens without anyone re-typing an order, chasing a bill or adding up a spreadsheet.</p>
          <ol className="relative mt-14 space-y-10 border-s-2 border-ink/10 ps-8 md:ps-12">
            {EVENING.map(([t, h, d]) => (
              <li key={t} className="relative grid gap-2 md:grid-cols-[120px_1fr] md:gap-10">
                <span aria-hidden className="absolute -start-[calc(2rem+9px)] top-3 size-4 rounded-full border-4 border-surface bg-ink md:-start-[calc(3rem+9px)]" />
                <time className="display text-3xl tabular-nums md:text-4xl">{t}</time>
                <div><h3 className="display-sm text-2xl">{h}</h3><p className="mt-1 max-w-[60ch] text-muted">{d}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* by who uses it */}
      <section className="mx-auto max-w-6xl px-5 py-24">
        <h2 className="display max-w-[20ch] text-[clamp(40px,5.5vw,72px)]">Made for everyone in the room.</h2>
        <div className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
          {ROLES.map((r) => (
            <div key={r.who} className="border-t-2 border-ink pt-5">
              <h3 className="display-sm text-3xl">{r.who}</h3>
              <p className="mt-1 text-muted">{r.line}</p>
              <ul className="mt-5 space-y-3">{r.points.map((p) => <li key={p} className="flex gap-3"><span aria-hidden className="mt-2 size-2 shrink-0 rounded-full bg-accent ring-2 ring-ink/80" />{p}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      {/* grow */}
      <section id="grow" className="scroll-mt-20 px-3 sm:px-4">
        <div className="ink-sheen mx-auto max-w-[1400px] rounded-stage px-5 py-20 text-white sm:px-10 lg:py-28">
          <div className="mx-auto max-w-6xl">
            <h2 className="display max-w-[16ch] text-[clamp(40px,5.5vw,72px)]">More guests, coming back more often.</h2>
            <div className="mt-14 grid gap-12 lg:grid-cols-2">
              <dl className="grid gap-8 sm:grid-cols-2">
                {[
                  ["Your own ordering page", "Pickup and delivery from your Instagram bio or Google profile, straight to the kitchen. No commission."],
                  ["Table bookings", "Guests request a time; you confirm in one tap and they see it on their phone."],
                  ["Loyalty points", "Guests add their mobile to the bill and earn points. You choose what a reward is worth."],
                  ["Promo codes and happy hour", "WELCOME10 for first visits, 20% off drinks on quiet afternoons. Prices change by themselves."],
                ].map(([t, d]) => <div key={t}><dt className="display-sm text-xl text-accent">{t}</dt><dd className="mt-2 text-white/70">{d}</dd></div>)}
              </dl>
              <div className="rounded-xl bg-white p-6 text-ink" aria-label="Example insight">
                <p className="text-sm text-muted">Insights · last 30 days</p>
                <div className="mt-2 flex items-end gap-6"><p className="display whitespace-nowrap text-4xl sm:text-5xl">QAR 84,210</p><p className="pb-2 text-sm font-semibold text-success">▲ 12% vs previous</p></div>
                <ul className="mt-6 space-y-3 text-sm">
                  {[["Push Saffron kunafa", "Earns QAR 19 a plate, but few people order it. Mark it Popular and add a photo."], ["Quiet: Monday afternoons", "A happy hour on drinks could fill these hours."], ["Chicken runs out Thursday", "1.8 days left at the current pace. Order before the weekend."]].map(([t, d]) => (
                    <li key={t} className="rounded-lg bg-surface p-3"><p className="font-semibold">{t}</p><p className="text-muted">{d}</p></li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="mt-14 max-w-[60ch] text-white/70">Running more than one place? Branches share one menu and keep their own prices, and the group report shows every branch side by side.</p>
          </div>
        </div>
      </section>

      <section id="plans" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24">
        <h2 className="display max-w-[16ch] text-[clamp(40px,5.5vw,72px)]">Priced in riyals, by the restaurant.</h2>
        <p className="mt-5 max-w-[56ch] text-lg text-muted">No per-order fees and no per-device fees. Every plan includes {BRAND.name} Free for your other QR codes.</p>
        <div className="mt-10"><MenuPlans /></div>
      </section>

      <section id="faq" className="mx-auto grid max-w-6xl scroll-mt-20 gap-10 px-5 pb-24 lg:grid-cols-[1fr_1.6fr]">
        <h2 className="display text-[clamp(40px,5vw,64px)]">Before you switch.</h2>
        <div className="divide-y divide-border border-y border-border">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold">{q}<span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-surface transition-transform group-open:rotate-45">+</span></summary>
              <p className="mt-3 max-w-[62ch] text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="px-3 pb-6 sm:px-4">
        <div className="lime-sheen mx-auto max-w-[1400px] rounded-stage px-6 py-20 text-center sm:py-28">
          <h2 className="display mx-auto max-w-[14ch] text-[clamp(44px,7vw,96px)]">Open your first table tonight.</h2>
          <p className="mx-auto mt-6 max-w-[44ch] text-lg text-ink/75">Start with a sample menu in Arabic and English, print a code, and take your first order in ten minutes.</p>
          <Link href="/login" className="btn-dark btn-lg mt-10">Set up your restaurant free</Link>
        </div>
      </section>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-5 py-8 text-sm text-muted">
        <TablewiseWordmark />
        <span>Doha, Qatar</span>
        <a href={qrUrl()} className="ms-auto inline-flex items-center gap-1.5 hover:text-ink"><ScanwiseMark className="size-4" />{BRAND.name}: QR codes for everything else</a>
        <a href={`${qrUrl()}/legal/terms`} className="hover:text-ink">Terms</a><a href={`${qrUrl()}/legal/privacy`} className="hover:text-ink">Privacy</a>
      </footer>
    </main>
  );
}
