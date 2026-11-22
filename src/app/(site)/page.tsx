import Link from "next/link";
import { PublicGenerator } from "@/components/qr/PublicGenerator";
import { TypeIcon } from "@/components/icons";
import { TYPES } from "@/lib/qr/types";
import { renderSvg, type Design } from "@/lib/qr/render";
import { BRAND } from "@/lib/brand";
import { Faq } from "@/components/site/Faq";

const GALLERY: { label: string; d: Partial<Design> }[] = [
  { label: "Café menu", d: { pattern: "liquid", corner: "round", fg: "#3b1fd1", fg2: "#8b2fc9", frame: "bottom", frameText: "SEE THE MENU" } },
  { label: "Guest Wi-Fi", d: { pattern: "dots", corner: "circle", fg: "#0b3d91", frame: "top", frameText: "JOIN WI-FI" } },
  { label: "Business card", d: { pattern: "soft", corner: "soft", fg: "#16131f", eyeColor: "#c2283a" } },
  { label: "Retail shelf", d: { pattern: "leaf", corner: "leaf", fg: "#0f5132", bg: "#f3faf5", frame: "outline", frameText: "SHOP THIS" } },
  { label: "Event badge", d: { pattern: "diamond", corner: "target", fg: "#9a2a12", fg2: "#b45309", bg: "#fffaf3" } },
  { label: "Packaging", d: { pattern: "square", corner: "square", fg: "#16131f", frame: "bottom", frameText: "HOW TO USE" } },
];

const DIFF = [
  ["Change it after it's printed", "Editable codes point at a short link you own. Move it to a new page any time; the sticker on the table stays."],
  ["Designs that still scan", "Every style is checked against phone decoders, and we stop you from saving colours a camera can't read."],
  ["Straight to the destination", "One hop, no ads, no countdown pages. Your customers land where you sent them."],
  ["Scan counts without spying", "See when, on what device and roughly where. We never store IP addresses."],
];

const STEPS = [
  ["Pick what it opens", "A link, Wi-Fi, WhatsApp chat, contact card, map pin and more."],
  ["Make it yours", "Colours, gradients, dot and corner shapes, a label frame and your logo."],
  ["Download", "SVG for print, PNG up to 4096px for screens."],
  ["Update whenever", "Change an editable code's destination; the next scan follows."],
  ["Watch the scans", "Daily scans, devices and your busiest codes."],
];

const USES = ["Restaurant menus", "Business cards", "Flyers and posters", "Product packaging", "Events and tickets", "Shop windows", "Property signs", "Classrooms", "Hotels and rentals"];

export default function Home() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-40 h-[480px] bg-[radial-gradient(60%_60%_at_50%_0%,#e6e0ff,transparent)]" />
        <div className="relative mx-auto max-w-6xl px-5 pb-16 pt-14 md:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <p className="chip mb-5 bg-accent-soft text-accent">Free forever plan · no credit card</p>
            <h1 className="text-4xl font-extrabold tracking-tight text-balance md:text-6xl">QR codes you can <span className="text-accent">change after printing</span></h1>
            <p className="mx-auto mt-5 max-w-2xl text-lg text-muted text-pretty">Make a code for a link, Wi-Fi, WhatsApp or contact card in seconds. Add your brand, swap the destination whenever you like, and see how many people scan it.</p>
            <ul className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-semibold">
              {["No reprints when a link changes", "PNG and SVG files", "Private scan stats"].map((t) => (
                <li key={t} className="flex items-center gap-2"><span className="grid size-5 place-items-center rounded-full bg-success text-[11px] text-white" aria-hidden>✓</span>{t}</li>
              ))}
            </ul>
          </div>
          <div className="mx-auto mt-10 max-w-4xl"><PublicGenerator compact /></div>
        </div>
      </section>

      <section id="different" className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="text-3xl font-extrabold tracking-tight">Built for codes that live on paper</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DIFF.map(([h, p]) => (<div key={h} className="card p-5"><h3 className="font-extrabold">{h}</h3><p className="mt-2 text-sm text-muted">{p}</p></div>))}
        </div>
      </section>

      <section id="features" className="bg-surface py-16">
        <div className="mx-auto max-w-6xl px-5">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-extrabold tracking-tight">Six dot styles. Six corners. Your colours and logo.</h2>
            <p className="mt-3 text-muted">Mix them however you like. The preview is exactly what you download.</p>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {GALLERY.map((g) => (
              <figure key={g.label} className="card p-3">
                <div className="[&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: renderSvg("https://example.com/" + g.label, g.d, { size: 200 }).svg }} />
                <figcaption className="mt-2 text-center text-xs font-bold text-muted">{g.label}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section id="types" className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="text-3xl font-extrabold tracking-tight">Nine kinds of code</h2>
        <p className="mt-3 max-w-2xl text-muted">Links, WhatsApp and map pins go straight to their destination. Text, phone, SMS, email and contacts open a clean one-button page.</p>
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Object.values(TYPES).map((t) => (
            <Link key={t.type} href={`/qr/${t.slug}`} className="card group flex items-start gap-4 p-5 transition hover:border-accent">
              <span className="grid size-11 shrink-0 place-items-center rounded-md bg-accent-soft text-accent"><TypeIcon type={t.type} className="size-6" /></span>
              <span>
                <span className="flex items-center gap-2 font-extrabold">{t.label}{!t.canBeDynamic && <span className="chip bg-surface text-muted">static</span>}</span>
                <span className="mt-1 block text-sm text-muted">{t.blurb}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section id="how-it-works" className="bg-ink py-16 text-white">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="text-3xl font-extrabold tracking-tight">From idea to printed in two minutes</h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-5">
            {STEPS.map(([h, p], i) => (
              <li key={h} className="rounded-lg bg-white/5 p-5 ring-1 ring-white/10">
                <span className="grid size-8 place-items-center rounded-full bg-accent text-sm font-extrabold">{i + 1}</span>
                <h3 className="mt-3 font-extrabold">{h}</h3><p className="mt-1 text-sm text-white/70">{p}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="analytics" className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-2">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight">Know which codes earn their spot</h2>
          <ul className="mt-5 space-y-3 text-muted">
            <li><strong className="text-ink">Scans over time</strong>, in your own time zone</li>
            <li><strong className="text-ink">Phone, tablet or desktop</strong>, plus browser and OS</li>
            <li><strong className="text-ink">Country</strong>, when the network shares it</li>
            <li><strong className="text-ink">Link previews and bots</strong> counted apart, so the numbers are people</li>
          </ul>
        </div>
        <div className="card p-6" aria-label="Example analytics (illustrative)">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">Example · last 30 days</p>
          <div className="mt-4 grid grid-cols-3 gap-3">
            {[["Scans", "1,284"], ["Codes", "7"], ["On phones", "88%"]].map(([k, v]) => (<div key={k} className="rounded-md bg-surface p-3"><p className="text-xs text-muted">{k}</p><p className="text-xl font-extrabold">{v}</p></div>))}
          </div>
          <svg viewBox="0 0 300 80" className="mt-5 w-full" aria-hidden>
            <polyline fill="none" stroke="var(--color-accent)" strokeWidth="2.5" strokeLinejoin="round" points="0,62 20,58 40,60 60,48 80,52 100,40 120,44 140,30 160,36 180,26 200,30 220,18 240,24 260,14 280,20 300,10" />
          </svg>
        </div>
      </section>

      <section className="bg-surface py-16">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="text-3xl font-extrabold tracking-tight">Where people use {BRAND.name}</h2>
          <div className="mt-6 flex flex-wrap gap-2">{USES.map((u) => <span key={u} className="rounded-full border border-border bg-bg px-4 py-2 text-sm font-semibold">{u}</span>)}</div>
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-3xl px-5 py-16">
        <h2 className="text-3xl font-extrabold tracking-tight">Questions</h2>
        <Faq />
      </section>

      <section className="mx-auto max-w-6xl px-5">
        <div className="rounded-lg bg-accent px-6 py-12 text-center text-on-accent">
          <h2 className="text-3xl font-extrabold tracking-tight">Print once. Change it forever.</h2>
          <p className="mx-auto mt-3 max-w-xl text-white/85">Start with three editable codes and unlimited static ones, free.</p>
          <Link href="/login?next=/dashboard/new" className="btn-lg btn mt-6 bg-white text-accent hover:bg-white/90">Create your first code</Link>
        </div>
      </section>
    </>
  );
}
