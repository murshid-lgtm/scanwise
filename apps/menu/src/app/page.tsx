import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@core/auth";
import { BRAND, MENU_BRAND } from "@core/lib/brand";
import { qrUrl } from "@core/lib/apps";
import { TablewiseWordmark, ScanwiseMark } from "@core/components/Logos";
import { Icon } from "@core/components/icons";
import { MENU_PLANS, MENU_PLAN_IDS } from "@core/lib/plans";

export default async function Home() {
  if ((await auth())?.user) redirect("/restaurants");
  const features: [string, string][] = [
    ["A QR code on every table", `Made with ${BRAND.name}: style them with your logo, change where they point after printing, see every scan.`],
    ["Arabic and English menu", "Photos, allergens, diet filters, add-ons and breakfast or iftar hours. Guests switch language in one tap."],
    ["Orders straight to the kitchen", "A kitchen screen shows new orders, what's cooking and what's ready to serve."],
    ["Split the bill and pay", "Guests pay from their phone with a tip, or staff take cash and card on the POS."],
    ["Books that close themselves", "Day close with cash count, expenses, stock and recipe costs, profit and loss, Xero and QuickBooks export."],
  ];
  return (
    <main className="min-h-dvh bg-surface">
      <header className="mx-auto flex max-w-6xl items-center gap-4 px-5 py-5">
        <TablewiseWordmark />
        <a href={qrUrl()} className="ml-4 hidden items-center gap-1.5 text-sm text-muted hover:text-ink sm:flex"><ScanwiseMark className="size-4" />by {BRAND.name}</a>
        <div className="ml-auto flex gap-2"><Link href="/login" className="btn-ghost btn-sm">Sign in</Link><Link href="/login" className="btn-primary btn-sm">Start free</Link></div>
      </header>
      <section className="mx-auto grid max-w-6xl gap-10 px-5 pb-16 pt-10 lg:grid-cols-[1.1fr_1fr] lg:items-center">
        <div>
          <h1 className="display text-[clamp(44px,6vw,80px)] leading-[0.95]">Scan, order and pay at the table.</h1>
          <p className="mt-6 max-w-xl text-lg text-muted">{MENU_BRAND.name} is the restaurant menu, POS and back office that runs on {BRAND.name} QR codes. Set up in minutes with a sample menu.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link href="/login" className="btn-primary">Set up your restaurant</Link><a href="#plans" className="btn-secondary">See plans</a></div>
        </div>
        <ul className="space-y-3">
          {features.map(([t, d]) => (
            <li key={t} className="flex gap-4 rounded-xl bg-white p-5 ring-1 ring-border">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent"><Icon name="check" className="size-4" /></span>
              <span><span className="font-semibold">{t}</span><span className="mt-1 block text-sm text-muted">{d}</span></span>
            </li>
          ))}
        </ul>
      </section>
      <section id="plans" className="mx-auto max-w-6xl px-5 pb-20">
        <h2 className="display mb-6 text-4xl">Plans</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {MENU_PLAN_IDS.map((id) => { const p = MENU_PLANS[id]; return (
            <div key={id} className={`rounded-xl p-6 ${id === "starter" ? "bg-ink text-white" : "bg-white ring-1 ring-border"}`}>
              <p className="display-sm text-2xl">{p.name}</p>
              <p className={`mt-1 text-sm ${id === "starter" ? "text-white/65" : "text-muted"}`}>{p.blurb}</p>
              <p className="display mt-5 text-4xl">${p.monthly}<span className="text-base font-normal opacity-60">/month</span></p>
              <ul className="mt-5 space-y-2 text-sm">{p.features.map((f) => <li key={f}>· {f}</li>)}</ul>
            </div>
          ); })}
        </div>
      </section>
    </main>
  );
}
