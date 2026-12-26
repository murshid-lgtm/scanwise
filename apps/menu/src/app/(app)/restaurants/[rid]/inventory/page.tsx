import { and, asc, desc, eq } from "drizzle-orm";
import { db, inventoryItems, stockMoves } from "@core/db";
import { requireOwnedRestaurant } from "@/lib/restaurant/access";
import { fmt } from "@/lib/restaurant/money";
import { UNITS, COGS_CATEGORIES } from "@/lib/restaurant/constants";
import { fmtDateTime } from "@/lib/restaurant/time";
import { Flash, type Flashy } from "@core/components/ui/Flash";
import { Submit } from "@core/components/ui/forms";
import { addIngredientAction, updateIngredientAction, stockMoveAction } from "../../actions";

const n2 = (v: number) => Math.round(v * 100) / 100;

export default async function Inventory({ params, searchParams }: { params: Promise<{ rid: string }>; searchParams: Flashy }) {
  const { rid } = await params;
  const sp = await searchParams;
  const { restaurant: r } = await requireOwnedRestaurant(rid);
  const list = await db.select().from(inventoryItems).where(eq(inventoryItems.restaurantId, rid)).orderBy(desc(inventoryItems.active), asc(inventoryItems.name));
  const moves = await db.select({ m: stockMoves, name: inventoryItems.name, unit: inventoryItems.unit }).from(stockMoves).innerJoin(inventoryItems, eq(stockMoves.inventoryItemId, inventoryItems.id))
    .where(and(eq(stockMoves.restaurantId, rid))).orderBy(desc(stockMoves.createdAt)).limit(40);
  const value = list.filter((i) => i.active).reduce((a, i) => a + Math.max(0, i.onHand) * i.unitCost * 100, 0);
  const active = list.filter((i) => i.active);

  return (
    <div className="space-y-5">
      <Flash {...sp} />
      <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-border">
          <div className="flex items-center justify-between p-4"><p className="font-semibold">Ingredients</p><p className="text-sm text-muted">Stock value {fmt(Math.round(value))}</p></div>
          <table className="w-full text-sm">
            <thead className="text-left text-muted"><tr className="border-y border-border">{["Ingredient", "On hand", "Cost / unit", "Reorder at", ""].map((h) => <th key={h} className="px-4 py-2 font-medium">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-border">
              {list.map((i) => {
                const low = i.reorderLevel > 0 && i.onHand <= i.reorderLevel;
                return (
                  <tr key={i.id} className={i.active ? "" : "text-muted"}>
                    <td colSpan={5} className="p-0">
                      <form action={updateIngredientAction.bind(null, rid, i.id)} className="grid grid-cols-[1.4fr_1fr_1fr_1fr_auto] items-center gap-2 px-4 py-2">
                        <input name="name" defaultValue={i.name} aria-label="Name" className="input h-9" />
                        <span className={`tabular-nums ${low ? "font-semibold text-danger" : ""}`}>{n2(i.onHand)} {i.unit}{low ? " · low" : ""}</span>
                        <input name="unitCost" type="number" step="any" min={0} defaultValue={i.unitCost} aria-label={`Cost per ${i.unit}`} className="input h-9" />
                        <input name="reorderLevel" type="number" step="any" min={0} defaultValue={i.reorderLevel} aria-label="Reorder level" className="input h-9" />
                        <span className="flex items-center gap-2"><label className="flex items-center gap-1 text-xs"><input type="checkbox" name="active" defaultChecked={i.active} />Use</label><Submit className="btn-ghost btn-sm" pending="…">Save</Submit></span>
                      </form>
                    </td>
                  </tr>
                );
              })}
              {list.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-muted">No ingredients yet. Add the ones your recipes use.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="space-y-5">
          {active.length > 0 && (
            <form action={stockMoveAction.bind(null, rid)} className="space-y-3 rounded-xl bg-white p-5 ring-1 ring-border">
              <h2 className="display-sm text-2xl">Record stock</h2>
              <div className="grid grid-cols-3 gap-2 text-sm">
                {[["purchase", "Delivery"], ["waste", "Waste"], ["count", "Count"]].map(([v, l], i) => <label key={v} className="flex cursor-pointer items-center justify-center rounded-full bg-surface py-2 font-medium has-[:checked]:bg-ink has-[:checked]:text-white"><input type="radio" name="kind" value={v} defaultChecked={i === 0} className="sr-only" />{l}</label>)}
              </div>
              <select name="inventoryItemId" aria-label="Ingredient" className="input">{active.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)}</select>
              <div className="grid grid-cols-2 gap-2"><input name="qty" type="number" step="any" min={0} placeholder="Quantity" aria-label="Quantity" className="input" required /><input name="paid" inputMode="decimal" placeholder="Paid (QAR) — deliveries" aria-label="Amount paid" className="input" /></div>
              <input name="supplier" placeholder="Supplier (deliveries)" aria-label="Supplier" className="input" />
              <input name="note" placeholder="Note (waste reason)" aria-label="Note" className="input" />
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="expense" defaultChecked className="size-4" />Also add the delivery to expenses as</label>
              <div className="grid grid-cols-2 gap-2"><select name="category" aria-label="Expense category" className="input h-10">{COGS_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select><select name="method" aria-label="Paid by" className="input h-10"><option value="cash">Cash</option><option value="bank">Bank</option><option value="card">Card</option></select></div>
              <p className="hint">Delivery adds stock and updates the average cost. Count sets what&apos;s really on the shelf.</p>
              <Submit>Record</Submit>
            </form>
          )}
          <form action={addIngredientAction.bind(null, rid)} className="space-y-3 rounded-xl bg-white p-5 ring-1 ring-border">
            <h2 className="display-sm text-2xl">Add an ingredient</h2>
            <input name="name" placeholder="e.g. Basmati rice" aria-label="Ingredient name" className="input" required />
            <div className="grid grid-cols-2 gap-2">
              <select name="unit" aria-label="Unit" className="input">{UNITS.map((u) => <option key={u}>{u}</option>)}</select>
              <input name="unitCost" type="number" step="any" min={0} placeholder="Cost per unit (QAR)" aria-label="Cost per unit" className="input" required />
              <input name="onHand" type="number" step="any" min={0} placeholder="On hand now" aria-label="On hand" className="input" />
              <input name="reorderLevel" type="number" step="any" min={0} placeholder="Reorder at" aria-label="Reorder level" className="input" />
            </div>
            <p className="hint">Cost per gram is tiny: 8 QAR per kg = 0.008 per g.</p>
            <Submit>Add</Submit>
          </form>
        </div>
      </div>
      <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-border">
        <p className="p-4 font-semibold">Recent stock movements</p>
        <table className="w-full text-sm">
          <tbody className="divide-y divide-border">
            {moves.map(({ m, name, unit }) => (
              <tr key={m.id}><td className="px-4 py-2 text-muted whitespace-nowrap">{fmtDateTime(m.createdAt, r.timezone)}</td><td className="px-4 py-2 capitalize">{m.reason}</td><td className="px-4 py-2">{name}</td><td className={`px-4 py-2 tabular-nums ${m.qty < 0 ? "text-danger" : "text-success"}`}>{m.qty > 0 ? "+" : ""}{n2(m.qty)} {unit}</td><td className="px-4 py-2 tabular-nums">{m.value ? fmt(m.value) : ""}</td><td className="px-4 py-2 text-muted">{m.note}</td></tr>
            ))}
            {moves.length === 0 && <tr><td className="px-4 py-6 text-center text-muted">Nothing yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
