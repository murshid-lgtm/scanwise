import Link from "next/link";
import { requireOwnedRestaurant } from "@/lib/restaurant/access";
import { insights, suggestions, QUADRANT, type Quadrant } from "@/lib/restaurant/insights";
import { fmt } from "@/lib/restaurant/money";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const pct = (a: number, b: number) => (b ? ((a - b) / b) * 100 : null);

function Delta({ now, before }: { now: number; before: number }) {
  const d = pct(now, before);
  if (d === null) return <span className="text-xs text-muted">no earlier data</span>;
  return <span className={`text-xs font-semibold ${d >= 0 ? "text-success" : "text-danger"}`}>{d >= 0 ? "▲" : "▼"} {Math.abs(d).toFixed(0)}% vs previous</span>;
}

export default async function Insights({ params, searchParams }: { params: Promise<{ rid: string }>; searchParams: Promise<{ days?: string }> }) {
  const { rid } = await params;
  const sp = await searchParams;
  const { restaurant: r } = await requireOwnedRestaurant(rid);
  const days = [7, 30, 90].includes(Number(sp.days)) ? Number(sp.days) : 30;
  const x = await insights(r, days);
  const tips = suggestions(x, (v) => fmt(v));
  const max = Math.max(1, ...x.heat.map((c) => c.n));
  const hours = Array.from({ length: 24 }, (_, h) => h).filter((h) => x.heat.some((c) => c.h === h)) ;
  const span = hours.length ? Array.from({ length: Math.max(...hours) - Math.min(...hours) + 1 }, (_, i) => Math.min(...hours) + i) : [];
  const groups = (Object.keys(QUADRANT) as Quadrant[]).map((q) => ({ q, items: x.items.filter((i) => i.quadrant === q) }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="display-sm me-auto text-2xl">How the last {days} days went</h2>
        {[7, 30, 90].map((d) => <Link key={d} href={`?days=${d}`} className={d === days ? "btn-dark btn-sm" : "btn-secondary btn-sm"}>{d} days</Link>)}
      </div>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Net sales", fmt(x.cur.net), <Delta key="a" now={x.cur.net} before={x.prev.net} />],
          ["Bills", x.cur.n.toLocaleString("en"), <Delta key="b" now={x.cur.n} before={x.prev.n} />],
          ["Average bill", fmt(x.cur.avg), <Delta key="c" now={x.cur.avg} before={x.prev.avg} />],
          ["Kitchen time (median)", x.speed ? `${Math.round(x.speed)} min` : "—", <span key="d" className="text-xs text-muted">from order to ready</span>],
        ].map(([l, v, d]) => (
          <div key={String(l)} className="rounded-xl bg-white p-5 ring-1 ring-border"><p className="text-sm text-muted">{l}</p><p className="display mt-1 text-4xl">{v}</p><div className="mt-1">{d}</div></div>
        ))}
      </section>

      {tips.length > 0 && (
        <section className="rounded-xl bg-ink p-5 text-white">
          <h3 className="display-sm text-2xl">What to do next</h3>
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {tips.map((t) => (
              <li key={t.title} className="rounded-lg bg-white/[.07] p-4">
                <p className="font-semibold"><span aria-hidden className="me-2 inline-block size-2 rounded-full bg-accent align-middle" />{t.title}</p>
                <p className="mt-1 text-sm text-white/70">{t.body}</p>
                {t.href && <Link href={`/restaurants/${rid}/${t.href}`} className="mt-2 inline-block text-sm font-semibold text-accent underline underline-offset-4">Go there</Link>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-xl bg-white p-5 ring-1 ring-border">
        <h3 className="display-sm text-2xl">Menu performance</h3>
        <p className="mt-1 text-sm text-muted">Every dish sorted by how often it sells and how much it keeps after ingredients{x.hasCosts ? "" : " (add recipes to see true margins — for now, price is used)"}.</p>
        {x.items.length === 0 ? <p className="mt-6 text-center text-sm text-muted">No closed bills in this period yet.</p> : (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {groups.map(({ q, items }) => (
              <div key={q} className={`rounded-xl p-4 ${q === "star" ? "bg-accent-soft" : "bg-surface"}`}>
                <div className="flex items-baseline justify-between gap-2"><p className="font-semibold">{QUADRANT[q].label} <span className="text-sm font-normal text-muted">· {QUADRANT[q].hint}</span></p><span className="text-sm text-muted">{items.length}</span></div>
                <p className="mt-1 text-xs text-muted">{QUADRANT[q].tip}</p>
                <ul className="mt-3 space-y-1.5 text-sm">
                  {items.slice(0, 6).map((i) => (
                    <li key={i.id} className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2">
                      <span className="min-w-0 truncate font-medium">{i.name}</span>
                      <span className="flex shrink-0 items-center gap-3 tabular-nums text-muted">
                        <span>{i.qty} sold</span>
                        {x.hasCosts && <span>{i.marginPct.toFixed(0)}% kept</span>}
                        {i.change !== null && <span className={i.change >= 0 ? "text-success" : "text-danger"}>{i.change >= 0 ? "▲" : "▼"}{Math.abs(i.change * 100).toFixed(0)}%</span>}
                      </span>
                    </li>
                  ))}
                  {items.length === 0 && <li className="text-xs text-muted">None</li>}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <div className="rounded-xl bg-white p-5 ring-1 ring-border">
          <h3 className="display-sm text-2xl">Busy times</h3>
          <p className="mt-1 text-sm text-muted">Orders by day and hour. Darker means busier.</p>
          {span.length === 0 ? <p className="mt-6 text-center text-sm text-muted">No orders in this period yet.</p> : (
            <div className="mt-4 overflow-x-auto">
              <table className="border-separate border-spacing-1 text-xs" aria-label="Orders by weekday and hour">
                <thead><tr><th />{span.map((h) => <th key={h} className="w-7 font-normal text-muted">{String(h).padStart(2, "0")}</th>)}</tr></thead>
                <tbody>
                  {DAYS.map((d, i) => (
                    <tr key={d}><th scope="row" className="pe-2 text-start font-medium">{d}</th>
                      {span.map((h) => { const n = x.heat.find((c) => c.dow === i && c.h === h)?.n ?? 0; return <td key={h} title={`${d} ${h}:00 · ${n} orders`} className="size-7 rounded-md" style={{ background: n ? `rgba(24,24,27,${0.08 + (n / max) * 0.92})` : "#f3f4f0" }}><span className="sr-only">{n}</span></td>; })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="rounded-xl bg-white p-5 ring-1 ring-border">
          <h3 className="display-sm text-2xl">Stock to order</h3>
          <p className="mt-1 text-sm text-muted">Below reorder level, or running out in under 4 days at the current pace.</p>
          <ul className="mt-4 divide-y divide-border text-sm">
            {x.stock.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-2.5">
                <span><span className="font-medium">{s.name}</span> <span className="text-muted">· {s.onHand.toLocaleString("en", { maximumFractionDigits: 1 })} {s.unit} left</span></span>
                <span className={`chip ${s.daysLeft !== null && s.daysLeft < 2 ? "bg-[#fde8e8] text-danger" : "bg-[#fff1cc] text-warning"}`}>{s.daysLeft !== null ? `${Math.max(0, s.daysLeft).toFixed(1)} days` : "Low"}</span>
              </li>
            ))}
            {x.stock.length === 0 && <li className="py-6 text-center text-muted">Nothing running low.</li>}
          </ul>
          <Link href={`/restaurants/${rid}/inventory`} className="btn-secondary btn-sm mt-3">Open stock</Link>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {[["Ordered from the table QR", x.cur.qr], ["Ordered online", x.cur.online], ["Taken by staff", x.cur.n - x.cur.qr - x.cur.online]].map(([l, n]) => (
          <div key={String(l)} className="rounded-xl bg-white p-5 ring-1 ring-border"><p className="text-sm text-muted">{l}</p><p className="display mt-1 text-3xl">{x.cur.n ? Math.round((Number(n) / x.cur.n) * 100) : 0}%</p><p className="text-xs text-muted">{Number(n)} bills</p></div>
        ))}
      </section>
    </div>
  );
}
