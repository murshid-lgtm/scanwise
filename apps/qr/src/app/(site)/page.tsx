import Link from "next/link";
import { PLANS } from "@core/lib/plans";
import { Faq } from "@/components/site/Faq";
import { HomeHero } from "@/components/motion/HomeHero";
import { PinnedDemo } from "@/components/motion/PinnedDemo";
import { StyleMixer } from "@/components/motion/StyleMixer";
import { TypeGrid } from "@/components/motion/TypeGrid";
import { StatsPreview } from "@/components/motion/StatsPreview";
import { Reveal } from "@/components/motion/Reveal";
import { Magnetic } from "@/components/motion/Magnetic";
import { QrField } from "@/components/site/QrField";
import { SmartFan } from "@/components/site/SmartFan";
import { PlanCards } from "@/components/site/PlanCards";
import { TablewiseMark } from "@core/components/Logos";
import { menuUrl } from "@core/lib/apps";
import { BRAND } from "@core/lib/brand";

const STATIC_POINTS = ["What you type is stored in the image", "Works forever, even without us", "Can't be changed once printed", "Free and unlimited, no account"];
const EDITABLE_POINTS = ["Points to a short link you control", "Change where it goes any time", "Pause it, or switch it back on", `See scans by day, device and country`];

export default function Home() {
  return (
    <>
      <HomeHero />

      <section className="wrap py-28">
        <Reveal className="max-w-2xl">
          <h2 className="display text-[clamp(40px,5.5vw,72px)]">Two kinds of code. Pick per print run.</h2>
          <p className="mt-5 text-lg text-muted">They scan exactly the same. The difference is whether you can change your mind later.</p>
        </Reveal>
        <div className="mt-12 grid gap-4 md:grid-cols-2">
          <Reveal className="card-soft relative overflow-hidden rounded-xl border border-border p-8 sm:p-10">
            <QrField corner="tr" cols={16} rows={10} seed={9} className="w-1/2 text-ink/[.06]" />
            <h3 className="display-sm relative text-3xl">Static</h3>
            <p className="relative mt-2 text-muted">For things that never change, like your Wi-Fi password or a product manual.</p>
            <ul className="relative mt-8 space-y-3">{STATIC_POINTS.map((p) => <li key={p} className="flex gap-3"><span aria-hidden className="mt-2 size-2 shrink-0 rounded-full bg-ink/30" />{p}</li>)}</ul>
          </Reveal>
          <Reveal delay={0.1} className="ink-sheen relative overflow-hidden rounded-xl p-8 text-white sm:p-10">
            <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-accent/30 blur-3xl" />
            <div className="relative flex items-center justify-between gap-3">
              <h3 className="display-sm text-3xl">Editable</h3>
              <span className="chip bg-accent text-ink">{PLANS.free.dynamic} free</span>
            </div>
            <p className="relative mt-2 text-white/65">For menus, campaigns and anything with a link that might move.</p>
            <ul className="relative mt-8 space-y-3">{EDITABLE_POINTS.map((p) => <li key={p} className="flex gap-3"><span aria-hidden className="mt-2 size-2 shrink-0 rounded-full bg-accent" />{p}</li>)}</ul>
          </Reveal>
        </div>
      </section>

      <PinnedDemo />

      <section id="styles" className="scroll-mt-24 pt-28">
        <Reveal className="wrap mb-12">
          <h2 className="display max-w-[14ch] text-[clamp(40px,5.5vw,72px)]">Make it look like it belongs on your table.</h2>
          <p className="mt-5 max-w-[52ch] text-lg text-muted">Click through the options. This is the real design engine, and every combination is checked to make sure phones can still read it.</p>
        </Reveal>
        <Reveal className="mx-auto max-w-[1400px] px-3 sm:px-4"><StyleMixer /></Reveal>
      </section>

      <section id="types" className="wrap scroll-mt-24 pt-28">
        <Reveal>
          <h2 className="display max-w-[16ch] text-[clamp(40px,5.5vw,72px)]">Nine things a code can open.</h2>
          <p className="mt-5 max-w-[56ch] text-lg text-muted">Links, WhatsApp and maps open straight away. Phone numbers, texts, emails and contact cards open a small page with one button, so nothing happens without a tap.</p>
        </Reveal>
        <TypeGrid />
      </section>

      <section className="relative mt-28 py-24">
        <QrField corner="bl" seed={41} className="w-[32%] max-w-[460px] text-ink/[.05]" />
        <div className="wrap relative grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <Reveal>
          <h2 className="display text-[clamp(40px,5.5vw,72px)]">Know which poster is working.</h2>
          <p className="mt-5 max-w-[46ch] text-lg text-muted">Every editable code counts its scans: when, on what kind of device, and from which country if the network says so. Link previews from chat apps are counted separately, so the numbers are people.</p>
          <p className="mt-6 max-w-[46ch] rounded-lg border border-border bg-white/80 p-5 text-[15px] backdrop-blur">We never store IP addresses, set cookies on the scanner&apos;s phone or track precise location.</p>
        </Reveal>
        <Reveal delay={0.1}><StatsPreview /></Reveal>
        </div>
      </section>

      <section id="smart" className="scroll-mt-24 bg-surface py-28">
        <div className="wrap">
          <Reveal className="max-w-3xl">
            <h2 className="display text-[clamp(40px,5.5vw,72px)]">One printed code. A different page for every scanner.</h2>
            <p className="mt-5 max-w-[58ch] text-lg text-muted">Send iPhones to the App Store and Android to Google Play, show the breakfast menu in the morning, or test two offers against each other. Rules are checked top to bottom; the code on the poster never changes.</p>
          </Reveal>
          <Reveal delay={0.1} className="mt-14"><SmartFan /></Reveal>
        </div>
      </section>

      <section id="teams" className="wrap scroll-mt-24 py-28">
        <Reveal><h2 className="display max-w-[18ch] text-[clamp(40px,5.5vw,72px)]">Built for people who print a lot.</h2></Reveal>
        <div className="mt-14 grid gap-12 lg:grid-cols-3 lg:gap-10">
          <Reveal>
            <div className="rounded-lg bg-surface p-4 font-mono text-[13px] leading-6"><p className="text-muted">menu-tables.csv</p><p>name,url</p><p>Table 1,yourbrand.com/t1</p><p>Table 2,yourbrand.com/t2</p><p className="text-muted">… 200 more</p></div>
            <h3 className="display-sm mt-6 text-2xl">Hundreds of codes from one spreadsheet</h3>
            <p className="mt-2 text-muted">Upload a CSV with a name and a link per row. Every code is editable, and they all download as one ZIP of print-ready SVGs with a list of links.</p>
          </Reveal>
          <Reveal delay={0.08}>
            <div className="flex -space-x-3">{["S", "M", "A", "R"].map((l, i) => <span key={l} className={`grid size-14 place-items-center rounded-full border-4 border-white text-lg font-semibold ${i === 0 ? "bg-accent" : "bg-ink text-white"}`}>{l}</span>)}<span className="grid size-14 place-items-center rounded-full border-4 border-white bg-surface text-sm text-muted">+</span></div>
            <h3 className="display-sm mt-6 text-2xl">Your whole team, one set of codes</h3>
            <p className="mt-2 text-muted">Invite colleagues or clients as admins, editors or viewers. Everyone signs in with their own Google account and sees the same codes and scans.</p>
          </Reveal>
          <Reveal delay={0.16}>
            <p className="display whitespace-nowrap text-[clamp(24px,2.3vw,32px)] leading-tight"><span className="rounded-md bg-accent px-1.5">go.yourbrand.com</span>/menu</p>
            <h3 className="display-sm mt-6 text-2xl">Links with your name on them</h3>
            <p className="mt-2 text-muted">Print your own short domain instead of ours. People trust a link with your brand in it, and you can switch services without reprinting.</p>
          </Reveal>
        </div>
      </section>

      <section id="pricing" className="wrap scroll-mt-24 pb-28">
        <Reveal className="mb-10">
          <h2 className="display max-w-[16ch] text-[clamp(40px,5.5vw,72px)]">Priced in riyals. 2 months free yearly.</h2>
          <p className="mt-5 max-w-[52ch] text-lg text-muted">Scans are unlimited on every plan, static codes are always free, and nothing you&apos;ve printed stops working if you cancel.</p>
        </Reveal>
        <PlanCards />
      </section>

      <section className="px-3 pb-28 sm:px-4">
        <Reveal className="ink-sheen relative mx-auto flex max-w-[1400px] flex-wrap items-center gap-8 overflow-hidden rounded-stage px-6 py-14 text-white sm:px-12">
          <TablewiseMark className="size-20 shrink-0" />
          <div className="min-w-0 flex-1 basis-80">
            <h2 className="display text-[clamp(32px,4vw,52px)]">Run a restaurant? Meet Tablewise.</h2>
            <p className="mt-3 max-w-[56ch] text-white/70">QR menu, ordering from the table, kitchen screen, POS and accounting, built on {BRAND.name} codes. Your table codes never count towards your plan.</p>
          </div>
          <a href={menuUrl()} className="btn-primary btn-lg">See Tablewise</a>
        </Reveal>
      </section>

      <section id="faq" className="wrap grid scroll-mt-24 gap-10 pt-16 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
        <Reveal className="lg:sticky lg:top-28 lg:self-start">
          <h2 className="display text-[clamp(40px,5vw,64px)]">Before you print.</h2>
          <p className="mt-5 text-lg text-muted">The questions people ask most. Something else? <a href="mailto:support@example.com" className="font-semibold text-ink underline decoration-accent decoration-[3px] underline-offset-4">Write to us</a>.</p>
        </Reveal>
        <Faq />
      </section>

      <section className="px-3 pt-28 sm:px-4">
        <Reveal className="lime-sheen relative mx-auto max-w-[1400px] overflow-hidden rounded-stage px-6 py-20 text-center sm:px-12 sm:py-28">
          <QrField corner="tl" seed={17} className="w-[34%] max-w-[440px] text-ink/[.07]" />
          <QrField corner="br" seed={19} className="w-[30%] max-w-[400px] text-ink/[.07]" />
          <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-[420px] rounded-full bg-white/40 blur-3xl" />
          <h2 className="display relative mx-auto max-w-[16ch] text-[clamp(44px,7vw,96px)]">Your next print run, sorted.</h2>
          <p className="relative mx-auto mt-6 max-w-[44ch] text-lg text-ink/75">Start with {PLANS.free.dynamic} editable codes and as many static ones as you like. Upgrade only if you need more.</p>
          <div className="relative mt-10 flex flex-wrap items-center justify-center gap-3">
            <Magnetic strength={0.35}><Link href="/login?next=/dashboard/new" className="btn-dark btn-lg">Make an editable code</Link></Magnetic>
            <Link href="/pricing" className="btn-ghost btn-lg hover:bg-white/40">See pricing</Link>
          </div>
        </Reveal>
      </section>
    </>
  );
}
