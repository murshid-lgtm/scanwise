import { and, desc, eq, gte, lt, sql } from "drizzle-orm";
import { db, expenses } from "@core/db";
import { requireOwnedRestaurant } from "@/lib/restaurant/access";
import { fmt } from "@/lib/restaurant/money";
import { EXPENSE_CATEGORIES } from "@/lib/restaurant/constants";
import { businessDate } from "@/lib/restaurant/time";
import { Flash } from "@core/components/ui/Flash";
import { Submit, ConfirmSubmit, ImageInput } from "@core/components/ui/forms";
import { addExpenseAction, deleteExpenseAction } from "../../actions";

const nextMonth = (m: string) => { const [y, mo] = m.split("-").map(Number); return mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, "0")}`; };
const prevMonth = (m: string) => { const [y, mo] = m.split("-").map(Number); return mo === 1 ? `${y - 1}-12` : `${y}-${String(mo - 1).padStart(2, "0")}`; };

export default async function Expenses({ params, searchParams }: { params: Promise<{ rid: string }>; searchParams: Promise<{ ok?: string; error?: string; month?: string }> }) {
  const { rid } = await params;
  const sp = await searchParams;
  const { restaurant: r } = await requireOwnedRestaurant(rid);
  const today = businessDate(r.timezone);
  const month = /^\d{4}-\d{2}$/.test(sp.month ?? "") ? sp.month! : today.slice(0, 7);
  const range = and(eq(expenses.restaurantId, rid), gte(expenses.date, `${month}-01`), lt(expenses.date, `${nextMonth(month)}-01`));
  const list = await db.select().from(expenses).where(range).orderBy(desc(expenses.date), desc(expenses.createdAt));
  const byCat = await db.select({ category: expenses.category, n: sql<number>`sum(${expenses.amount})::int` }).from(expenses).where(range).groupBy(expenses.category).orderBy(sql`2 desc`);
  const total = byCat.reduce((a, c) => a + c.n, 0);
  const base = `/restaurants/${rid}/expenses`;
  return (
    <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
      <div>
        <Flash ok={sp.ok} error={sp.error} />
        <div className="mb-4 flex items-center gap-2">
          <a href={`${base}?month=${prevMonth(month)}`} className="btn-ghost btn-sm" aria-label="Previous month">←</a>
          <p className="font-semibold">{new Date(`${month}-15`).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</p>
          <a href={`${base}?month=${nextMonth(month)}`} className="btn-ghost btn-sm" aria-label="Next month">→</a>
          <p className="ml-auto font-semibold">{fmt(total)}</p>
        </div>
        <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-border">
          <table className="w-full text-sm">
            <thead className="text-left text-muted"><tr className="border-b border-border">{["Date", "Category", "Supplier / note", "Paid by", "Amount", ""].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-border">
              {list.map((e) => (
                <tr key={e.id}>
                  <td className="px-4 py-2.5 whitespace-nowrap">{e.date}</td><td className="px-4 py-2.5">{e.category}</td>
                  <td className="px-4 py-2.5">{[e.supplier, e.description].filter(Boolean).join(" · ")}{e.receipt && <a href={e.receipt} target="_blank" className="ml-2 text-xs underline">receipt</a>}</td>
                  <td className="px-4 py-2.5 capitalize">{e.method}</td><td className="px-4 py-2.5 tabular-nums">{fmt(e.amount)}</td>
                  <td className="px-2"><form action={deleteExpenseAction.bind(null, rid, e.id)}><ConfirmSubmit message="Delete this expense?">×</ConfirmSubmit></form></td>
                </tr>
              ))}
              {list.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted">No expenses this month.</td></tr>}
            </tbody>
          </table>
        </div>
        {byCat.length > 0 && (
          <div className="mt-5 rounded-xl bg-white p-5 ring-1 ring-border">
            <p className="mb-3 font-semibold">By category</p>
            {byCat.map((c) => <div key={c.category} className="mb-2"><div className="flex justify-between text-sm"><span>{c.category}</span><span className="tabular-nums">{fmt(c.n)}</span></div><div className="mt-1 h-2 rounded-full bg-surface"><div className="h-full rounded-full bg-ink" style={{ width: `${(c.n / total) * 100}%` }} /></div></div>)}
          </div>
        )}
      </div>
      <form action={addExpenseAction.bind(null, rid)} className="h-fit space-y-4 rounded-xl bg-white p-5 ring-1 ring-border">
        <h2 className="display-sm text-2xl">Add an expense</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="x-date">Date</label><input id="x-date" name="date" type="date" defaultValue={today} className="input" required /></div>
          <div><label className="label" htmlFor="x-amount">Amount (QAR)</label><input id="x-amount" name="amount" inputMode="decimal" className="input" required /></div>
        </div>
        <div><label className="label" htmlFor="x-cat">Category</label><select id="x-cat" name="category" className="input">{EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
        <div><label className="label" htmlFor="x-sup">Supplier</label><input id="x-sup" name="supplier" className="input" /></div>
        <div><label className="label" htmlFor="x-desc">Note</label><input id="x-desc" name="description" className="input" /></div>
        <div><label className="label" htmlFor="x-method">Paid by</label><select id="x-method" name="method" className="input"><option value="cash">Cash from the drawer</option><option value="bank">Bank transfer</option><option value="card">Company card</option></select><p className="hint">Cash from the drawer is taken off the cash expected at the day close.</p></div>
        <ImageInput name="receipt" label="Receipt" max={1200} />
        <Submit>Add expense</Submit>
      </form>
    </div>
  );
}
