import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db, customDomains, codes } from "@core/db";
import { planOf } from "@core/lib/codes";
import { PageHeader } from "@core/components/PageHeader";
import { Flash } from "@core/components/ui/Flash";
import { Submit, ConfirmSubmit } from "@core/components/ui/forms";
import { requireWorkspace, can } from "@/lib/workspace";
import { addDomainAction, checkDomainAction, removeDomainAction } from "./actions";

export const metadata = { title: "Domains" };

export default async function Domains({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const ws = await requireWorkspace();
  const sp = await searchParams;
  const plan = planOf(ws.owner);
  const list = await db.select({ d: customDomains, n: sql<number>`(select count(*)::int from ${codes} where ${codes.domainId} = ${customDomains.id} and ${codes.status} <> 'deleted')` })
    .from(customDomains).where(eq(customDomains.ownerId, ws.owner.id)).orderBy(desc(customDomains.createdAt));
  const manage = can.manage(ws.role);
  return (
    <div className="space-y-6">
      <PageHeader title="Your own short domain" subtitle="Print go.yourbrand.com/… instead of our address. People trust links with your name in them, and you can move away without reprinting." />
      <Flash ok={sp.ok} error={sp.error} />
      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <section className="space-y-3">
          {list.map(({ d, n }) => (
            <div key={d.id} className="rounded-xl bg-white p-5 ring-1 ring-border">
              <div className="flex flex-wrap items-center gap-3">
                <p className="font-mono text-lg font-semibold">{d.hostname}</p>
                <span className={`chip ${d.verified ? "bg-accent-soft text-accent-ink" : "bg-[#fff1cc] text-warning"}`}>{d.verified ? "● Connected" : "Waiting for DNS"}</span>
                <span className="text-sm text-muted">{n} code{n === 1 ? "" : "s"}</span>
                <div className="ms-auto flex gap-2">
                  <form action={checkDomainAction.bind(null, d.id)}><button className="btn-secondary btn-sm">Check</button></form>
                  {manage && <form action={removeDomainAction.bind(null, d.id)}><ConfirmSubmit message={`Remove ${d.hostname}? Codes using it go back to the default link, so printed ones stop working.`}>Remove</ConfirmSubmit></form>}
                </div>
              </div>
              {!d.verified && (
                <div className="mt-4 rounded-lg bg-surface p-4 text-sm">
                  <p className="font-semibold">Add this record where your domain&apos;s DNS is managed:</p>
                  <table className="mt-2 w-full font-mono text-[13px]"><thead className="text-left text-muted"><tr><th className="pr-4 font-medium">Type</th><th className="pr-4 font-medium">Name</th><th className="font-medium">Value</th></tr></thead>
                    <tbody><tr><td className="pr-4">CNAME</td><td className="pr-4">{d.hostname.split(".")[0]}</td><td>cname.vercel-dns.com</td></tr></tbody></table>
                  <p className="mt-2 text-muted">Then press Check. It can take a few minutes to an hour.</p>
                </div>
              )}
            </div>
          ))}
          {list.length === 0 && <div className="rounded-xl bg-white p-8 text-center text-muted ring-1 ring-border">No domains yet.</div>}
        </section>
        {manage && (plan.domains > 0 ? (
          <form action={addDomainAction} className="h-fit space-y-4 rounded-xl bg-white p-5 ring-1 ring-border">
            <div className="flex items-baseline justify-between"><h2 className="display-sm text-2xl">Add a domain</h2><span className="text-sm text-muted">{list.length} of {plan.domains}</span></div>
            <div><label className="label" htmlFor="h">Subdomain</label><input id="h" name="hostname" required placeholder="go.yourbrand.com" className="input font-mono" /><p className="hint">Use a subdomain (go., qr., link.) so your main website isn&apos;t affected.</p></div>
            <Submit className="btn-primary w-full">Add domain</Submit>
          </form>
        ) : (
          <div className="ink-sheen h-fit rounded-xl p-6 text-white">
            <h2 className="display-sm text-2xl">Links with your name on them</h2>
            <p className="mt-2 text-white/70">Custom short domains are on Growth (1 domain) and Scale (5 domains).</p>
            <Link href="/dashboard/billing" className="btn-primary mt-4">See plans</Link>
          </div>
        ))}
      </div>
    </div>
  );
}
