import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, dailyCloses } from "@/db";
import { requireOwnedRestaurant } from "@/lib/restaurant/access";
import { ZReport } from "@/components/rest/ZReport";
import { PrintButton } from "@/components/rest/ui";

export default async function CloseDetail({ params }: { params: Promise<{ rid: string; cid: string }> }) {
  const { rid, cid } = await params;
  const { restaurant: r } = await requireOwnedRestaurant(rid);
  const [c] = /^[0-9a-f-]{36}$/i.test(cid) ? await db.select().from(dailyCloses).where(and(eq(dailyCloses.id, cid), eq(dailyCloses.restaurantId, rid))) : [];
  if (!c) notFound();
  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-4 flex items-center justify-between print:hidden"><Link href={`/dashboard/restaurants/${rid}/closes`} className="text-sm text-muted">← All closes</Link><PrintButton label="Print Z report" /></div>
      <div className="rounded-xl bg-white p-6 ring-1 ring-border print:ring-0">
        <p className="text-sm text-muted">{r.name}</p>
        <h2 className="display-sm text-3xl">Z report #{c.number}</h2>
        <p className="mb-4 text-sm text-muted">Business day {c.businessDate} · closed {c.toAt.toLocaleString("en-GB", { timeZone: r.timezone, dateStyle: "medium", timeStyle: "short" })} by {c.closedBy}</p>
        <ZReport t={c.totals} cashExpected={c.cashExpected} cashCounted={c.cashCounted} float={c.floatAmount} />
        {c.note && <p className="mt-4 rounded-lg bg-surface p-3 text-sm">{c.note}</p>}
      </div>
    </div>
  );
}
