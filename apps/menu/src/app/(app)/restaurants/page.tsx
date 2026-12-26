import Link from "next/link";
import { eq, desc } from "drizzle-orm";
import { db, restaurants } from "@core/db";
import { requireUser } from "@core/lib/codes";
import { menuPlanOf } from "@core/lib/plans";
import { PageHeader } from "@core/components/PageHeader";
import { Icon } from "@core/components/icons";
import { Flash, type Flashy } from "@core/components/ui/Flash";
import { Submit } from "@core/components/ui/forms";
import { createRestaurantAction } from "./actions";

export const metadata = { title: "Restaurants" };

export default async function Restaurants({ searchParams }: { searchParams: Flashy }) {
  const u = await requireUser();
  const sp = await searchParams;
  const list = await db.select().from(restaurants).where(eq(restaurants.ownerId, u.id)).orderBy(desc(restaurants.createdAt));
  const plan = menuPlanOf(u);
  const canAdd = list.length < plan.restaurants;

  const form = (
    <form action={createRestaurantAction} className="space-y-4">
      <div><label className="label" htmlFor="r-name">Restaurant name</label><input id="r-name" name="name" className="input" required maxLength={80} placeholder="e.g. Al Bidda Kitchen" /></div>
      <div><label className="label" htmlFor="r-tables">Tables to start with</label><input id="r-tables" name="tables" type="number" min={0} max={plan.tables} defaultValue={Math.min(6, plan.tables)} className="input w-32" /><p className="hint">Each table gets its own QR code. You can add more later.</p></div>
      <label className="flex items-center gap-3 text-sm"><input type="checkbox" name="demo" defaultChecked className="size-4 accent-[#18181b]" />Start with a sample menu (Arabic and English) to try it out</label>
      <Submit>Create restaurant</Submit>
    </form>
  );

  return (
    <div>
      <PageHeader title="Restaurants" subtitle="Digital menu, table ordering, kitchen screen, bills and accounting — on top of your QR codes." />
      {list.length > 1 && <Link href="/restaurants/group" className="btn-dark btn-sm mb-4">Group report: all {list.length} branches</Link>}
      <Flash {...sp} />
      {list.length === 0 ? (
        <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
          <div className="ink-sheen relative overflow-hidden rounded-xl p-8 text-white">
            <p className="text-sm text-white/60">Tablewise</p>
            <h2 className="display mt-2 text-4xl">Guests scan, order and pay at the table.</h2>
            <ul className="mt-6 space-y-3 text-white/80">
              {["A QR code per table, editable after printing", "Arabic and English menu with photos, allergens and add-ons", "Orders go straight to a kitchen screen", "Split the bill and pay by card, or pay the waiter", "Daily close, expenses, stock and recipe costs, Xero/QuickBooks export"].map((t) => (
                <li key={t} className="flex gap-3"><span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent text-ink"><Icon name="check" className="size-3" /></span>{t}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl bg-white p-6 ring-1 ring-border"><h2 className="display-sm mb-4 text-2xl">Set up your restaurant</h2>{form}</div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((r) => (
            <Link key={r.id} href={`/restaurants/${r.id}`} className="group rounded-xl bg-white p-5 ring-1 ring-border transition-shadow hover:shadow-card">
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {r.logo ? <img src={r.logo} alt="" className="size-12 rounded-lg object-cover" /> : <span className="grid size-12 place-items-center rounded-lg font-semibold" style={{ background: r.brandColor }}>{r.name.slice(0, 1)}</span>}
                <div className="min-w-0"><p className="truncate font-semibold">{r.name}</p>{r.nameAr && <p dir="rtl" className="truncate text-sm text-muted">{r.nameAr}</p>}</div>
                <Icon name="arrow" className="ml-auto size-5 text-muted transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
          {canAdd ? (
            <details className="rounded-xl bg-white p-5 ring-1 ring-border"><summary className="cursor-pointer font-semibold">+ Add another restaurant</summary><div className="mt-4">{form}</div></details>
          ) : (
            <div className="rounded-xl bg-surface p-5 text-sm text-muted">Your {plan.name} plan includes {plan.restaurants} restaurant{plan.restaurants > 1 ? "s" : ""}. <Link href="/billing" className="font-semibold text-ink underline">Upgrade</Link> to add more.</div>
          )}
        </div>
      )}
    </div>
  );
}
