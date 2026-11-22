import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser, getOwnedCode, shortUrl, usage, planOf, appUrl } from "@/lib/codes";
import { getStats, parseRange } from "@/lib/analytics";
import { Studio } from "@/components/qr/Studio";
import { StatsView } from "@/components/dash/Charts";
import { CodeActions } from "@/components/dash/CodeActions";
import { RangeTabs } from "@/components/dash/RangeTabs";
import { TYPES, type QrData } from "@/lib/qr/types";
import type { Design } from "@/lib/qr/render";

export default async function CodePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string; range?: string; created?: string }> }) {
  const u = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const c = await getOwnedCode(u.id, id);
  if (!c) notFound();
  const tab = sp.tab === "stats" && c.dynamic ? "stats" : "edit";
  const range = parseRange(sp.range);
  const plan = planOf(u);
  const used = await usage(u.id);
  const base = `/dashboard/codes/${c.id}`;
  return (
    <div>
      <Link href="/dashboard" className="text-sm font-bold text-muted hover:text-ink">← My codes</Link>
      <div className="mb-4 mt-2 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">{c.name}</h1>
          <p className="text-sm text-muted">{TYPES[c.type].label} · {c.dynamic ? "Editable" : "Static"} · created {c.createdAt.toLocaleDateString("en", { dateStyle: "medium" })}{c.status === "paused" ? " · paused" : ""}</p>
        </div>
        <CodeActions id={c.id} dynamic={c.dynamic} status={c.status as "active" | "paused"} />
      </div>
      {sp.created && <p role="status" className="mb-4 rounded-md bg-[#e8f6ee] p-3 text-sm text-success">Your code is ready. Download it below{c.dynamic ? " — you can change where it goes any time." : "."}</p>}
      {c.status === "paused" && <p role="status" className="mb-4 rounded-md bg-[#fff3d6] p-3 text-sm text-warning">Paused: people who scan it see a “switched off” page until you switch it back on.</p>}
      {c.dynamic && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Code sections" className="flex gap-1 rounded-md bg-bg p-1 text-sm font-bold shadow-card">
            <Link href={base} aria-current={tab === "edit" ? "page" : undefined} className={`rounded-sm px-4 py-1.5 ${tab === "edit" ? "bg-accent text-on-accent" : "text-muted"}`}>Edit & download</Link>
            <Link href={`${base}?tab=stats`} aria-current={tab === "stats" ? "page" : undefined} className={`rounded-sm px-4 py-1.5 ${tab === "stats" ? "bg-accent text-on-accent" : "text-muted"}`}>Scans</Link>
          </nav>
          {tab === "stats" && <RangeTabs value={range} base={`${base}?tab=stats`} />}
        </div>
      )}
      {tab === "stats" ? <StatsView s={await getStats(u.id, range, c.id)} /> : (
        <Studio
          key={c.updatedAt.toISOString()}
          shortBase={`${appUrl()}/r/`} dynamicLeft={Math.max(0, plan.dynamic - used.dynamic)} planName={plan.name}
          existing={{ id: c.id, name: c.name, type: c.type, dynamic: c.dynamic, data: c.data as QrData, design: c.design as Design, shortUrl: c.slug ? shortUrl(c.slug) : null, readOnly: c.readOnly, status: c.status as "active" | "paused" }}
        />
      )}
    </div>
  );
}
