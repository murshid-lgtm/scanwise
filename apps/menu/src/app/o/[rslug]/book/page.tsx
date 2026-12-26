import { notFound } from "next/navigation";
import { restaurantBySlug } from "@/lib/restaurant/public";
import { onlineOf } from "@/lib/restaurant/online";
import { businessDate } from "@/lib/restaurant/time";
import { BookingForm } from "@/components/online/BookingForm";

export async function generateMetadata({ params }: { params: Promise<{ rslug: string }> }) {
  const r = await restaurantBySlug((await params).rslug);
  return { title: r ? `Book a table at ${r.name}` : "Book a table" };
}

export default async function Book({ params }: { params: Promise<{ rslug: string }> }) {
  const r = await restaurantBySlug((await params).rslug);
  if (!r) notFound();
  const s = onlineOf(r);
  if (!s.reservations) notFound();
  return (
    <main className="mx-auto min-h-dvh max-w-xl bg-surface p-4">
      <div className="rounded-xl bg-white p-6 shadow-card">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {r.logo ? <img src={r.logo} alt="" className="size-12 rounded-xl object-cover" /> : <span className="grid size-12 place-items-center rounded-xl text-xl font-bold" style={{ background: r.brandColor }}>{r.name.slice(0, 1)}</span>}
          <div><p className="text-sm text-muted">{r.name}</p><h1 className="display-sm text-3xl">Book a table</h1></div>
        </div>
        <p className="mt-3 text-sm text-muted">We take bookings {s.openFrom}–{s.openTo}, for up to {s.maxParty} people. The restaurant confirms your booking; keep this page to check.</p>
        <BookingForm slug={r.slug} today={businessDate(r.timezone)} maxParty={s.maxParty} from={s.openFrom} to={s.openTo} />
        {s.ordering && <a href={`/o/${r.slug}`} className="btn-ghost mt-3 w-full">Order for pickup or delivery instead</a>}
      </div>
    </main>
  );
}
