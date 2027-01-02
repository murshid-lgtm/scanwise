import Link from "next/link";
import { requireOwnedRestaurant } from "@/lib/restaurant/access";
import { parseRange, salesReport } from "@/lib/restaurant/reports";
import { fmt } from "@/lib/restaurant/money";
import { addDays } from "@/lib/restaurant/time";

const RANGES: [string, string][] = [["today", "Today"], ["yesterday", "Yesterday"], ["7d", "7 days"], ["30d", "30 days"], ["month", "This month"], ["lastmonth", "Last month"]];
const pct = (v: number) => `${v.toFixed(1)}%`;

function Kpi({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return <div className="rounded-xl bg-white p-4 ring-1 ring-border"><p className="text-sm text-muted">{label}</p><p className="display mt-1 text-2xl">{value}</p>{sub && <p className="mt-1 text-xs text-muted">{sub}</p>}</div>;
}

export default async function Reports({ params, searchParams }: { params: Promise<{ rid: string }>; searchParams: Promise<{ range?: string; from?: string; to?: string }> }) {
  const { rid } = await params;
  const sp = await searchParams;
  const { restaurant: r } = await requireOwnedRestaurant(rid);
  const range = parseRange(r.timezone, sp);
  const rep = await salesReport(r, range);
  const q = `range=${range.key}${range.key === "custom" ? `&from=${range.from}&to=${range.to}` : ""}`;
  const base = `/restaurants/${rid}/reports`;

  // fill every day in range so gaps show
  const allDays: { day: string; net: number; n: number }[] = [];
  for (let d = range.from; d <= range.to && allDays.length < 92; d = addDays(d, 1)) { const x = rep.days.find((y) => y.day === d); allDays.push({ day: d, net: x?.net ?? 0, n: x?.n ?? 0 }); }
  const maxDay = Math.max(1, ...allDays.map((d) => d.net));
  const hours = Array.from({ length: 24 }, (_, h) => rep.hours.find((x) => x.h === h)?.net ?? 0);
  const maxHour = Math.max(1, ...hours);
  const firstHour = hours.findIndex((v) => v > 0), lastHour = 23 - [...hours].reverse().findIndex((v) => v > 0);
  const shownHours = firstHour < 0 ? [] : hours.map((v, h) => ({ v, h })).slice(Math.max(0, firstHour - 1), Math.min(24, lastHour + 2));
  const p = rep.pnl;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <nav aria-label="Period" className="flex flex-wrap rounded-full bg-white p-1 text-sm ring-1 ring-border">
          {RANGES.map(([k, l]) => <Link key={k} href={`${base}?range=${k}`} aria-current={range.key === k ? "page" : undefined} className={`rounded-full px-3 py-1.5 font-medium ${range.key === k ? "bg-ink text-white" : "text-muted hover:text-ink"}`}>{l}</Link>)}
        </nav>
        <form action={base} className="flex items-center gap-2 text-sm">
          <input type="hidden" name="range" value="custom" />
          <input type="date" name="from" defaultValue={range.from} aria-label="From" className="input h-9 w-40" />
          <span className="text-muted">to</span>
          <input type="date" name="to" defaultValue={range.to} aria-label="To" className="input h-9 w-40" />
          <button className="btn-secondary btn-sm">Show</button>
        </form>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi label="Net sales" value={fmt(rep.net)} sub={`${fmt(rep.gross)} before discounts`} />
        <Kpi label="Bills" value={String(rep.tabs)} sub={`avg ${fmt(rep.avgTicket)}`} />
        <Kpi label="Service charge" value={fmt(rep.service)} />
        <Kpi label="Tips" value={fmt(rep.tips)} />
        <Kpi label="Profit" value={fmt(p.profit)} sub={p.revenue ? `${pct((p.profit / p.revenue) * 100)} of revenue` : undefined} />
        <Kpi label="Table QR scans" value={String(rep.scans)} sub={`${rep.guestOrders} table${rep.guestOrders === 1 ? "" : "s"} ordered from their phone`} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <section className="rounded-xl bg-white p-5 ring-1 ring-border">
          <p className="font-semibold">Net sales by day</p>
          <div className="mt-4 flex h-44 items-end justify-center gap-[3px]" role="img" aria-label="Net sales by day">
            {allDays.map((d) => <div key={d.day} title={`${d.day}: ${fmt(d.net)} · ${d.n} bills`} className="group relative max-w-16 flex-1"><div className={`rounded-t ${d.net ? "bg-ink" : "bg-ink/10"}`} style={{ height: `${Math.max(2, (d.net / maxDay) * 176)}px` }} /></div>)}
          </div>
          <div className="mt-1 flex justify-between text-xs text-muted"><span>{range.from}</span>{range.to !== range.from && <span>{range.to}</span>}</div>
          {allDays.length === 1 && <p className="mt-2 text-sm text-muted">{allDays[0].n} bills · {fmt(allDays[0].net)}. Pick a longer period to see the trend.</p>}
        </section>
        <section className="rounded-xl bg-white p-5 ring-1 ring-border">
          <p className="font-semibold">Busiest hours</p>
          {shownHours.length ? (
            <div className="mt-4 flex h-44 items-end gap-1" role="img" aria-label="Net sales by hour">
              {shownHours.map(({ v, h }) => <div key={h} className="flex flex-1 flex-col items-center gap-1" title={`${h}:00 ${fmt(v)}`}><div className="w-full rounded-t bg-accent" style={{ height: `${Math.max(2, (v / maxHour) * 150)}px` }} /><span className="text-[10px] text-muted">{h}</span></div>)}
            </div>
          ) : <p className="mt-3 text-sm text-muted">No sales in this period.</p>}
        </section>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-xl bg-white p-5 ring-1 ring-border">
          <p className="font-semibold">Profit and loss</p>
          <dl className="mt-3 divide-y divide-border text-sm">
            {[
              ["Net food & drink sales", fmt(rep.net)], ["Service charge", fmt(rep.service)], ["Revenue", fmt(p.revenue), true],
              ["Food, drink & packaging purchases", `−${fmt(p.purchases)}`], ["Gross profit", fmt(p.grossProfit), true],
              ...rep.expenses.filter((e) => !["Food purchases", "Beverage purchases", "Packaging"].includes(e.category)).map((e) => [e.category, `−${fmt(e.amount)}`]),
              ["Net profit", fmt(p.profit), true],
            ].map(([l, v, b]) => <div key={String(l)} className={`flex justify-between py-1.5 ${b ? "font-semibold" : ""}`}><dt>{l}</dt><dd className="tabular-nums">{v}</dd></div>)}
          </dl>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg bg-surface p-3"><p className="text-xs text-muted">Food cost from purchases</p><p className="font-semibold">{pct(p.foodCostPct)}</p></div>
            <div className="rounded-lg bg-surface p-3"><p className="text-xs text-muted">Food cost from recipes</p><p className="font-semibold">{pct(p.recipeCostPct)}</p><p className="text-xs text-muted">A big gap means waste, theft or recipes out of date.</p></div>
          </div>
        </section>
        <section className="rounded-xl bg-white p-5 ring-1 ring-border">
          <p className="font-semibold">How guests paid</p>
          <dl className="mt-3 divide-y divide-border text-sm">
            {Object.entries(rep.byMethod).map(([m, v]) => <div key={m} className="flex justify-between py-1.5"><dt>{m === "online" ? "Card by phone" : m === "card" ? "Card terminal" : m === "cash" ? "Cash" : "Other"}</dt><dd className="tabular-nums">{fmt(v)}</dd></div>)}
            {Object.keys(rep.byMethod).length === 0 && <p className="py-2 text-muted">No payments.</p>}
            {rep.voids.n > 0 && <div className="flex justify-between py-1.5 text-danger"><dt>Items removed after ordering</dt><dd className="tabular-nums">{rep.voids.n} · {fmt(rep.voids.value)}</dd></div>}
          </dl>
          <p className="mb-2 mt-5 font-semibold">Export</p>
          <div className="flex flex-wrap gap-2">
            <a className="btn-dark btn-sm" href={`/api/restaurants/${rid}/export?kind=xero&${q}`}>Xero journal</a>
            <a className="btn-dark btn-sm" href={`/api/restaurants/${rid}/export?kind=quickbooks&${q}`}>QuickBooks journal</a>
            <a className="btn-secondary btn-sm" href={`/api/restaurants/${rid}/export?kind=bills&${q}`}>Bills CSV</a>
            <a className="btn-secondary btn-sm" href={`/api/restaurants/${rid}/export?kind=items&${q}`}>Items CSV</a>
          </div>
          <p className="hint">Journals are balanced: one sales entry per day plus each expense, using the account codes in Settings. Zoho Books and Odoo import the same CSV journals.</p>
        </section>
      </div>

      {rep.channels.length > 0 && (
        <section className="overflow-x-auto rounded-xl bg-white ring-1 ring-border" aria-label="Sales by channel">
          <p className="p-5 pb-2 font-semibold">Sales by channel</p>
          <table className="w-full text-sm">
            <thead className="text-muted"><tr className="border-b border-border"><th className="px-5 py-2 text-start font-medium">Channel</th><th className="px-3 py-2 text-end font-medium">Bills</th><th className="px-3 py-2 text-end font-medium">Net sales</th><th className="px-3 py-2 text-end font-medium">App commission</th><th className="px-5 py-2 text-end font-medium">You keep</th></tr></thead>
            <tbody className="divide-y divide-border">
              {rep.channels.map((c) => (
                <tr key={c.key}><td className="px-5 py-2">{c.label}</td><td className="px-3 py-2 text-end tabular-nums">{c.bills}</td><td className="px-3 py-2 text-end tabular-nums">{fmt(c.net)}</td>
                  <td className="px-3 py-2 text-end tabular-nums text-muted">{c.commission ? `−${fmt(c.commission)} (${c.commissionPct}%)` : "–"}</td><td className="px-5 py-2 text-end font-semibold tabular-nums">{fmt(c.kept)}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <section className="overflow-x-auto rounded-xl bg-white ring-1 ring-border">
        <p className="p-5 pb-3 font-semibold">Menu performance</p>
        <table className="w-full text-sm">
          <thead className="text-left text-muted"><tr className="border-y border-border">{["Dish", "Sold", "Revenue", "Share", "Food cost", "Margin"].map((h) => <th key={h} className="px-5 py-2 font-medium">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-border">
            {rep.items.map((i) => (
              <tr key={i.name}><td className="px-5 py-2">{i.name}</td><td className="px-5 py-2 tabular-nums">{i.qty}</td><td className="px-5 py-2 tabular-nums">{fmt(i.revenue)}</td><td className="px-5 py-2 tabular-nums">{rep.gross ? pct((i.revenue / rep.gross) * 100) : "—"}</td>
                <td className={`px-5 py-2 tabular-nums ${i.revenue && i.cost / i.revenue > 0.35 ? "text-danger" : ""}`}>{i.cost ? pct((i.cost / i.revenue) * 100) : "no recipe"}</td><td className="px-5 py-2 tabular-nums">{fmt(i.revenue - i.cost)}</td></tr>
            ))}
            {rep.items.length === 0 && <tr><td colSpan={6} className="px-5 py-8 text-center text-muted">No sales in this period.</td></tr>}
          </tbody>
        </table>
      </section>
    </div>
  );
}
