import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db, menuItems, menuCategories, modifierGroups, modifierOptions, recipeLines, inventoryItems } from "@/db";
import { requireOwnedRestaurant } from "@/lib/restaurant/access";
import { fmt, amount } from "@/lib/restaurant/money";
import { DIET_TAGS, TAG_LABEL, ALLERGENS } from "@/lib/restaurant/constants";
import { Flash, type Flashy } from "@/components/rest/Flash";
import { Submit, ConfirmSubmit, ImageInput } from "@/components/rest/ui";
import { Icon } from "@/components/dash/icons";
import { updateItemAction, deleteItemAction, addGroupAction, deleteGroupAction, addOptionAction, deleteOptionAction, setRecipeLineAction, deleteRecipeLineAction } from "../../../actions";

export default async function ItemPage({ params, searchParams }: { params: Promise<{ rid: string; iid: string }>; searchParams: Flashy }) {
  const { rid, iid } = await params;
  const sp = await searchParams;
  await requireOwnedRestaurant(rid);
  if (!/^[0-9a-f-]{36}$/i.test(iid)) notFound();
  const [it] = await db.select().from(menuItems).where(and(eq(menuItems.id, iid), eq(menuItems.restaurantId, rid)));
  if (!it) notFound();
  const cats = await db.select().from(menuCategories).where(eq(menuCategories.restaurantId, rid)).orderBy(asc(menuCategories.sortOrder));
  const groups = await db.select().from(modifierGroups).where(eq(modifierGroups.itemId, iid)).orderBy(asc(modifierGroups.sortOrder), asc(modifierGroups.name));
  const options = groups.length ? await db.select().from(modifierOptions).where(inArray(modifierOptions.groupId, groups.map((g) => g.id))).orderBy(asc(modifierOptions.sortOrder)) : [];
  const recipe = await db.select({ line: recipeLines, ing: inventoryItems }).from(recipeLines).innerJoin(inventoryItems, eq(recipeLines.inventoryItemId, inventoryItems.id)).where(eq(recipeLines.menuItemId, iid));
  const ingredients = await db.select().from(inventoryItems).where(and(eq(inventoryItems.restaurantId, rid), eq(inventoryItems.active, true))).orderBy(asc(inventoryItems.name));
  const cost = Math.round(recipe.reduce((a, r) => a + r.line.qty * r.ing.unitCost * 100, 0));
  const margin = it.price - cost;
  const base = `/dashboard/restaurants/${rid}/menu`;

  return (
    <div>
      <Link href={base} className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"><Icon name="arrow" className="size-4 rotate-180" />Menu</Link>
      <Flash {...sp} />
      <div className="grid gap-5 xl:grid-cols-[1.3fr_1fr]">
        <form action={updateItemAction.bind(null, rid, iid)} className="space-y-5 rounded-xl bg-white p-5 ring-1 ring-border">
          <h2 className="display-sm text-2xl">{it.name}</h2>
          <ImageInput name="image" current={it.image} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="i-name">Name</label><input id="i-name" name="name" defaultValue={it.name} className="input" required maxLength={80} /></div>
            <div><label className="label" htmlFor="i-ar">Arabic name</label><input id="i-ar" name="nameAr" dir="rtl" defaultValue={it.nameAr ?? ""} className="input" maxLength={80} /></div>
            <div><label className="label" htmlFor="i-desc">Description</label><textarea id="i-desc" name="description" defaultValue={it.description ?? ""} className="input" maxLength={400} /></div>
            <div><label className="label" htmlFor="i-desc-ar">Arabic description</label><textarea id="i-desc-ar" name="descriptionAr" dir="rtl" defaultValue={it.descriptionAr ?? ""} className="input" maxLength={400} /></div>
            <div><label className="label" htmlFor="i-price">Price (QAR)</label><input id="i-price" name="price" inputMode="decimal" defaultValue={amount(it.price)} className="input" required /></div>
            <div><label className="label" htmlFor="i-cat">Section</label><select id="i-cat" name="categoryId" defaultValue={it.categoryId} className="input">{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div><label className="label" htmlFor="i-cal">Calories (optional)</label><input id="i-cal" name="calories" type="number" min={0} defaultValue={it.calories ?? ""} className="input" /></div>
          </div>
          <fieldset>
            <legend className="label">Diet and allergens</legend>
            <div className="flex flex-wrap gap-2">
              {DIET_TAGS.map((t) => (
                <label key={t} className="flex cursor-pointer items-center gap-2 rounded-full bg-surface px-3 py-1.5 text-sm has-[:checked]:bg-ink has-[:checked]:text-white">
                  <input type="checkbox" name={`tag:${t}`} defaultChecked={it.tags.includes(t)} className="sr-only" />{ALLERGENS.includes(t) ? "Contains " : ""}{TAG_LABEL[t].en.toLowerCase()}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="flex flex-wrap gap-5 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" name="active" defaultChecked={it.active} className="size-4" />Show on menu</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="featured" defaultChecked={it.featured} className="size-4" />Feature at the top</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="soldOut" defaultChecked={it.soldOut} className="size-4" />Sold out</label>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
            <Submit>Save dish</Submit>
          </div>
        </form>

        <div className="space-y-5">
          <section className="rounded-xl bg-white p-5 ring-1 ring-border">
            <h3 className="font-semibold">Choices and add-ons</h3>
            <p className="mt-1 text-sm text-muted">e.g. Size (pick 1), Extras (pick up to 3). Guests must pick at least the minimum.</p>
            <div className="mt-4 space-y-4">
              {groups.map((g) => (
                <div key={g.id} className="rounded-lg bg-surface p-3">
                  <div className="flex items-center gap-2">
                    <p className="font-medium">{g.name} {g.nameAr && <span dir="rtl" className="text-muted">· {g.nameAr}</span>}</p>
                    <span className="text-xs text-muted">{g.minSelect ? `required, ` : "optional, "}up to {g.maxSelect}</span>
                    <form action={deleteGroupAction.bind(null, rid, iid, g.id)} className="ml-auto"><ConfirmSubmit message={`Remove ${g.name}?`}>Remove</ConfirmSubmit></form>
                  </div>
                  <ul className="mt-2 space-y-1 text-sm">
                    {options.filter((o) => o.groupId === g.id).map((o) => (
                      <li key={o.id} className="flex items-center gap-2 rounded bg-white px-2 py-1">{o.name}{o.nameAr && <span dir="rtl" className="text-muted">{o.nameAr}</span>}<span className="ml-auto text-muted">{o.price ? `+${fmt(o.price)}` : "free"}</span>
                        <form action={deleteOptionAction.bind(null, rid, iid, o.id)}><button className="px-1 text-muted hover:text-danger" aria-label={`Remove ${o.name}`}>×</button></form></li>
                    ))}
                  </ul>
                  <form action={addOptionAction.bind(null, rid, iid, g.id)} className="mt-2 flex flex-wrap gap-2">
                    <input name="name" placeholder="Option" aria-label={`New option for ${g.name}`} className="input h-9 min-w-24 flex-1" required />
                    <input name="nameAr" placeholder="عربي" dir="rtl" aria-label="Arabic option name" className="input h-9 w-24" />
                    <input name="price" placeholder="+0" aria-label="Extra price" inputMode="decimal" className="input h-9 w-20" />
                    <Submit className="btn-dark btn-sm" pending="…">Add</Submit>
                  </form>
                </div>
              ))}
            </div>
            <form action={addGroupAction.bind(null, rid, iid)} className="mt-4 flex flex-wrap items-end gap-2 border-t border-border pt-4">
              <div className="min-w-32 flex-1"><label className="label" htmlFor="g-name">New choice</label><input id="g-name" name="name" className="input h-10" placeholder="e.g. Size" required /></div>
              <div><label className="label" htmlFor="g-ar">Arabic</label><input id="g-ar" name="nameAr" dir="rtl" className="input h-10 w-24" /></div>
              <div><label className="label" htmlFor="g-min">Min</label><input id="g-min" name="min" type="number" min={0} defaultValue={0} className="input h-10 w-16" /></div>
              <div><label className="label" htmlFor="g-max">Max</label><input id="g-max" name="max" type="number" min={1} defaultValue={1} className="input h-10 w-16" /></div>
              <Submit className="btn-secondary btn-sm h-10">Add choice</Submit>
            </form>
          </section>

          <section className="rounded-xl bg-white p-5 ring-1 ring-border">
            <h3 className="font-semibold">Recipe and food cost</h3>
            <p className="mt-1 text-sm text-muted">What one portion uses. Selling it takes these amounts out of stock and records the cost.</p>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-surface p-3"><p className="text-xs text-muted">Cost</p><p className="font-semibold">{fmt(cost)}</p></div>
              <div className="rounded-lg bg-surface p-3"><p className="text-xs text-muted">Food cost</p><p className={`font-semibold ${it.price && cost / it.price > 0.35 ? "text-danger" : ""}`}>{it.price ? Math.round((cost / it.price) * 100) : 0}%</p></div>
              <div className="rounded-lg bg-surface p-3"><p className="text-xs text-muted">Margin</p><p className="font-semibold">{fmt(margin)}</p></div>
            </div>
            <ul className="mt-3 divide-y divide-border text-sm">
              {recipe.map(({ line, ing }) => (
                <li key={line.id} className="flex items-center gap-2 py-2">{line.qty} {ing.unit} {ing.name}<span className="ml-auto text-muted">{fmt(Math.round(line.qty * ing.unitCost * 100))}</span>
                  <form action={deleteRecipeLineAction.bind(null, rid, iid, line.id)}><button className="px-1 text-muted hover:text-danger" aria-label={`Remove ${ing.name}`}>×</button></form></li>
              ))}
            </ul>
            {ingredients.length ? (
              <form action={setRecipeLineAction.bind(null, rid, iid)} className="mt-3 flex flex-wrap gap-2">
                <select name="inventoryItemId" aria-label="Ingredient" className="input h-10 min-w-40 flex-1">{ingredients.map((g) => <option key={g.id} value={g.id}>{g.name} ({g.unit})</option>)}</select>
                <input name="qty" type="number" step="any" min={0} placeholder="Qty" aria-label="Quantity per portion" className="input h-10 w-24" required />
                <Submit className="btn-dark btn-sm h-10" pending="…">Add</Submit>
              </form>
            ) : <p className="mt-3 text-sm text-muted">Add ingredients under <Link className="font-semibold text-ink underline" href={`/dashboard/restaurants/${rid}/inventory`}>Stock</Link> first.</p>}
          </section>

          <form action={deleteItemAction.bind(null, rid, iid)} className="text-right"><ConfirmSubmit message={`Delete ${it.name}? Past bills keep their lines.`}>Delete this dish</ConfirmSubmit></form>
        </div>
      </div>
    </div>
  );
}
