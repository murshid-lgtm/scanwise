import "server-only";
import { appName, extrasOf } from "./extras";
import { and, eq, gte, lt, inArray, sql, isNotNull } from "drizzle-orm";
import { db, tabs, orderItems, payments, expenses, scans, diningTables, orders, type Restaurant, type CloseTotals } from "@core/db";
import { COGS_CATEGORIES } from "./constants";
import { addDays, businessDate, startOfLocalDay } from "./time";

export type Range = { key: string; from: string; to: string; label: string }; // local dates, `to` inclusive

export function parseRange(tz: string, sp: { range?: string; from?: string; to?: string }): Range {
  const today = businessDate(tz);
  const iso = /^\d{4}-\d{2}-\d{2}$/;
  if (sp.range === "custom" && sp.from && sp.to && iso.test(sp.from) && iso.test(sp.to) && sp.from <= sp.to) return { key: "custom", from: sp.from, to: sp.to, label: `${sp.from} to ${sp.to}` };
  switch (sp.range) {
    case "yesterday": { const y = addDays(today, -1); return { key: "yesterday", from: y, to: y, label: "Yesterday" }; }
    case "7d": return { key: "7d", from: addDays(today, -6), to: today, label: "Last 7 days" };
    case "30d": return { key: "30d", from: addDays(today, -29), to: today, label: "Last 30 days" };
    case "month": return { key: "month", from: today.slice(0, 8) + "01", to: today, label: "This month" };
    case "lastmonth": {
      const firstThis = today.slice(0, 8) + "01";
      const lastPrev = addDays(firstThis, -1);
      return { key: "lastmonth", from: lastPrev.slice(0, 8) + "01", to: lastPrev, label: "Last month" };
    }
    default: return { key: "today", from: today, to: today, label: "Today" };
  }
}
export const rangeBounds = (r: Range, tz: string) => ({ start: startOfLocalDay(r.from, tz), end: startOfLocalDay(addDays(r.to, 1), tz) });

/** Everything the reports page, the P&L and the exports need, for closed bills in a range. */
export async function salesReport(rest: Restaurant, range: Range) {
  const tz = rest.timezone;
  const { start, end } = rangeBounds(range, tz);
  const closed = and(eq(tabs.restaurantId, rest.id), eq(tabs.status, "closed"), gte(tabs.closedAt, start), lt(tabs.closedAt, end));
  const localDay = sql<string>`to_char(${tabs.closedAt} at time zone ${tz}, 'YYYY-MM-DD')`;

  const [sum] = await db.select({
    tabs: sql<number>`count(*)::int`, covers: sql<number>`coalesce(sum(${tabs.covers}),0)::int`,
    gross: sql<number>`coalesce(sum(${tabs.subtotal}),0)::int`, discounts: sql<number>`coalesce(sum(${tabs.discount}),0)::int`,
    service: sql<number>`coalesce(sum(${tabs.serviceCharge}),0)::int`, tax: sql<number>`coalesce(sum(${tabs.tax}),0)::int`, total: sql<number>`coalesce(sum(${tabs.total}),0)::int`,
  }).from(tabs).where(closed);

  const days = await db.select({ day: localDay, n: sql<number>`count(*)::int`, net: sql<number>`coalesce(sum(${tabs.subtotal} - ${tabs.discount}),0)::int`, service: sql<number>`coalesce(sum(${tabs.serviceCharge}),0)::int`, tax: sql<number>`coalesce(sum(${tabs.tax}),0)::int`, discounts: sql<number>`coalesce(sum(${tabs.discount}),0)::int`, gross: sql<number>`coalesce(sum(${tabs.subtotal}),0)::int` })
    .from(tabs).where(closed).groupBy(sql`1`).orderBy(sql`1`);

  const hours = await db.select({ h: sql<number>`extract(hour from ${tabs.closedAt} at time zone ${tz})::int`, n: sql<number>`count(*)::int`, net: sql<number>`coalesce(sum(${tabs.subtotal} - ${tabs.discount}),0)::int` })
    .from(tabs).where(closed).groupBy(sql`1`).orderBy(sql`1`);

  const tabIds = db.select({ id: tabs.id }).from(tabs).where(closed);
  const items = await db.select({
    name: orderItems.name, qty: sql<number>`sum(${orderItems.qty})::int`, revenue: sql<number>`sum(${orderItems.qty} * ${orderItems.unitPrice})::int`, cost: sql<number>`sum(${orderItems.qty} * ${orderItems.unitCost})::int`,
  }).from(orderItems).where(and(inArray(orderItems.tabId, tabIds), eq(orderItems.voided, false))).groupBy(orderItems.name).orderBy(sql`2 desc`);

  const [voids] = await db.select({ n: sql<number>`count(*)::int`, value: sql<number>`coalesce(sum(${orderItems.qty} * ${orderItems.unitPrice}),0)::int` })
    .from(orderItems).where(and(inArray(orderItems.tabId, tabIds), eq(orderItems.voided, true)));

  const pays = await db.select({ method: payments.method, day: sql<string>`to_char(${payments.paidAt} at time zone ${tz}, 'YYYY-MM-DD')`, amount: sql<number>`sum(${payments.amount})::int`, tips: sql<number>`sum(${payments.tip})::int` })
    .from(payments).where(and(inArray(payments.tabId, tabIds), eq(payments.status, "succeeded"))).groupBy(payments.method, sql`2`);

  const exp = await db.select({ category: expenses.category, amount: sql<number>`sum(${expenses.amount})::int` }).from(expenses)
    .where(and(eq(expenses.restaurantId, rest.id), gte(expenses.date, range.from), lt(expenses.date, addDays(range.to, 1)))).groupBy(expenses.category).orderBy(sql`2 desc`);

  const tableCodes = db.select({ id: diningTables.codeId }).from(diningTables).where(and(eq(diningTables.restaurantId, rest.id), isNotNull(diningTables.codeId)));
  const [scan] = await db.select({ n: sql<number>`count(*)::int` }).from(scans).where(and(inArray(scans.codeId, tableCodes), eq(scans.isBot, false), gte(scans.at, start), lt(scans.at, end)));
  const [guestOrders] = await db.select({ n: sql<number>`count(distinct ${orders.tabId})::int` }).from(orders).where(and(eq(orders.restaurantId, rest.id), eq(orders.source, "guest"), gte(orders.createdAt, start), lt(orders.createdAt, end)));

  // where the sales came from: dine-in, takeaway, online, each delivery app (with its commission)
  const chanKey = sql<string>`case when ${tabs.deliveryApp} is not null then 'app:' || ${tabs.deliveryApp} when ${tabs.channel} = 'online' then 'online' when ${tabs.kind} = 'dine_in' then 'dine_in' else 'takeaway' end`;
  const chanRows = await db.select({ k: chanKey, n: sql<number>`count(*)::int`, net: sql<number>`coalesce(sum(${tabs.subtotal} - ${tabs.discount}),0)::int` })
    .from(tabs).where(closed).groupBy(sql`1`).orderBy(sql`3 desc`);
  const apps = extrasOf(rest).deliveryApps;
  const channels = chanRows.map((c) => {
    const app = c.k.startsWith("app:") ? c.k.slice(4) : null;
    const pct = app ? apps[app as keyof typeof apps]?.commissionPct ?? 0 : 0;
    const commission = Math.round((c.net * pct) / 100);
    return { key: c.k, label: app ? appName(app) : ({ dine_in: "Dine-in", takeaway: "Takeaway and phone", online: "Your online ordering" } as Record<string, string>)[c.k] ?? c.k, bills: c.n, net: c.net, commissionPct: pct, commission, kept: c.net - commission };
  });
  const net = sum.gross - sum.discounts;
  const byMethod: Record<string, number> = {};
  let tips = 0;
  for (const p of pays) { byMethod[p.method] = (byMethod[p.method] ?? 0) + p.amount; tips += p.tips; }
  const recipeCost = items.reduce((a, i) => a + i.cost, 0);
  const purchases = exp.filter((e) => COGS_CATEGORIES.includes(e.category)).reduce((a, e) => a + e.amount, 0);
  const operating = exp.filter((e) => !COGS_CATEGORIES.includes(e.category)).reduce((a, e) => a + e.amount, 0);
  const revenue = net + sum.service;
  return {
    range, ...sum, net, tips, byMethod, channels, days, hours, items, voids, pays, expenses: exp, scans: scan.n, guestOrders: guestOrders.n,
    avgTicket: sum.tabs ? Math.round(sum.total / sum.tabs) : 0,
    pnl: { revenue, purchases, recipeCost, grossProfit: revenue - purchases, operating, profit: revenue - purchases - operating, foodCostPct: net ? (purchases / net) * 100 : 0, recipeCostPct: net ? (recipeCost / net) * 100 : 0 },
  };
}
export type SalesReport = Awaited<ReturnType<typeof salesReport>>;

/** Totals for an end-of-day close: every closed bill not yet in a close. */
export async function pendingCloseTotals(rest: Restaurant): Promise<{ totals: CloseTotals; tabIds: string[]; from: Date | null; cash: number }> {
  const list = await db.select().from(tabs).where(and(eq(tabs.restaurantId, rest.id), eq(tabs.status, "closed"), sql`${tabs.closeId} is null`));
  const ids = list.map((t) => t.id);
  const items = ids.length ? await db.select().from(orderItems).where(inArray(orderItems.tabId, ids)) : [];
  const pays = ids.length ? await db.select().from(payments).where(and(inArray(payments.tabId, ids), eq(payments.status, "succeeded"))) : [];
  const byMethod: Record<string, number> = {};
  for (const p of pays) byMethod[p.method] = (byMethod[p.method] ?? 0) + p.amount + p.tip;
  const gross = list.reduce((a, t) => a + (t.subtotal ?? 0), 0);
  const discounts = list.reduce((a, t) => a + t.discount, 0);
  const from = list.reduce<Date | null>((a, t) => (!a || (t.closedAt && t.closedAt < a) ? t.closedAt : a), null);
  const today = businessDate(rest.timezone);
  const [ex] = await db.select({ n: sql<number>`coalesce(sum(${expenses.amount}),0)::int` }).from(expenses).where(and(eq(expenses.restaurantId, rest.id), eq(expenses.date, today), eq(expenses.method, "cash")));
  const totals: CloseTotals = {
    tabs: list.length, covers: list.reduce((a, t) => a + (t.covers ?? 0), 0), gross, discounts, net: gross - discounts,
    service: list.reduce((a, t) => a + (t.serviceCharge ?? 0), 0), tax: list.reduce((a, t) => a + (t.tax ?? 0), 0), total: list.reduce((a, t) => a + (t.total ?? 0), 0),
    tips: pays.reduce((a, p) => a + p.tip, 0), byMethod,
    voids: items.filter((i) => i.voided).length, voidValue: items.filter((i) => i.voided).reduce((a, i) => a + i.qty * i.unitPrice, 0),
    cost: items.filter((i) => !i.voided).reduce((a, i) => a + i.qty * i.unitCost, 0), expenses: ex.n,
  };
  return { totals, tabIds: ids, from, cash: (byMethod.cash ?? 0) - ex.n };
}
