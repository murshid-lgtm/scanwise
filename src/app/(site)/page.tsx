import Link from "next/link";
import { PublicGenerator } from "@/components/qr/PublicGenerator";
import { TYPES } from "@/lib/qr/types";
import { renderSvg, PATTERN_LABELS, CORNER_LABELS, type Design } from "@/lib/qr/render";
import { PLANS } from "@/lib/plans";
import { Faq } from "@/components/site/Faq";

// Real renders from the same engine as the editor. Each caption is the exact setting used.
const SPECIMENS: { use: string; d: Partial<Design> }[] = [
  { use: "Café table tent", d: { pattern: "liquid", corner: "round", fg: "#151310", frame: "bottom", frameText: "SCAN FOR THE MENU" } },
  { use: "Guest Wi-Fi card", d: { pattern: "dots", corner: "circle", fg: "#123a6b" } },
  { use: "Business card", d: { pattern: "soft", corner: "soft", fg: "#151310", eyeColor: "#b8320d" } },
  { use: "Shelf label", d: { pattern: "leaf", corner: "leaf", fg: "#1d4a2e", frame: "top", frameText: "HOW TO USE" } },
  { use: "Event badge", d: { pattern: "diamond", corner: "target", fg: "#5a1f63", fg2: "#b8320d" } },
  { use: "Packaging insert", d: { pattern: "square", corner: "square", fg: "#151310" } },
];

const COMPARE: [string, string, string][] = [
  ["Where the content lives", "Inside the printed image", "On a short link we host"],
  ["Change it after printing", "No", "Yes, any time"],
  ["Scan counts", "No", "Yes, without storing IP addresses"],
  ["Logo, colours and frame", "With an account", "Yes"],
  ["Keeps working if you cancel", "Always — it needs nothing from us", "Yes, on every plan"],
  ["Price", "Free, unlimited", `${PLANS.free.dynamic} free, then from $${PLANS.pro.monthly}/month`],
];

export default function Home() {
  return (
    <>
      <section className="mx-auto max-w-6xl px-5 pb-20 pt-14 md:pt-20">
        <h1 className="display max-w-[15ch] text-[44px] sm:text-6xl md:text-[76px]">
          Print it once. Point it <span className="text-accent">anywhere</span> later.
        </h1>
        <p className="mt-6 max-w-[52ch] text-lg text-muted">
          QR codes for menus, flyers, packaging and business cards. Change where an editable code goes after it&apos;s printed, and see how often it&apos;s scanned.
        </p>
        <div className="mt-14 border-t border-ink pt-8">
          <PublicGenerator />
        </div>
      </section>

      <section className="border-y border-ink/15 bg-panel">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <div className="grid gap-10 md:grid-cols-[1fr_1.6fr]">
            <div>
              <h2 className="display-sm text-3xl md:text-4xl">Static or editable?</h2>
              <p className="mt-4 max-w-[38ch] text-muted">
                Both scan the same. The difference shows up the day your menu moves, your number changes or a campaign ends.
              </p>
            </div>
            <table className="w-full border-collapse text-left text-[15px]">
              <caption className="sr-only">Static and editable codes compared</caption>
              <thead>
                <tr className="border-b border-ink">
                  <th scope="col" className="w-[38%] pb-3 font-normal"><span className="sr-only">Feature</span></th>
                  <th scope="col" className="pb-3 font-semibold">Static</th>
                  <th scope="col" className="pb-3 font-semibold text-accent">Editable</th>
                </tr>
              </thead>
              <tbody>
                {COMPARE.map(([k, a, b]) => (
                  <tr key={k} className="border-b border-ink/15 align-top">
                    <th scope="row" className="py-3 pr-4 font-normal text-muted">{k}</th>
                    <td className="py-3 pr-4">{a}</td>
                    <td className="py-3">{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section id="styles" className="mx-auto max-w-6xl px-5 py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="display-sm max-w-[20ch] text-3xl md:text-4xl">Styled to match what it&apos;s printed on</h2>
          <p className="max-w-[44ch] text-muted">Six dot shapes, six corner shapes, your colours, a label and your logo. Every combination is tested against phone decoders before it ships.</p>
        </div>
        <ul className="mt-10 grid grid-cols-2 border-l border-t border-ink/15 md:grid-cols-3">
          {SPECIMENS.map((s) => (
            <li key={s.use} className="border-b border-r border-ink/15 p-6 md:p-8">
              <div className="mx-auto w-full max-w-[180px] [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: renderSvg("https://scan.example/" + s.use, s.d, { size: 180 }).svg }} />
              <p className="mt-5 text-sm font-semibold">{s.use}</p>
              <p className="spec mt-1">{PATTERN_LABELS[s.d.pattern!]} dots · {CORNER_LABELS[s.d.corner!]} corners{s.d.frame && s.d.frame !== "none" ? " · label" : ""}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="types" className="mx-auto max-w-6xl px-5 py-12">
        <h2 className="display-sm text-3xl md:text-4xl">What a code can open</h2>
        <ol className="mt-8 border-t border-ink">
          {Object.values(TYPES).map((t, i) => (
            <li key={t.type} className="border-b border-ink/15">
              <Link href={`/qr/${t.slug}`} className="group grid grid-cols-[2.5rem_1fr_auto] items-baseline gap-x-4 py-4 sm:grid-cols-[2.5rem_12rem_1fr_auto]">
                <span className="spec col-start-1 row-start-1">{String(i + 1).padStart(2, "0")}</span>
                <span className="col-start-2 row-start-1 font-semibold group-hover:text-accent">{t.label}</span>
                <span className="col-start-2 row-start-2 text-sm text-muted sm:col-start-3 sm:row-start-1">{t.blurb}{!t.canBeDynamic && " Static only."}</span>
                <span aria-hidden className="col-start-3 row-start-1 text-muted transition-transform group-hover:translate-x-1 group-hover:text-accent sm:col-start-4">→</span>
              </Link>
            </li>
          ))}
        </ol>
        <p className="mt-4 max-w-[70ch] text-sm text-muted">Links, WhatsApp and map pins open directly. Text, phone, SMS, email and contact codes open a small page with one button, so nothing is dialled or sent without a tap.</p>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="grid gap-12 md:grid-cols-[1fr_1fr_1fr]">
          <div>
            <h2 className="display-sm text-3xl md:text-4xl">Scan counts without the tracking</h2>
            <p className="mt-4 text-muted">Enough to know whether the poster by the door is working.</p>
          </div>
          <div>
            <h3 className="border-b border-ink pb-2 font-semibold">Recorded for each scan</h3>
            <ul className="mt-2 divide-y divide-ink/15 text-[15px]">
              {["Date and time, in your time zone", "Phone, tablet or computer", "Browser and operating system", "Country, when the network reports it"].map((x) => <li key={x} className="py-2.5">{x}</li>)}
            </ul>
          </div>
          <div>
            <h3 className="border-b border-ink pb-2 font-semibold">Never recorded</h3>
            <ul className="mt-2 divide-y divide-ink/15 text-[15px] text-muted">
              {["IP addresses", "Precise location", "Cookies on the scanner's phone", "Link-preview bots in your totals"].map((x) => <li key={x} className="py-2.5">{x}</li>)}
            </ul>
          </div>
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-6xl px-5 py-12">
        <h2 className="display-sm text-3xl md:text-4xl">Questions people ask before printing</h2>
        <Faq />
      </section>

      <section className="mx-auto max-w-6xl px-5 pt-16">
        <div className="flex flex-wrap items-center justify-between gap-6 border-t border-ink pt-10">
          <p className="display-sm max-w-[24ch] text-2xl md:text-3xl">Your first {PLANS.free.dynamic} editable codes are free.</p>
          <Link href="/login?next=/dashboard/new" className="btn-primary btn-lg">Create an editable code</Link>
        </div>
      </section>
    </>
  );
}
