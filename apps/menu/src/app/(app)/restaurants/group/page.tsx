import Link from "next/link";
import { requireUser } from "@core/lib/codes";
import { PageHeader } from "@core/components/PageHeader";
import { groupReport } from "@/lib/restaurant/branches";
import { fmt } from "@/lib/restaurant/money";

export const metadata = { title: "Group report" };

const change = (a: number, b: number) => (b ? ((a - b) / b) * 100 : null);

export default async function Group({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const u = await requireUser();
  const sp = await searchParams;
  const days = [1, 7, 30, 90].includes(Number(sp.days)) ? Number(sp.days) : 30;
  const g = await groupReport(u.id, days);
  const max = Math.max(1, ...g.rows.map((x) => x.net));
  const d = change(g.totals.net, g.prev.net);
  return (
    <div className="space-y-6">
      <Link href="/restaurants" className="inline-flex text-sm font-medium text-muted hover:text-ink">← Restaurants</Link>
      <PageHeader title="Group report" subtitle="Every branch side by side, from closed bills." />
      <div className="flex flex-wrap gap-2">{[[1, "Last 24 hours"], [7, "7 days"], [30, "30 days"], [90, "90 days"]].map(([v, l]) => <Link key={v} href={`?days=${v}`} className={v === days ? "btn-dark btn-sm" : "btn-secondary btn-sm"}>{l}</Link>)}</div>
      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-ink p-5 text-white"><p className="text-sm text-white/60">Net sales, all branches</p><p className="display mt-1 text-5xl">{fmt(g.totals.net)}</p>{d !== null && <p className={`mt-1 text-sm font-semibold ${d >= 0 ? "text-accent" : "text-[#ff9b9b]"}`}>{d >= 0 ? "▲" : "▼"} {Math.abs(d).toFixed(0)}% vs previous {days} days</p>}</div>
        <div className="rounded-xl bg-white p-5 ring-1 ring-border"><p className="text-sm text-muted">Bills</p><p className="display mt-1 text-5xl">{g.totals.bills.toLocaleString("en")}</p></div>
        <div className="rounded-xl bg-white p-5 ring-1 ring-border"><p className="text-sm text-muted">Average bill</p><p className="display mt-1 text-5xl">{fmt(g.totals.bills ? Math.round(g.totals.net / g.totals.bills) : 0)}</p></div>
      </section>
      <section className="rounded-xl bg-white p-5 ring-1 ring-border">
        <h2 className="display-sm text-2xl">Branches</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-muted"><tr>{["Branch", "Net sales", "", "Bills", "Avg bill", "Online", "Change", "Menu"].map((h, i) => <th key={i} className="py-1.5 pr-3 font-medium">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-border">
              {g.rows.map((x) => { const c = change(x.net, x.prevNet); return (
                <tr key={x.r.id}>
                  <td className="py-2.5 pr-3"><Link href={`/restaurants/${x.r.id}/reports`} className="font-semibold hover:underline">{x.r.name}</Link></td>
                  <td className="pr-3 tabular-nums">{fmt(x.net)}</td>
                  <td className="w-40 pr-3"><div className="h-2 rounded-full bg-surface"><div className="h-full rounded-full bg-ink" style={{ width: `${(x.net / max) * 100}%` }} /></div></td>
                  <td className="pr-3">{x.bills}</td><td className="pr-3 tabular-nums">{fmt(x.avg)}</td><td className="pr-3">{x.online}</td>
                  <td className={`pr-3 font-semibold ${c === null ? "text-muted" : c >= 0 ? "text-success" : "text-danger"}`}>{c === null ? "—" : `${c >= 0 ? "▲" : "▼"} ${Math.abs(c).toFixed(0)}%`}</td>
                  <td className="text-muted">{x.source ? `Follows ${x.source}` : "Own menu"}</td>
                </tr>
              ); })}
            </tbody>
          </table>
        </div>
      </section>
      <section className="rounded-xl bg-white p-5 ring-1 ring-border">
        <h2 className="display-sm text-2xl">Best sellers across the group</h2>
        <ol className="mt-3 divide-y divide-border text-sm">
          {g.top.map((t, i) => <li key={t.name} className="flex items-center gap-3 py-2"><span className="w-6 text-muted">{i + 1}</span><span className="flex-1 font-medium">{t.name}</span><span className="text-muted">{t.qty} sold · {t.branches} branch{t.branches > 1 ? "es" : ""}</span><span className="w-28 text-right tabular-nums">{fmt(t.revenue)}</span></li>)}
          {g.top.length === 0 && <li className="py-6 text-center text-muted">No sales in this period yet.</li>}
        </ol>
      </section>
    </div>
  );
}
