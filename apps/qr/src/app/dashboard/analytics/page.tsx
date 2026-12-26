import Link from "next/link";
import { requireWorkspace } from "@/lib/workspace";
import { getStats, parseRange } from "@/lib/analytics";
import { StatsView } from "@/components/dash/Charts";
import { RangeTabs } from "@/components/dash/RangeTabs";
import { PageHeader } from "@core/components/PageHeader";
import { Icon } from "@core/components/icons";

export default async function Analytics({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const u = (await requireWorkspace()).owner;
  const range = parseRange((await searchParams).range);
  const s = await getStats(u.id, range);
  const max = Math.max(1, ...s.top.map((t) => t.n));
  return (
    <div className="space-y-4">
      <PageHeader title="Analytics" subtitle="Scans across all your editable codes." actions={<RangeTabs value={range} base="/dashboard/analytics" />} />
      <StatsView s={s} />
      <div className="rounded-xl bg-white p-5 ring-1 ring-border sm:p-6">
        <h3 className="font-semibold">Top codes</h3>
        {s.top.length === 0 ? <p className="mt-4 text-sm text-muted">No scans in this period.</p> : (
          <ol className="mt-4 space-y-2">
            {s.top.map((t, i) => (
              <li key={t.id}>
                <Link href={`/dashboard/codes/${t.id}?tab=stats`} className="group relative flex items-center gap-4 overflow-hidden rounded-lg px-4 py-3 transition-colors hover:bg-surface">
                  <span aria-hidden className="absolute inset-y-0 left-0 bg-accent-soft transition-[width]" style={{ width: `${(t.n / max) * 100}%` }} />
                  <span className={`relative grid size-7 shrink-0 place-items-center rounded-full text-sm font-semibold ${i === 0 ? "bg-accent" : "bg-white ring-1 ring-border"}`}>{i + 1}</span>
                  <span className="relative flex-1 truncate font-medium">{t.name}</span>
                  <span className="relative tabular-nums">{t.n.toLocaleString()} <span className="text-muted">scans</span></span>
                  <Icon name="arrow" className="relative size-4 text-muted transition-transform group-hover:translate-x-1" />
                </Link>
              </li>
            ))}
          </ol>
        )}
      </div>
      <p className="px-1 text-sm text-muted">Totals count people. Link previews, crawlers and monitors are counted separately. Days follow your device&apos;s time zone. IP addresses are never stored.</p>
    </div>
  );
}
