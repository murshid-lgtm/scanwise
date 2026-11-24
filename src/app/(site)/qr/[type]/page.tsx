import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { TYPES, typeBySlug } from "@/lib/qr/types";
import { PublicGenerator } from "@/components/qr/PublicGenerator";
import { Faq } from "@/components/site/Faq";
import { Reveal, SplitHeadline } from "@/components/motion/Reveal";

const GUIDE: Record<string, { steps: [string, string][]; where: string[]; faq: [string, string][] }> = {
  wifi: {
    steps: [["Copy the details from your router", "The network name and password are usually on a sticker underneath it."], ["Print it big enough to scan across a table", "About 4 cm square works for most counters and table tents."], ["Make a fresh one when the password changes", "Wi-Fi codes hold the password itself, so they can't be updated."]],
    where: ["Waiting rooms", "Airbnb welcome books", "Coworking desks", "Family visiting at home"],
    faq: [["Can anyone read my password from the code?", "Yes: the password is part of the code, so anyone holding it can see it. Put a guest network on it, not the one your work devices use."], ["Which phones can join with it?", "Current iPhones and Android phones join straight from the camera. Some older Androids need the Google Lens or a scanner app."], ["My network doesn't show its name. Will it work?", "Tick “Hidden network” so the phone knows to look for it."]],
  },
};
const fallback = (label: string) => ({
  steps: [["Type what it should open", `Everything a ${label.toLowerCase()} code needs, in one short form.`], ["Grab the file", "SVG stays sharp in print; PNG suits slides and websites."], ["Scan it yourself first", "Thirty seconds with your own phone saves a reprint."]] as [string, string][],
  where: ["Shop counters", "Leaflets", "Invoices and receipts", "Vehicle signage"],
  faq: [["Can I change it later?", "Codes made on this page are static. Sign up free to make an editable version you can change after printing."], ["Is it really free?", "Yes. Static codes are free and unlimited, with no watermark."]] as [string, string][],
});

export function generateStaticParams() { return Object.values(TYPES).map((t) => ({ type: t.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ type: string }> }): Promise<Metadata> {
  const t = typeBySlug((await params).type);
  return t ? { title: `Free ${t.label} QR code generator`, description: `${t.blurb} Make a ${t.label.toLowerCase()} QR code free, no sign-up, PNG and SVG.` } : {};
}

export default async function TypePage({ params }: { params: Promise<{ type: string }> }) {
  const t = typeBySlug((await params).type);
  if (!t) notFound();
  const g = GUIDE[t.type] ?? fallback(t.label);
  return (
    <div className="mx-auto max-w-6xl px-5 pb-14 pt-32">
      <SplitHeadline text={`${t.label} QR code generator`} className="display max-w-[18ch] text-4xl md:text-5xl" />
      <p className="mt-4 max-w-[52ch] text-lg text-muted">{t.blurb} Free, no sign-up, no watermark.</p>
      <Reveal delay={0.25} className="mt-10 rounded-stage bg-accent p-3 sm:p-6"><div className="rounded-xl bg-white p-5 sm:p-8"><PublicGenerator fixedType={t.type} /></div></Reveal>
      <Reveal className="mt-20 grid gap-10 md:grid-cols-2">
        <section><h2 className="display-sm text-2xl">How to make one</h2>
          <ol className="mt-4 space-y-4">{g.steps.map(([h, p], i) => <li key={h} className="grid grid-cols-[2.5rem_1fr] items-start"><span className="grid size-8 place-items-center rounded-full bg-accent text-sm font-semibold">{i + 1}</span><span><strong className="font-semibold">{h}</strong><br /><span className="text-muted">{p}</span></span></li>)}</ol>
        </section>
        <section><h2 className="display-sm text-2xl">Where it works well</h2>
          <ul className="mt-4 flex flex-wrap gap-2">{g.where.map((w) => <li key={w} className="rounded-full bg-surface px-4 py-2 text-[15px]">{w}</li>)}</ul>
        </section>
      </Reveal>
      <section className="mt-20 max-w-3xl"><h2 className="display-sm mb-6 text-3xl">Questions</h2><Faq items={g.faq} /></section>
      <section className="mt-16"><h2 className="display-sm text-xl">Other generators</h2>
        <div className="mt-4 flex flex-wrap gap-2">{Object.values(TYPES).filter((o) => o.type !== t.type).map((o) => <Link key={o.type} href={`/qr/${o.slug}`} className="text-sm underline decoration-ink/30 underline-offset-4 hover:text-accent-ink hover:decoration-accent-ink">{o.label}</Link>)}</div>
      </section>
    </div>
  );
}
