import { notFound } from "next/navigation";
import { desc, ilike, or } from "drizzle-orm";
import { db, users } from "@core/db";
import { PLANS, PLAN_IDS, MENU_PLANS, MENU_PLAN_IDS } from "@core/lib/plans";
import { PageHeader } from "@core/components/PageHeader";
import { Flash } from "@core/components/ui/Flash";
import { setPlansAction } from "./actions";
import { isAdmin } from "@/lib/admin";

export const metadata = { title: "Admin", robots: { index: false } };

export default async function Admin({ searchParams }: { searchParams: Promise<{ q?: string; ok?: string; error?: string }> }) {
  if (!(await isAdmin())) notFound();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 100);
  const list = await db.select().from(users).where(q ? or(ilike(users.email, `%${q}%`), ilike(users.name, `%${q}%`)) : undefined).orderBy(desc(users.createdAt)).limit(50);
  const day = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");
  return (
    <div className="space-y-6">
      <PageHeader title="Customers and plans" subtitle="When someone pays for a plan (arranged on WhatsApp), find them here and switch the plan on." />
      <Flash ok={sp.ok} error={sp.error} />
      <form className="flex gap-2"><input name="q" defaultValue={q} placeholder="Search by email or name" aria-label="Search customers" className="input max-w-md" /><button className="btn-dark">Search</button></form>
      <div className="space-y-3">
        {list.map((u) => (
          <form key={u.id} action={setPlansAction.bind(null, u.id)} className="flex flex-wrap items-end gap-3 rounded-xl bg-white p-4 ring-1 ring-border">
            <div className="min-w-0 flex-1 basis-56"><p className="truncate font-semibold">{u.email}</p><p className="text-sm text-muted">{u.name ?? "—"} · joined {u.createdAt.toISOString().slice(0, 10)}</p></div>
            <div><label className="label" htmlFor={`p-${u.id}`}>ScanWise</label><select id={`p-${u.id}`} name="plan" defaultValue={u.plan} className="input h-10 w-auto">{PLAN_IDS.map((p) => <option key={p} value={p}>{PLANS[p].name}</option>)}</select></div>
            <div><label className="label" htmlFor={`m-${u.id}`}>Tablewise</label><select id={`m-${u.id}`} name="menuPlan" defaultValue={u.menuPlan} className="input h-10 w-auto">{MENU_PLAN_IDS.map((p) => <option key={p} value={p}>{MENU_PLANS[p].name}</option>)}</select></div>
            <div><label className="label" htmlFor={`i-${u.id}`}>Billing</label><select id={`i-${u.id}`} name="interval" defaultValue={u.planInterval ?? u.menuPlanInterval ?? "yearly"} className="input h-10 w-auto"><option value="monthly">Monthly</option><option value="yearly">Yearly</option></select></div>
            <div><label className="label" htmlFor={`u-${u.id}`}>Paid until</label><input id={`u-${u.id}`} name="until" type="date" defaultValue={day(u.menuPlanPeriodEnd ?? u.planPeriodEnd)} className="input h-10 w-auto" /></div>
            <button className="btn-primary h-10">Save</button>
          </form>
        ))}
        {list.length === 0 && <p className="text-muted">No one matches.</p>}
      </div>
    </div>
  );
}
