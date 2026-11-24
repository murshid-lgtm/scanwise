import Link from "next/link";
import { requireUser } from "@/lib/codes";
import { getStats, parseRange } from "@/lib/analytics";
import { StatsView } from "@/components/dash/Charts";
import { RangeTabs } from "@/components/dash/RangeTabs";

export default async function Analytics({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const u = await requireUser();
  const range = parseRange((await searchParams).range);
  const s = await getStats(u.id, range);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="display-sm text-2xl">Analytics</h1>
        <RangeTabs value={range} base="/dashboard/analytics" />
      </div>
      <StatsView s={s} />
      <div className="card p-5">
        <h3 className="mb-3 text-sm font-semibold">Top codes</h3>
        {s.top.length === 0 ? <p className="text-sm text-muted">No scans yet.</p> : (
          <ol className="divide-y divide-border">{s.top.map((t, i) => (
            <li key={t.id} className="flex items-center gap-3 py-2.5 text-sm"><span className="w-5 font-semibold text-muted">{i + 1}</span>
              <Link href={`/dashboard/codes/${t.id}?tab=stats`} className="flex-1 truncate font-semibold hover:text-accent-ink">{t.name}</Link>
              <span className="tabular-nums">{t.n.toLocaleString()} scans</span></li>))}</ol>
        )}
      </div>
      <p className="text-xs text-muted">Counts are people scanning. Link previews, crawlers and monitoring tools are counted separately as “bots &amp; previews”. Days follow your device&apos;s time zone. IP addresses are never stored.</p>
    </div>
  );
}
