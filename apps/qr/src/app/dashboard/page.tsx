import Link from "next/link";
import { listCodes, shortUrl, planOf } from "@core/lib/codes";
import { requireWorkspace } from "@/lib/workspace";
import { domainMap } from "@/lib/domains";
import { getStats, scanCounts } from "@/lib/analytics";
import { CodeList, type Row } from "@/components/dash/CodeList";
import { PageHeader } from "@core/components/PageHeader";
import { Icon } from "@core/components/icons";
import { staticPayload, summary, type QrData } from "@core/lib/qr/types";
import type { Design } from "@core/lib/qr/render";
import { TablewiseMark } from "@core/components/Logos";
import { MENU_BRAND } from "@core/lib/brand";
import { menuUrl } from "@core/lib/apps";

function Spark({ days }: { days: { n: number }[] }) {
  const max = Math.max(1, ...days.map((d) => d.n));
  return (
    <div className="flex h-10 items-end gap-[3px]" aria-hidden>
      {days.map((d, i) => <span key={i} className={`flex-1 rounded-sm ${d.n ? "bg-ink" : "bg-ink/10"}`} style={{ height: `${Math.max(8, (d.n / max) * 100)}%` }} />)}
    </div>
  );
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const ws = await requireWorkspace();
  const u = ws.owner;
  const tablesView = (await searchParams).view === "tables";
  const [list, counts, stats, hosts] = await Promise.all([listCodes(u.id), scanCounts(u.id), getStats(u.id, "30d"), domainMap(u.id)]);
  const all: Row[] = list.map((c) => ({
    id: c.id, name: c.name, type: c.type, dynamic: c.dynamic, status: c.status as Row["status"], readOnly: c.readOnly,
    summary: summary(c.type, c.data as QrData), payload: c.dynamic && c.slug ? shortUrl(c.slug, hosts.get(c.domainId ?? "")) : staticPayload(c.type, c.data as QrData),
    design: c.design as Design, createdAt: c.createdAt.toISOString(), total: counts.get(c.id)?.total ?? 0, recent: counts.get(c.id)?.recent ?? 0,
  }));
  // Tablewise table codes live in Scanwise (designs, scans) but are kept apart from your own codes
  const tableCodes = all.filter((r) => r.type === "menu");
  const rows = tablesView ? tableCodes : all.filter((r) => r.type !== "menu");
  const plan = planOf(u);
  const editable = all.filter((r) => r.dynamic && r.type !== "menu").length;
  const first = (u.name || "").split(" ")[0];
  const top = stats.top[0];

  return (
    <div>
      <PageHeader title={first ? `Hi ${first}, here are your codes` : "Your codes"} subtitle="Everything you've made, with how often each one is scanned."
        actions={<Link href="/dashboard/new" className="btn-primary hidden lg:inline-flex"><Icon name="plus" className="size-4" />New QR code</Link>} />

      {tablesView ? (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-xl bg-white p-4 ring-1 ring-border">
          <TablewiseMark className="size-8" />
          <p className="min-w-0 flex-1 text-sm"><span className="font-semibold">{tableCodes.length} {MENU_BRAND.name} table codes.</span> <span className="text-muted">Style them and see scans here. Tables are added and removed in {MENU_BRAND.name}, and they don&apos;t count towards your editable codes.</span></p>
          <a href={`${menuUrl()}/restaurants`} className="btn-secondary btn-sm">Open {MENU_BRAND.name}</a>
          <Link href="/dashboard" className="btn-dark btn-sm">Back to your codes</Link>
        </div>
      ) : tableCodes.length > 0 && (
        <Link href="/dashboard?view=tables" className="mb-4 flex items-center gap-3 rounded-full bg-white px-4 py-2 text-sm ring-1 ring-border hover:ring-ink">
          <TablewiseMark className="size-5" /><span><span className="font-semibold">{tableCodes.length} {MENU_BRAND.name} table codes</span> <span className="text-muted">kept separately</span></span><Icon name="arrow" className="ml-auto size-4" />
        </Link>
      )}
      {!tablesView && rows.length > 0 && (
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
