"use client";
import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { Stats } from "@/lib/analytics";

const COUNTRY = typeof Intl !== "undefined" && "DisplayNames" in Intl ? new Intl.DisplayNames(["en"], { type: "region" }) : null;
const flag = (cc: string) => (/^[A-Z]{2}$/.test(cc) ? String.fromCodePoint(...[...cc].map((c) => 0x1f1a5 + c.charCodeAt(0))) : "🌐");
const fmt = (s: string) => new Date(s + "T00:00:00").toLocaleDateString("en", { month: "short", day: "numeric" });

export function BarChart({ days }: { days: Stats["days"] }) {
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...days.map((d) => d.n));
  const top = Math.max(4, Math.ceil(max / 4) * 4);
  const labelEvery = Math.ceil(days.length / 6);
  const h = hover ?? days.length - 1;
  return (
    <figure>
      <div className="mb-4 flex items-baseline gap-2">
        <span className="display text-3xl">{days[h].n.toLocaleString()}</span>
        <span className="text-sm text-muted">scans on {fmt(days[h].day)}</span>
      </div>
      <div className="relative">
        <div aria-hidden className="pointer-events-none absolute inset-0 flex flex-col justify-between pb-6">
          {[top, top / 2, 0].map((t) => <div key={t} className="flex items-center gap-2"><span className="w-6 text-right text-[11px] text-muted">{t}</span><span className="h-px flex-1 bg-border" /></div>)}
        </div>
        <div className="relative ml-8 flex h-48 items-end gap-[3px] pb-6" role="img" aria-label={`Scans per day, highest ${max}`} onPointerLeave={() => setHover(null)}>
          {days.map((d, i) => (
            <div key={d.day} className="relative flex h-full flex-1 items-end" onPointerEnter={() => setHover(i)}>
              <motion.div className={`w-full rounded-t-[4px] ${i === h ? "bg-ink" : d.n ? "bg-ink/25" : "bg-ink/[.06]"}`}
                style={{ originY: 1, height: `${Math.max(2, (d.n / top) * 100)}%` }}
                initial={reduce ? false : { scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.6, delay: i * 0.012, ease: [0.22, 1, 0.36, 1] }} />
              {(i % labelEvery === 0 || i === days.length - 1) && (i === days.length - 1 || days.length - 1 - i >= labelEvery / 2) && <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 translate-y-full whitespace-nowrap text-[11px] text-muted">{fmt(d.day)}</span>}
            </div>
          ))}
        </div>
      </div>
    </figure>
  );
}

export function Breakdown({ title, rows, country }: { title: string; rows: { k: string; n: number }[]; country?: boolean }) {
  const reduce = useReducedMotion();
  const total = rows.reduce((s, r) => s + r.n, 0) || 1;
  return (
    <div className="rounded-xl bg-white p-5 ring-1 ring-border">
      <h3 className="font-semibold">{title}</h3>
      {rows.length === 0 ? <p className="mt-4 text-sm text-muted">Nothing yet.</p> : (
        <ul className="mt-4 space-y-3.5">
          {rows.map((r, i) => {
            const pct = Math.round((r.n / total) * 100);
            const label = country ? (r.k === "Unknown" ? "Unknown" : (COUNTRY?.of(r.k) ?? r.k)) : /^(mobile|tablet|desktop)$/.test(r.k) ? { mobile: "Phone", tablet: "Tablet", desktop: "Computer" }[r.k as "mobile"] : r.k;
            return (
              <li key={r.k} className="text-sm">
                <div className="mb-1.5 flex justify-between gap-3"><span className="truncate">{country && <span className="mr-2">{flag(r.k)}</span>}{label}</span><span className="shrink-0 text-muted tabular-nums">{r.n} · {pct}%</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-surface">
                  <motion.div className={`h-full rounded-full ${i === 0 ? "bg-accent" : "bg-ink/70"}`} initial={reduce ? false : { width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, delay: 0.1 + i * 0.06, ease: [0.22, 1, 0.36, 1] }} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function StatsView({ s }: { s: Stats }) {
  const phones = s.devices.find((d) => d.k === "mobile")?.n ?? 0;
  const busiest = s.days.reduce((a, b) => (b.n > a.n ? b : a), { day: "", n: 0 });
  const tiles: [string, string, string?][] = [
    ["Scans", s.total.toLocaleString(), "people, not bots"],
    ["On phones", s.total ? `${Math.round((phones / s.total) * 100)}%` : "—"],
    ["Busiest day", busiest.n ? `${busiest.n}` : "—", busiest.n ? fmt(busiest.day) : undefined],
    ["Link previews & bots", s.bots.toLocaleString(), "kept out of your totals"],
  ];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {tiles.map(([k, v, sub], i) => (
          <div key={k} className={`rounded-xl p-5 ${i === 0 ? "lime-sheen" : "bg-white ring-1 ring-border"}`}>
            <p className={`text-sm ${i === 0 ? "text-ink/70" : "text-muted"}`}>{k}</p>
            <p className="display mt-1 text-4xl tabular-nums">{v}</p>
            {sub && <p className={`mt-1 text-xs ${i === 0 ? "text-ink/60" : "text-muted"}`}>{sub}</p>}
          </div>
        ))}
      </div>
      <div className="rounded-xl bg-white p-5 ring-1 ring-border sm:p-6">
        <h3 className="mb-4 font-semibold">Scans per day</h3>
        {s.total ? <BarChart days={s.days} /> : <p className="py-12 text-center text-muted">No scans in this period yet. Print it, put it up, and check back.</p>}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Breakdown title="Devices" rows={s.devices} />
        <Breakdown title="Countries" rows={s.countries} country />
        <Breakdown title="Browsers" rows={s.browsers} />
        <Breakdown title="Operating systems" rows={s.os} />
      </div>
    </div>
  );
}
