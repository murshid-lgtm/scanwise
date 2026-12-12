import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, dailyCloses } from "@/db";
import { requireOwnedRestaurant } from "@/lib/restaurant/access";
import { pendingCloseTotals } from "@/lib/restaurant/reports";
import { fmt } from "@/lib/restaurant/money";

export default async function Closes({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { restaurant: r } = await requireOwnedRestaurant(rid);
  const list = await db.select().from(dailyCloses).where(eq(dailyCloses.restaurantId, rid)).orderBy(desc(dailyCloses.number)).limit(120);
  const p = await pendingCloseTotals(r);
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-5 ring-1 ring-border">
        <div><p className="font-semibold">Since the last close</p><p className="text-sm text-muted">{p.totals.tabs} bills · net {fmt(p.totals.net)} · cash expected {fmt(p.cash)}</p></div>
        <Link href={`/venue/${rid}/close`} className="btn-primary">Close the day</Link>
      </div>
      <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-border">
        <table className="w-full text-sm">
          <thead className="text-left text-muted"><tr className="border-b border-border">{["Z #", "Business day", "Bills", "Net sales", "Total", "Cash expected", "Counted", "Over / short", "By"].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-border">
            {list.map((c) => {
              const v = c.cashCounted - c.floatAmount - c.cashExpected;
              return (
                <tr key={c.id} className="hover:bg-surface">
                  <td className="px-4 py-3"><Link href={`/dashboard/restaurants/${rid}/closes/${c.id}`} className="font-semibold underline">{c.number}</Link></td>
                  <td className="px-4 py-3">{c.businessDate}</td><td className="px-4 py-3">{c.totals.tabs}</td>
                  <td className="px-4 py-3 tabular-nums">{fmt(c.totals.net)}</td><td className="px-4 py-3 tabular-nums">{fmt(c.totals.total)}</td>
                  <td className="px-4 py-3 tabular-nums">{fmt(c.cashExpected)}</td><td className="px-4 py-3 tabular-nums">{fmt(c.cashCounted - c.floatAmount)}</td>
                  <td className={`px-4 py-3 tabular-nums ${v === 0 ? "text-success" : "text-danger"}`}>{v === 0 ? "—" : `${v > 0 ? "+" : "−"}${fmt(Math.abs(v))}`}</td>
                  <td className="px-4 py-3 text-muted">{c.closedBy}</td>
                </tr>
              );
            })}
            {list.length === 0 && <tr><td colSpan={9} className="px-4 py-8 text-center text-muted">No days closed yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
