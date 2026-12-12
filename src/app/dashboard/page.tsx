import Link from "next/link";
import { requireUser, listCodes, shortUrl, planOf } from "@/lib/codes";
import { getStats, scanCounts } from "@/lib/analytics";
import { CodeList, type Row } from "@/components/dash/CodeList";
import { PageHeader } from "@/components/dash/PageHeader";
import { Icon } from "@/components/dash/icons";
import { staticPayload, summary, type QrData } from "@/lib/qr/types";
import type { Design } from "@/lib/qr/render";

function Spark({ days }: { days: { n: number }[] }) {
  const max = Math.max(1, ...days.map((d) => d.n));
  return (
    <div className="flex h-10 items-end gap-[3px]" aria-hidden>
      {days.map((d, i) => <span key={i} className={`flex-1 rounded-sm ${d.n ? "bg-ink" : "bg-ink/10"}`} style={{ height: `${Math.max(8, (d.n / max) * 100)}%` }} />)}
    </div>
  );
}

export default async function Dashboard() {
  const u = await requireUser();
  const [list, counts, stats] = await Promise.all([listCodes(u.id), scanCounts(u.id), getStats(u.id, "30d")]);
  const rows: Row[] = list.map((c) => ({
    id: c.id, name: c.name, type: c.type, dynamic: c.dynamic, status: c.status as Row["status"], readOnly: c.readOnly,
    summary: summary(c.type, c.data as QrData), payload: c.dynamic && c.slug ? shortUrl(c.slug) : staticPayload(c.type, c.data as QrData),
    design: c.design as Design, createdAt: c.createdAt.toISOString(), total: counts.get(c.id)?.total ?? 0, recent: counts.get(c.id)?.recent ?? 0,
  }));
  const plan = planOf(u);
  const editable = rows.filter((r) => r.dynamic && r.type !== "menu").length;
  const first = (u.name || "").split(" ")[0];
  const top = stats.top[0];

  return (
    <div>
      <PageHeader title={first ? `Hi ${first}, here are your codes` : "Your codes"} subtitle="Everything you've made, with how often each one is scanned."
        actions={<Link href="/dashboard/new" className="btn-primary hidden lg:inline-flex"><Icon name="plus" className="size-4" />New QR code</Link>} />

      {rows.length > 0 && (
        <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
          <div className="col-span-2 rounded-xl bg-white p-5 ring-1 ring-border sm:col-span-1">
            <p className="text-sm text-muted">Scans in the last 30 days</p>
            <p className="display mt-1 text-4xl">{stats.total.toLocaleString()}</p>
            <div className="mt-3"><Spark days={stats.days.slice(-21)} /></div>
          </div>
          <div className="rounded-xl bg-white p-5 ring-1 ring-border">
            <p className="text-sm text-muted">Codes</p>
            <p className="display mt-1 text-4xl">{rows.length}</p>
            <p className="mt-3 text-sm text-muted">{rows.filter((r) => r.dynamic).length} editable · {rows.filter((r) => !r.dynamic).length} static</p>
          </div>
          <div className="rounded-xl bg-white p-5 ring-1 ring-border">
            <p className="text-sm text-muted">Editable codes on {plan.name}</p>
            <p className="display mt-1 text-4xl">{editable}<span className="text-muted/60"> / {plan.dynamic}</span></p>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface"><div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, (editable / plan.dynamic) * 100)}%` }} /></div>
          </div>
          <div className="lime-sheen relative col-span-2 overflow-hidden rounded-xl p-5 sm:col-span-1">
            <p className="text-sm text-ink/70">Most scanned this month</p>
            {top ? (
              <>
                <p className="display-sm mt-1 truncate text-2xl">{top.name}</p>
                <p className="mt-1 text-sm text-ink/70">{top.n.toLocaleString()} scans</p>
                <Link href={`/dashboard/codes/${top.id}?tab=stats`} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold hover:underline">See its stats <Icon name="arrow" className="size-4" /></Link>
              </>
            ) : <p className="mt-2 text-sm text-ink/75">No scans yet. Print one, put it up, and check back here.</p>}
          </div>
        </div>
      )}

      <CodeList rows={rows} />
    </div>
  );
}
