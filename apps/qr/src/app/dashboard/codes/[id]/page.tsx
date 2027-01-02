import { TablewiseMark } from "@core/components/Logos";
import { MENU_BRAND } from "@core/lib/brand";
import { menuUrl } from "@core/lib/apps";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getOwnedCode, shortUrl, usage, planOf, appUrl } from "@core/lib/codes";
import { requireWorkspace, can } from "@/lib/workspace";
import { domainMap, verifiedDomains } from "@/lib/domains";
import { SmartLinks } from "@/components/dash/SmartLinks";
import { variantCounts } from "@/lib/smart";
import { getStats, parseRange } from "@/lib/analytics";
import { Studio } from "@/components/qr/Studio";
import { StatsView } from "@/components/dash/Charts";
import { CodeActions } from "@/components/dash/CodeActions";
import { RangeTabs } from "@/components/dash/RangeTabs";
import { CopyChip } from "@/components/dash/CopyChip";
import { CodeThumb } from "@core/components/CodeThumb";
import { Icon } from "@core/components/icons";
import { TYPES, staticPayload, summary, isPageType, type QrData } from "@core/lib/qr/types";
import { db, pageFeedback } from "@core/db";
import { desc, eq } from "drizzle-orm";
import type { Design } from "@core/lib/qr/render";

export default async function CodePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string; range?: string; created?: string }> }) {
  const ws = await requireWorkspace();
  const u = ws.owner;
  const { id } = await params;
  const sp = await searchParams;
  const c = await getOwnedCode(u.id, id);
  if (!c) notFound();
  const tab = sp.tab === "stats" && c.dynamic ? "stats" : "edit";
  const range = parseRange(sp.range);
  const plan = planOf(u);
  const used = await usage(u.id);
  const base = `/dashboard/codes/${c.id}`;
  const data = c.data as QrData;
  const hosts = await domainMap(u.id);
  const link = c.slug ? shortUrl(c.slug, hosts.get(c.domainId ?? "")) : null;
  const editable = can.edit(ws.role);
  const status = c.status as "active" | "paused";

  return (
    <div>
      <Link href="/dashboard" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"><Icon name="arrow" className="size-4 rotate-180" />All codes</Link>

      <div className="relative mb-5 flex flex-wrap items-center gap-5 overflow-hidden rounded-xl bg-white p-5 ring-1 ring-border sm:p-6">
        <div className="w-24 shrink-0 rounded-lg bg-white p-2 shadow-paper ring-1 ring-border sm:w-28"><CodeThumb text={link ?? staticPayload(c.type, data)} design={c.design as Design} dim={status === "paused"} /></div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="display truncate text-3xl sm:text-4xl">{c.name}</h1>
            <span className={`chip ${c.dynamic ? "bg-ink text-white" : "bg-surface text-muted"}`}>{c.dynamic ? "Editable" : "Static"}</span>
            {status === "paused" ? <span className="chip bg-[#fff1cc] text-warning">Paused</span> : c.dynamic && <span className="chip bg-accent-soft text-accent-ink">● Live</span>}
          </div>
          <p className="mt-1 break-all text-sm text-muted">{TYPES[c.type].label} · opens {summary(c.type, data)} · made {c.createdAt.toLocaleDateString("en", { dateStyle: "medium" })}</p>
          {c.type === "menu" && <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1 text-sm"><TablewiseMark className="size-4" />A {MENU_BRAND.name} table code. Style it here; <a href={`${menuUrl()}/restaurants`} className="font-semibold underline">manage the table in {MENU_BRAND.name}</a>.</p>}
          {link && <div className="mt-3 flex flex-wrap items-center gap-2"><CopyChip value={link} />
            {isPageType(c.type) && c.slug && <a href={`/p/${c.slug}`} target="_blank" className="btn-secondary btn-sm">Preview page</a>}
            <Link href={`/print/${c.id}`} className="btn-secondary btn-sm">Print templates</Link>
          </div>}
        </div>
        {editable && <CodeActions id={c.id} dynamic={c.dynamic} status={status} name={c.name} />}
      </div>

      {sp.created && <p role="status" className="mb-4 flex items-center gap-3 rounded-lg bg-accent-soft p-4 text-sm"><span className="grid size-7 place-items-center rounded-full bg-accent"><Icon name="check" className="size-4" /></span>Your code is ready. Download it on the right{c.dynamic ? ", and change where it goes any time." : "."}</p>}
      {status === "paused" && <p role="status" className="mb-4 rounded-lg bg-[#fff6dd] p-4 text-sm text-warning">Paused: anyone who scans it sees a “switched off” page until you switch it back on.</p>}

      {c.dynamic && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Code sections" className="flex rounded-full bg-white p-1 text-sm ring-1 ring-border">
            <Link href={base} aria-current={tab === "edit" ? "page" : undefined} className={`flex items-center gap-2 rounded-full px-4 py-2 font-medium transition-colors ${tab === "edit" ? "bg-ink text-white" : "text-muted hover:text-ink"}`}><Icon name="edit" className="size-4" />Edit & download</Link>
            <Link href={`${base}?tab=stats`} aria-current={tab === "stats" ? "page" : undefined} className={`flex items-center gap-2 rounded-full px-4 py-2 font-medium transition-colors ${tab === "stats" ? "bg-ink text-white" : "text-muted hover:text-ink"}`}><Icon name="chart" className="size-4" />Scans</Link>
          </nav>
          {tab === "stats" && <div className="flex flex-wrap items-center gap-2"><RangeTabs value={range} base={`${base}?tab=stats`} /><a href={`/api/codes/${c.id}/scans.csv?range=${range}`} className="btn-secondary btn-sm" download>Export CSV</a></div>}
        </div>
      )}
      {!editable && <p role="status" className="mb-4 rounded-lg bg-surface p-4 text-sm text-muted">You can view this code and its scans. Ask an admin of this workspace for edit access.</p>}
      {tab === "stats" && c.type === "review" && <ReviewFeedback codeId={c.id} />}
      {tab === "stats" ? <StatsView s={await getStats(u.id, range, c.id)} /> : !editable ? null : (
        <Studio
          key={c.updatedAt.toISOString()}
          shortBase={`${appUrl()}/r/`} dynamicLeft={Math.max(0, plan.dynamic - used.dynamic)} planName={plan.name}
          existing={{ id: c.id, name: c.name, type: c.type, dynamic: c.dynamic, data, design: c.design as Design, shortUrl: link, readOnly: c.readOnly, status }}
        />
      )}
      {c.dynamic && c.type !== "menu" && (
        <SmartLinks id={c.id} isUrl={c.type === "url"} canEdit={editable && !c.readOnly} plan={{ name: plan.name, rules: u.plan !== "free", ab: plan.ab }}
          expiresAt={c.expiresAt ? new Date(c.expiresAt.getTime() + 3 * 3600_000).toISOString().slice(0, 16) : ""} expiredUrl={c.expiredUrl ?? ""}
          rules={c.rules} ab={c.ab ?? null} variants={tab === "stats" ? await variantCounts(c.id) : null}
          domains={(await verifiedDomains(u.id)).map((d) => ({ id: d.id, hostname: d.hostname }))} domainId={c.domainId} defaultHost={new URL(appUrl()).host} />
      )}
    </div>
  );
}

async function ReviewFeedback({ codeId }: { codeId: string }) {
  const rows = await db.select().from(pageFeedback).where(eq(pageFeedback.codeId, codeId)).orderBy(desc(pageFeedback.createdAt)).limit(100);
  const avg = rows.length ? rows.reduce((a, r) => a + r.rating, 0) / rows.length : 0;
  const toGoogle = rows.filter((r) => r.rating >= 4).length;
  return (
    <section className="mb-5 rounded-xl bg-white p-5 ring-1 ring-border">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">Ratings</h2>
        <p className="text-sm text-muted">{rows.length ? `${avg.toFixed(1)} average from ${rows.length} · ${toGoogle} sent on to Google` : "No ratings yet. They appear here as people scan and rate."}</p>
      </div>
      {rows.some((r) => r.comment) && (
        <ul className="mt-4 divide-y divide-border">
          {rows.filter((r) => r.comment).map((r) => (
            <li key={r.id} className="py-3 text-sm">
              <p><span className="font-semibold text-warning">{"★".repeat(r.rating)}</span><span className="text-border">{"★".repeat(5 - r.rating)}</span> <span className="text-muted">· {r.createdAt.toLocaleDateString("en", { dateStyle: "medium" })}{r.contact ? ` · ${r.contact}` : ""}</span></p>
              <p className="mt-1">{r.comment}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
