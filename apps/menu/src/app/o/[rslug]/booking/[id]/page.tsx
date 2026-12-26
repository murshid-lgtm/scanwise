import { notFound } from "next/navigation";
import { timingSafeEqual } from "crypto";
import { eq } from "drizzle-orm";
import { db, reservations } from "@core/db";
import { restaurantBySlug } from "@/lib/restaurant/public";
import { BOOKING_STATUS } from "@/lib/restaurant/online";

export const metadata = { title: "Your booking", robots: { index: false } };
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export default async function Booking({ params, searchParams }: { params: Promise<{ rslug: string; id: string }>; searchParams: Promise<{ k?: string }> }) {
  const { rslug, id } = await params;
  const { k } = await searchParams;
  const r = await restaurantBySlug(rslug);
  if (!r || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [b] = await db.select().from(reservations).where(eq(reservations.id, id));
  if (!b || b.restaurantId !== r.id || !k || !same(k, b.guestKey)) notFound();
  const when = b.at.toLocaleString("en-GB", { timeZone: r.timezone, weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  const ok = b.status === "confirmed" || b.status === "seated";
  return (
    <main className="grid min-h-dvh place-items-center bg-surface p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-6 text-center shadow-pop">
        <div className={`mx-auto grid size-16 place-items-center rounded-full text-3xl ${ok ? "bg-accent" : b.status === "requested" ? "bg-surface" : "bg-[#fde8e8]"}`} aria-hidden>{ok ? "✓" : b.status === "requested" ? "…" : "!"}</div>
        <p className="mt-4 text-sm text-muted">{r.name}</p>
        <h1 className="display-sm mt-1 text-3xl">Table for {b.partySize}</h1>
        <p className="mt-2 font-semibold">{when}</p>
        <p className={`mt-4 rounded-lg p-3 text-sm ${ok ? "bg-accent-soft text-accent-ink" : "bg-surface text-muted"}`}>{BOOKING_STATUS[b.status] ?? b.status}</p>
        {b.status === "requested" && <p className="mt-3 text-sm text-muted">Keep this page: it updates when {r.name} confirms. They may also call you on {b.phone}.</p>}
        {r.phone && <a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`} className="btn-secondary mt-5 w-full">Call to change or cancel</a>}
      </div>
    </main>
  );
}
