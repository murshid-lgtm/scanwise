import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { TYPES, typeBySlug } from "@/lib/qr/types";
import { PublicGenerator } from "@/components/qr/PublicGenerator";
import { TypeIcon } from "@/components/icons";
import { Faq } from "@/components/site/Faq";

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
    <div className="mx-auto max-w-5xl px-5 py-12">
      <div className="flex items-center gap-3 text-accent"><TypeIcon type={t.type} className="size-8" /><span className="text-sm font-extrabold uppercase tracking-wider">{t.label}</span></div>
      <h1 className="mt-3 text-4xl font-extrabold tracking-tight">Free {t.label.toLowerCase()} QR code generator</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">{t.blurb} No sign-up, no watermark, works on any phone camera.</p>
      <div className="mt-8"><PublicGenerator fixedType={t.type} /></div>
      <div className="mt-14 grid gap-10 md:grid-cols-2">
        <section><h2 className="text-2xl font-extrabold">How to make one</h2>
          <ol className="mt-4 space-y-4">{g.steps.map(([h, p], i) => <li key={h} className="flex gap-3"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent-soft text-sm font-extrabold text-accent">{i + 1}</span><span><strong>{h}</strong><br /><span className="text-muted">{p}</span></span></li>)}</ol>
        </section>
        <section><h2 className="text-2xl font-extrabold">Where it works well</h2>
          <ul className="mt-4 grid grid-cols-2 gap-2">{g.where.map((w) => <li key={w} className="rounded-md bg-surface px-3 py-2 text-sm font-semibold">{w}</li>)}</ul>
        </section>
      </div>
      <section className="mt-14"><h2 className="text-2xl font-extrabold">Questions</h2><Faq items={g.faq} /></section>
      <section className="mt-14"><h2 className="text-xl font-extrabold">Other generators</h2>
        <div className="mt-4 flex flex-wrap gap-2">{Object.values(TYPES).filter((o) => o.type !== t.type).map((o) => <Link key={o.type} href={`/qr/${o.slug}`} className="rounded-full border border-border px-3 py-1.5 text-sm font-semibold hover:border-accent">{o.label}</Link>)}</div>
      </section>
    </div>
  );
}
