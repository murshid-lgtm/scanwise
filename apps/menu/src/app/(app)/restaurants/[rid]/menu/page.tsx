import Link from "next/link";
import { and, eq, ne } from "drizzle-orm";
import { db, restaurants } from "@core/db";
import { syncMenuAction, unlinkMenuAction } from "../../branch-actions";
import { requireOwnedRestaurant } from "@/lib/restaurant/access";
import { loadMenu } from "@/lib/restaurant/menu";
import { recipeCosts } from "@/lib/restaurant/ordering";
import { fmt, amount } from "@/lib/restaurant/money";
import { Flash, type Flashy } from "@core/components/ui/Flash";
import { Submit, ConfirmSubmit } from "@core/components/ui/forms";
import { Icon } from "@core/components/icons";
import {
  addCategoryAction, updateCategoryAction, moveCategoryAction, deleteCategoryAction, addItemAction, toggleSoldOutAction, moveItemAction, loadDemoMenuAction,
} from "../../actions";

export default async function MenuPage({ params, searchParams }: { params: Promise<{ rid: string }>; searchParams: Flashy }) {
  const { rid } = await params;
  const sp = await searchParams;
  const { restaurant: r } = await requireOwnedRestaurant(rid);
  const menu = await loadMenu(rid, r.timezone, { all: true });
  const costs = await recipeCosts(menu.flatMap((c) => c.items.map((i) => i.id)));
  const base = `/restaurants/${rid}/menu`;
  const others = await db.select({ id: restaurants.id, name: restaurants.name }).from(restaurants).where(and(eq(restaurants.ownerId, r.ownerId), ne(restaurants.id, rid)));
  const source = others.find((o) => o.id === r.menuSourceId);

  return (
    <div>
      <Flash {...sp} />
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <p className="max-w-xl text-sm text-muted">Sections appear in this order on the guest menu. Give a section hours (e.g. Breakfast 07:00–12:00) and guests can only order it then. Changes show on every table immediately — no reprinting.</p>
        {menu.length === 0 && <form action={loadDemoMenuAction.bind(null, rid)}><Submit className="btn-secondary btn-sm">Add a sample menu</Submit></form>}
      </div>

      {others.length > 0 && (
        <form action={syncMenuAction.bind(null, rid)} className="mb-5 flex flex-wrap items-end gap-3 rounded-xl bg-white p-4 ring-1 ring-border">
          <div className="min-w-0 flex-1 basis-64">
            <p className="font-semibold">{source ? `Follows ${source.name}'s menu` : "Share a menu between branches"}</p>
            <p className="text-sm text-muted">{source ? "Sync to bring in new dishes, photos, descriptions and add-ons. This branch keeps its own prices unless you tick the box." : "Copy dishes, sections and add-ons from another of your restaurants, then sync any time it changes."}</p>
          </div>
          <select name="sourceId" defaultValue={source?.id ?? others[0].id} aria-label="Copy from" className="input h-10 w-auto">{others.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>
          <label className="flex h-10 items-center gap-2 text-sm"><input type="checkbox" name="prices" className="accent-ink" />Also copy prices</label>
          <Submit className="btn-dark btn-sm h-10">{source ? "Sync now" : "Copy menu"}</Submit>
          {source && <button formAction={unlinkMenuAction.bind(null, rid)} className="btn-ghost btn-sm h-10">Stop following</button>}
        </form>
      )}

      <div className="space-y-5">
        {menu.map((c, ci) => (
          <section key={c.id} className="rounded-xl bg-white ring-1 ring-border">
            <details className="group border-b border-border p-4">
              <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3">
                <h2 className="display-sm text-2xl">{c.name}</h2>
                {c.nameAr && <span dir="rtl" className="text-muted">{c.nameAr}</span>}
                {(c.availableFrom && c.availableTo) && <span className="chip bg-surface text-muted">{c.availableFrom}–{c.availableTo}</span>}
                {!c.active && <span className="chip bg-[#fff1cc] text-warning">Hidden</span>}
                <span className="ml-auto flex items-center gap-1">
                  <span className="text-sm text-muted group-open:hidden">Edit section</span>
                </span>
              </summary>
              <div className="mt-4 flex flex-wrap items-end gap-3">
                <form action={updateCategoryAction.bind(null, rid, c.id)} className="flex flex-wrap items-end gap-3">
                  <div><label className="label">Name</label><input name="name" defaultValue={c.name} className="input w-48" required /></div>
                  <div><label className="label">Arabic name</label><input name="nameAr" dir="rtl" defaultValue={c.nameAr ?? ""} className="input w-48" /></div>
                  <div><label className="label">Served from</label><input name="from" type="time" defaultValue={c.availableFrom ?? ""} className="input w-32" /></div>
                  <div><label className="label">until</label><input name="to" type="time" defaultValue={c.availableTo ?? ""} className="input w-32" /></div>
                  <label className="flex h-12 items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={c.active} className="size-4" />Show on menu</label>
                  <Submit className="btn-dark">Save</Submit>
                </form>
                <form action={moveCategoryAction.bind(null, rid, c.id, "up")}><button className="btn-ghost btn-sm" disabled={ci === 0} aria-label="Move section up">↑</button></form>
                <form action={moveCategoryAction.bind(null, rid, c.id, "down")}><button className="btn-ghost btn-sm" disabled={ci === menu.length - 1} aria-label="Move section down">↓</button></form>
                <form action={deleteCategoryAction.bind(null, rid, c.id)}><ConfirmSubmit message={`Delete ${c.name} and its ${c.items.length} dishes?`}>Delete section</ConfirmSubmit></form>
              </div>
            </details>

            <ul className="divide-y divide-border">
              {c.items.map((i, ii) => {
                const cost = costs.get(i.id);
                return (
                  <li key={i.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {i.image ? <img src={i.image} alt="" className="size-12 rounded-md object-cover" /> : <span className="size-12 rounded-md bg-surface" />}
                    <Link href={`${base}/${i.id}`} className="min-w-0 flex-1">
                      <p className="truncate font-medium">{i.name} {!i.active && <span className="chip bg-surface text-muted">Hidden</span>} {i.featured && <span className="chip bg-accent-soft text-accent-ink">Featured</span>}</p>
                      <p className="truncate text-sm text-muted">{i.nameAr ? <><bdi>{i.nameAr}</bdi> · </> : null}{i.groups.length ? `${i.groups.length} choice${i.groups.length > 1 ? "s" : ""} · ` : ""}{cost ? `cost ${fmt(cost)} (${Math.round((cost / i.price) * 100)}%)` : "no recipe"}</p>
                    </Link>
                    <span className="w-28 text-right font-semibold tabular-nums">{fmt(i.price)}</span>
                    <form action={toggleSoldOutAction.bind(null, rid, i.id)}>
                      <button className={`chip h-8 px-3 ${i.soldOut ? "bg-danger text-white" : "bg-surface text-muted hover:bg-accent-soft"}`} aria-pressed={i.soldOut}>{i.soldOut ? "Sold out" : "Available"}</button>
                    </form>
                    <form action={moveItemAction.bind(null, rid, i.id, "up")}><button className="btn-ghost btn-sm px-2" disabled={ii === 0} aria-label={`Move ${i.name} up`}>↑</button></form>
                    <form action={moveItemAction.bind(null, rid, i.id, "down")}><button className="btn-ghost btn-sm px-2" disabled={ii === c.items.length - 1} aria-label={`Move ${i.name} down`}>↓</button></form>
                    <Link href={`${base}/${i.id}`} className="btn-secondary btn-sm"><Icon name="edit" className="size-4" />Edit</Link>
                  </li>
                );
              })}
            </ul>
            <form action={addItemAction.bind(null, rid, c.id)} className="flex flex-wrap items-center gap-2 border-t border-border bg-surface/50 p-3">
              <input name="name" placeholder={`New dish in ${c.name}`} aria-label={`New dish in ${c.name}`} className="input h-10 min-w-48 flex-1" required maxLength={80} />
              <input name="price" placeholder="Price" aria-label="Price" inputMode="decimal" className="input h-10 w-28" required />
              <input type="hidden" name="edit" value="on" />
              <Submit className="btn-dark btn-sm" pending="Adding…">Add dish</Submit>
            </form>
          </section>
        ))}
      </div>

      <form action={addCategoryAction.bind(null, rid)} className="mt-5 flex flex-wrap items-end gap-3 rounded-xl border border-dashed border-ink/20 p-4">
        <div><label className="label" htmlFor="cat-name">New section</label><input id="cat-name" name="name" className="input w-56" placeholder="e.g. Starters" required /></div>
        <div><label className="label" htmlFor="cat-ar">Arabic name</label><input id="cat-ar" name="nameAr" dir="rtl" className="input w-56" placeholder="المقبلات" /></div>
        <Submit className="btn-primary">Add section</Submit>
      </form>
      <p className="mt-3 text-xs text-muted">Prices are in {r.currency}, e.g. {amount(3250)}.</p>
    </div>
  );
}
