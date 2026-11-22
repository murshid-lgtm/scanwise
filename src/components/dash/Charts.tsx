import type { Stats } from "@/lib/analytics";

const COUNTRY = typeof Intl !== "undefined" && "DisplayNames" in Intl ? new Intl.DisplayNames(["en"], { type: "region" }) : null;

export function LineChart({ days }: { days: Stats["days"] }) {
  const W = 640, H = 180, P = 28;
  const max = Math.max(1, ...days.map((d) => d.n));
  const x = (i: number) => P + (i * (W - P * 2)) / Math.max(1, days.length - 1);
  const y = (n: number) => H - P - (n / max) * (H - P * 2);
  const pts = days.map((d, i) => `${x(i).toFixed(1)},${y(d.n).toFixed(1)}`).join(" ");
  const ticks = [0, Math.ceil(max / 2), max];
  const labelEvery = Math.ceil(days.length / 6);
  const fmt = (s: string) => new Date(s + "T00:00:00").toLocaleDateString("en", { month: "short", day: "numeric" });
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Scans per day, peak ${max}`}>
        {ticks.map((t) => (<g key={t}><line x1={P} x2={W - P} y1={y(t)} y2={y(t)} stroke="var(--color-border)" /><text x={P - 6} y={y(t)} fontSize="10" textAnchor="end" dominantBaseline="middle" fill="var(--color-muted)">{t}</text></g>))}
        <polygon points={`${x(0)},${H - P} ${pts} ${x(days.length - 1)},${H - P}`} fill="var(--color-accent)" opacity=".08" />
        <polyline points={pts} fill="none" stroke="var(--color-accent)" strokeWidth="2.25" strokeLinejoin="round" strokeLinecap="round" />
        {days.map((d, i) => (i % labelEvery === 0 || i === days.length - 1) && <text key={d.day} x={x(i)} y={H - 8} fontSize="10" textAnchor="middle" fill="var(--color-muted)">{fmt(d.day)}</text>)}
        {days.length <= 31 && days.map((d, i) => <circle key={d.day} cx={x(i)} cy={y(d.n)} r="2.5" fill="var(--color-accent)"><title>{`${fmt(d.day)}: ${d.n} scans`}</title></circle>)}
      </svg>
    </figure>
  );
}

export function Breakdown({ title, rows, country }: { title: string; rows: { k: string; n: number }[]; country?: boolean }) {
  const total = rows.reduce((s, r) => s + r.n, 0) || 1;
  return (
    <div className="card p-5">
      <h3 className="mb-3 text-sm font-extrabold">{title}</h3>
      {rows.length === 0 ? <p className="text-sm text-muted">No scans yet.</p> : (
        <ul className="space-y-2.5">
          {rows.map((r) => {
            const pct = Math.round((r.n / total) * 100);
            const label = country && r.k !== "Unknown" ? (COUNTRY?.of(r.k) ?? r.k) : /^(mobile|tablet|desktop)$/.test(r.k) ? r.k[0].toUpperCase() + r.k.slice(1) : r.k;
            return (
              <li key={r.k} className="text-sm">
                <div className="mb-1 flex justify-between"><span className="font-semibold">{label}</span><span className="text-muted tabular-nums">{r.n} · {pct}%</span></div>
                <div className="h-1.5 rounded-full bg-surface"><div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} /></div>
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
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[["Scans", s.total.toLocaleString()], ["On phones", s.total ? `${Math.round((phones / s.total) * 100)}%` : "—"], ["Busiest day", busiest.n ? `${busiest.n}` : "—"], ["Bots & previews", s.bots.toLocaleString()]].map(([k, v]) => (
          <div key={k} className="card p-4"><p className="text-xs font-semibold text-muted">{k}</p><p className="mt-1 text-2xl font-extrabold tabular-nums">{v}</p></div>
        ))}
      </div>
      <div className="card p-5"><h3 className="mb-2 text-sm font-extrabold">Scans per day</h3>{s.total ? <LineChart days={s.days} /> : <p className="py-10 text-center text-sm text-muted">No scans in this period yet. Print it, stick it up, and check back.</p>}</div>
      <div className="grid gap-4 md:grid-cols-2">
        <Breakdown title="Devices" rows={s.devices} />
        <Breakdown title="Countries" rows={s.countries} country />
        <Breakdown title="Browsers" rows={s.browsers} />
        <Breakdown title="Operating systems" rows={s.os} />
      </div>
    </div>
  );
}
