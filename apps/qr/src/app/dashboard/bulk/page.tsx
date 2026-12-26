import Link from "next/link";
import { and, desc, eq, isNotNull, ne, sql } from "drizzle-orm";
import { db, codes } from "@core/db";
import { planOf, usage } from "@core/lib/codes";
import { PageHeader } from "@core/components/PageHeader";
import { requireWorkspace, can } from "@/lib/workspace";
import { BulkUpload } from "@/components/dash/BulkUpload";

export const metadata = { title: "Bulk create" };

export default async function Bulk() {
  const ws = await requireWorkspace();
  const plan = planOf(ws.owner);
  const left = Math.max(0, plan.dynamic - (await usage(ws.owner.id)).dynamic);
  const batches = await db.select({ batch: codes.batch, n: sql<number>`count(*)::int`, at: sql<Date>`min(${codes.createdAt})` }).from(codes)
    .where(and(eq(codes.userId, ws.owner.id), isNotNull(codes.batch), ne(codes.status, "deleted"))).groupBy(codes.batch).orderBy(desc(sql`3`)).limit(20);
  return (
    <div className="space-y-6">
      <PageHeader title="Bulk create" subtitle="One editable QR code per row of a spreadsheet: a code for every product, table, flyer or branch. Download them all in one ZIP." />
      {ws.owner.plan === "free" ? (
        <div className="ink-sheen rounded-xl p-6 text-white"><h2 className="display-sm text-2xl">Make hundreds of codes at once</h2><p className="mt-2 max-w-xl text-white/70">Upload a CSV with a name and a link on each row. Bulk create is on every paid plan.</p><Link href="/dashboard/billing" className="btn-primary mt-4">See plans</Link></div>
      ) : can.edit(ws.role) ? <BulkUpload left={left} /> : <p className="rounded-lg bg-surface p-4 text-sm text-muted">Your role can&apos;t make codes.</p>}
      {batches.length > 0 && (
        <section className="rounded-xl bg-white p-5 ring-1 ring-border">
          <h2 className="display-sm text-2xl">Earlier uploads</h2>
          <ul className="mt-3 divide-y divide-border text-sm">
            {batches.map((b) => (
              <li key={b.batch} className="flex flex-wrap items-center gap-3 py-2.5">
                <span className="font-semibold">{b.batch!.split("·")[0]}</span><span className="text-muted">{b.n} codes · {new Date(b.at).toLocaleDateString("en", { dateStyle: "medium" })}</span>
                <a href={`/api/codes/bulk/${encodeURIComponent(b.batch!)}`} className="btn-secondary btn-sm ms-auto">Download ZIP</a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
