import "server-only";
import { and, asc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { db, tabs, payments, expenses, orderItems, diningTables, type Restaurant } from "@core/db";
import { DEFAULT_ACCOUNTS } from "./constants";
import { addDays } from "./time";
import { rangeBounds, type Range } from "./reports";

type Line = { date: string; narration: string; description: string; account: string; amount: number }; // + debit, − credit (minor units)

const csvCell = (v: string | number) => { const s = String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export const toCsv = (rows: (string | number)[][]) => rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
const money = (minor: number) => (minor / 100).toFixed(2);

function accounts(r: Restaurant) {
  return { ...DEFAULT_ACCOUNTS, ...Object.fromEntries(Object.entries(r.accountCodes).filter(([, v]) => v)), expenses: { ...DEFAULT_ACCOUNTS.expenses, ...(r.accountCodes.expenses ?? {}) } } as typeof DEFAULT_ACCOUNTS;
}

/** Double-entry lines: one balanced sales journal per business day, one entry per expense. */
export async function journal(r: Restaurant, range: Range) {
  const acc = accounts(r);
  const tz = r.timezone;
  const { start, end } = rangeBounds(range, tz);
  const day = sql<string>`to_char(${tabs.closedAt} at time zone ${tz}, 'YYYY-MM-DD')`;
  const closed = and(eq(tabs.restaurantId, r.id), eq(tabs.status, "closed"), gte(tabs.closedAt, start), lt(tabs.closedAt, end));
  const days = await db.select({ day, gross: sql<number>`sum(${tabs.subtotal})::int`, discount: sql<number>`sum(${tabs.discount})::int`, service: sql<number>`sum(${tabs.serviceCharge})::int`, tax: sql<number>`sum(${tabs.tax})::int`, total: sql<number>`sum(${tabs.total})::int` })
    .from(tabs).where(closed).groupBy(sql`1`).orderBy(sql`1`);
  const pays = await db.select({ day, method: payments.method, amount: sql<number>`sum(${payments.amount})::int`, tip: sql<number>`sum(${payments.tip})::int` })
    .from(payments).innerJoin(tabs, eq(payments.tabId, tabs.id)).where(and(closed, eq(payments.status, "succeeded"))).groupBy(sql`1`, sql`2`);
  const lines: Line[] = [];
  const methodAcc: Record<string, string> = { cash: acc.cash, card: acc.card, online: acc.online, other: acc.online };
  for (const d of days) {
    const n = `${r.name} sales ${d.day}`;
    const ps = pays.filter((p) => p.day === d.day);
    let paid = 0, tips = 0;
    for (const p of ps) { lines.push({ date: d.day, narration: n, description: `Takings: ${p.method}`, account: methodAcc[p.method], amount: p.amount + p.tip }); paid += p.amount; tips += p.tip; }
    if (d.total - paid > 0) lines.push({ date: d.day, narration: n, description: "Bills closed unpaid", account: acc.receivable, amount: d.total - paid });
    if (d.discount) lines.push({ date: d.day, narration: n, description: "Discounts", account: acc.discounts, amount: d.discount });
    lines.push({ date: d.day, narration: n, description: "Food & drink sales", account: acc.sales, amount: -d.gross });
    if (d.service) lines.push({ date: d.day, narration: n, description: "Service charge", account: acc.service, amount: -d.service });
    if (d.tax) lines.push({ date: d.day, narration: n, description: "Tax collected", account: acc.tax, amount: -d.tax });
    if (tips) lines.push({ date: d.day, narration: n, description: "Tips owed to staff", account: acc.tips, amount: -tips });
    // overpayment beyond total (shouldn't happen; payments are capped at the amount due) would unbalance: guard
    const bal = lines.filter((l) => l.narration === n).reduce((a, l) => a + l.amount, 0);
    if (bal !== 0) lines.push({ date: d.day, narration: n, description: "Rounding", account: acc.sales, amount: -bal });
  }
  const exp = await db.select().from(expenses).where(and(eq(expenses.restaurantId, r.id), gte(expenses.date, range.from), lt(expenses.date, addDays(range.to, 1)))).orderBy(asc(expenses.date));
  const payAcc: Record<string, string> = { cash: acc.cash, bank: acc.bank, card: acc.bank };
  for (const e of exp) {
    const n = `${e.category}${e.supplier ? ` · ${e.supplier}` : ""}`;
    lines.push({ date: e.date, narration: n, description: e.description ?? e.category, account: acc.expenses[e.category] ?? acc.expenses.Other, amount: e.amount });
    lines.push({ date: e.date, narration: n, description: `Paid by ${e.method}`, account: payAcc[e.method] ?? acc.cash, amount: -e.amount });
  }
  return lines;
}

export function xeroCsv(lines: Line[]) {
  return toCsv([["*Narration", "*Date", "Description", "*AccountCode", "*TaxRate", "*Amount"], ...lines.map((l) => [l.narration, l.date, l.description, l.account, "Tax Exempt", money(l.amount)])]);
}
export function quickbooksCsv(lines: Line[]) {
  const nos = new Map<string, number>();
  return toCsv([["Journal No", "Journal Date", "Account", "Debits", "Credits", "Description", "Name"], ...lines.map((l) => {
    const k = `${l.date}|${l.narration}`;
    if (!nos.has(k)) nos.set(k, nos.size + 1);
    return [nos.get(k)!, l.date, l.account, l.amount > 0 ? money(l.amount) : "", l.amount < 0 ? money(-l.amount) : "", l.description, l.narration];
  })]);
}

export async function billsCsv(r: Restaurant, range: Range) {
  const { start, end } = rangeBounds(range, r.timezone);
  const list = await db.select({ t: tabs, table: diningTables.label }).from(tabs).leftJoin(diningTables, eq(tabs.tableId, diningTables.id))
    .where(and(eq(tabs.restaurantId, r.id), eq(tabs.status, "closed"), gte(tabs.closedAt, start), lt(tabs.closedAt, end))).orderBy(asc(tabs.closedAt));
  const ids = list.map((x) => x.t.id);
  const pays = ids.length ? await db.select().from(payments).where(and(inArray(payments.tabId, ids), eq(payments.status, "succeeded"))) : [];
  return toCsv([["Invoice", "Closed at", "Table / customer", "Channel", "Subtotal", "Discount", "Service", "Tax", "Total", "Cash", "Card", "Online", "Other", "Tips"], ...list.map(({ t, table }) => {
    const p = pays.filter((x) => x.tabId === t.id);
    const by = (m: string) => money(p.filter((x) => x.method === m).reduce((a, x) => a + x.amount, 0));
    return [t.invoiceNo ?? "", t.closedAt!.toLocaleString("en-GB", { timeZone: r.timezone }), table ?? t.customerName ?? "Takeaway", t.channel, money(t.subtotal ?? 0), money(t.discount), money(t.serviceCharge ?? 0), money(t.tax ?? 0), money(t.total ?? 0), by("cash"), by("card"), by("online"), by("other"), money(p.reduce((a, x) => a + x.tip, 0))];
  })]);
}

export async function itemsCsv(r: Restaurant, range: Range) {
  const { start, end } = rangeBounds(range, r.timezone);
  const ids = db.select({ id: tabs.id }).from(tabs).where(and(eq(tabs.restaurantId, r.id), eq(tabs.status, "closed"), gte(tabs.closedAt, start), lt(tabs.closedAt, end)));
  const rows = await db.select({ name: orderItems.name, qty: sql<number>`sum(${orderItems.qty})::int`, revenue: sql<number>`sum(${orderItems.qty} * ${orderItems.unitPrice})::int`, cost: sql<number>`sum(${orderItems.qty} * ${orderItems.unitCost})::int` })
    .from(orderItems).where(and(inArray(orderItems.tabId, ids), eq(orderItems.voided, false))).groupBy(orderItems.name).orderBy(sql`3 desc`);
  return toCsv([["Item", "Qty", "Revenue", "Recipe cost", "Food cost %", "Margin"], ...rows.map((x) => [x.name, x.qty, money(x.revenue), money(x.cost), x.revenue ? ((x.cost / x.revenue) * 100).toFixed(1) : "", money(x.revenue - x.cost)])]);
}
