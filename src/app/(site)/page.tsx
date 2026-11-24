import Link from "next/link";
import { PublicGenerator } from "@/components/qr/PublicGenerator";
import { renderSvg, PATTERN_LABELS, CORNER_LABELS, type Design } from "@/lib/qr/render";
import { PLANS } from "@/lib/plans";
import { Faq } from "@/components/site/Faq";
import { HomeHero } from "@/components/motion/HomeHero";
import { PinnedDemo } from "@/components/motion/PinnedDemo";
import { Marquee } from "@/components/motion/Marquee";
import { TypeIndex } from "@/components/motion/TypeIndex";
import { Reveal, Stagger } from "@/components/motion/Reveal";
import { StaggerItem } from "@/components/motion/StaggerItem";
import { Tilt } from "@/components/motion/Tilt";
import { StrikeList } from "@/components/motion/StrikeList";
import { Magnetic } from "@/components/motion/Magnetic";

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
      <HomeHero />

      <section id="make" className="relative z-10 mx-auto max-w-6xl scroll-mt-24 px-5">
        <Reveal className="border-t-4 border-ink bg-panel p-5 shadow-[0_30px_60px_-30px_rgba(21,19,16,.35)] sm:p-8">
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="display-sm text-2xl">Make one now</h2>
            <p className="spec">No account · static · PNG or SVG</p>
          </div>
          <PublicGenerator />
        </Reveal>
      </section>

      <div className="mt-24 -rotate-1 bg-accent text-on-accent">
        <Marquee items={["Menus", "Flyers", "Packaging", "Business cards", "Posters", "Shelf labels", "Wi-Fi cards", "Event badges"]} />
      </div>

      <div className="mt-24"><PinnedDemo /></div>

      <section className="mx-auto max-w-6xl px-5 py-28">
        <div className="grid gap-10 md:grid-cols-[1fr_1.6fr]">
          <Reveal>
            <h2 className="display text-4xl md:text-5xl">Static or editable?</h2>
            <p className="mt-5 max-w-[38ch] text-muted">Both scan the same. The difference shows up the day your menu moves, your number changes or a campaign ends.</p>
          </Reveal>
          <Reveal delay={0.1}>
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
                  <tr key={k} className="border-b border-ink/15 align-top transition-colors hover:bg-panel">
                    <th scope="row" className="py-3.5 pr-4 font-normal text-muted">{k}</th>
                    <td className="py-3.5 pr-4">{a}</td>
                    <td className="py-3.5">{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Reveal>
        </div>
      </section>

      <section id="styles" className="scroll-mt-24 bg-surface py-28">
        <div className="mx-auto max-w-6xl px-5">
          <Reveal className="flex flex-wrap items-end justify-between gap-6">
            <h2 className="display max-w-[16ch] text-4xl md:text-5xl">Styled to match what it&apos;s printed on</h2>
            <p className="max-w-[40ch] text-muted">Six dot shapes, six corner shapes, your colours, a label and your logo. Every combination is tested against phone decoders before it ships.</p>
          </Reveal>
          <Stagger as="ul" className="mt-14 grid grid-cols-2 gap-5 md:grid-cols-3 md:gap-8">
            {SPECIMENS.map((s, i) => (
              <StaggerItem key={s.use} as="li" className={i % 3 === 1 ? "md:translate-y-10" : ""}>
                <Tilt>
                  <div className="bg-[#fbf9f4] p-5 sm:p-7">
                    <div className="mx-auto w-full max-w-[200px] [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: renderSvg("https://scan.example/" + s.use, s.d, { size: 200 }).svg }} />
                    <div className="mt-5 border-t border-ink/15 pt-3">
                      <p className="text-sm font-semibold">{s.use}</p>
                      <p className="spec mt-1">{PATTERN_LABELS[s.d.pattern!]} dots · {CORNER_LABELS[s.d.corner!]} corners</p>
                    </div>
                  </div>
                </Tilt>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      <section id="types" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-28">
        <Reveal><h2 className="display text-4xl md:text-5xl">What a code can open</h2></Reveal>
        <TypeIndex />
        <p className="mt-5 max-w-[70ch] text-sm text-muted">Links, WhatsApp and map pins open directly. Text, phone, SMS, email and contact codes open a small page with one button, so nothing is dialled or sent without a tap.</p>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-28">
        <div className="grid gap-12 md:grid-cols-3">
          <Reveal>
            <h2 className="display text-4xl md:text-5xl">Scan counts, not tracking</h2>
            <p className="mt-5 text-muted">Enough to know whether the poster by the door is working.</p>
          </Reveal>
          <Reveal delay={0.1}>
            <h3 className="border-b border-ink pb-2 font-semibold">Recorded for each scan</h3>
            <ul className="mt-2 divide-y divide-ink/15 text-[15px]">
              {["Date and time, in your time zone", "Phone, tablet or computer", "Browser and operating system", "Country, when the network reports it"].map((x) => <li key={x} className="py-2.5">{x}</li>)}
            </ul>
          </Reveal>
          <Reveal delay={0.2}>
            <h3 className="border-b border-ink pb-2 font-semibold">Never recorded</h3>
            <StrikeList items={["IP addresses", "Precise location", "Cookies on the scanner's phone", "Link-preview bots in your totals"]} />
          </Reveal>
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-4xl scroll-mt-24 px-5 pb-28">
        <Reveal><h2 className="display text-4xl md:text-5xl">Questions people ask before printing</h2></Reveal>
        <Faq />
      </section>

      <section className="px-3">
        <Reveal className="mx-auto max-w-6xl overflow-hidden bg-accent px-6 py-16 text-on-accent sm:px-12 sm:py-24">
          <p className="display max-w-[14ch] text-[clamp(40px,7vw,88px)]">Your first {PLANS.free.dynamic} editable codes are free.</p>
          <div className="mt-10 flex flex-wrap items-center gap-6">
            <Magnetic strength={0.4}><Link href="/login?next=/dashboard/new" className="btn btn-lg bg-bg text-ink hover:bg-white">Create an editable code</Link></Magnetic>
            <Link href="/pricing" className="text-on-accent/85 underline decoration-on-accent/40 underline-offset-4 hover:decoration-on-accent">See pricing</Link>
          </div>
        </Reveal>
      </section>
    </>
  );
}
