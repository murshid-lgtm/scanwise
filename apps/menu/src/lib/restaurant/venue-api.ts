import "server-only";
import { and, asc, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { db, tabs, orders, orderItems, diningTables, serviceRequests, payments, type Tab } from "@core/db";
import { apiVenue, type Actor, type Role } from "./access";
import { OrderError, tabDetail, type TabDetail } from "./ordering";
import { computeTotals } from "./money";
import { appName } from "./extras";

type Ctx = { params: Promise<Record<string, string>> };
/** Wraps a venue API handler: checks who's signed in and their role, turns OrderErrors into 400s. */
export function venueRoute(roles: Role[], fn: (a: Actor, p: Record<string, string>, req: Request) => Promise<Response>) {
  return async (req: Request, ctx: Ctx) => {
    const p = await ctx.params;
    const a = await apiVenue(p.rid, roles);
    if (a instanceof Response) return a;
    try {
      return await fn(a, p, req);
    } catch (e) {
      if (e instanceof OrderError) return Response.json({ error: e.message }, { status: 400 });
      throw e;
    }
  };
}
export const json = async <T,>(req: Request) => ((await req.json().catch(() => null)) ?? {}) as T;

export async function venueTab(a: Actor, tid: string): Promise<TabDetail> {
  if (!/^[0-9a-f-]{36}$/i.test(tid)) throw new OrderError("Bill not found.");
  const d = await tabDetail(tid);
  if (!d || d.tab.restaurantId !== a.restaurant.id) throw new OrderError("Bill not found.");
  return d;
}

export async function kitchenOrders(rid: string) {
  const list = await db.select({ o: orders, t: tabs }).from(orders).innerJoin(tabs, eq(orders.tabId, tabs.id))
    .where(and(eq(orders.restaurantId, rid), sql`(${orders.status} in ('new','preparing','ready') or (${orders.status} = 'served' and ${orders.updatedAt} > now() - interval '15 minutes'))`))
    .orderBy(asc(orders.createdAt)).limit(200);
  const ids = list.map((x) => x.o.id);
  const items = ids.length ? await db.select().from(orderItems).where(inArray(orderItems.orderId, ids)) : [];
  const tids = [...new Set(list.map((x) => x.t.tableId).filter(Boolean))] as string[];
  const tbls = tids.length ? await db.select().from(diningTables).where(inArray(diningTables.id, tids)) : [];
  return list.map(({ o, t }) => ({
    id: o.id, number: o.number, status: o.status, source: o.source, note: o.note, createdAt: o.createdAt, updatedAt: o.updatedAt,
    where: t.tableId ? tbls.find((x) => x.id === t.tableId)?.label ?? "Table"
      : t.deliveryApp ? `${appName(t.deliveryApp)}${t.externalRef ? ` #${t.externalRef}` : ""}${t.customerName ? ` · ${t.customerName}` : ""}`
      : `${t.channel === "online" ? (t.kind === "delivery" ? "Online delivery" : "Online pickup") : t.kind === "delivery" ? "Delivery" : "Takeaway"}${t.customerName ? ` · ${t.customerName}` : ""}`,
    app: t.deliveryApp,
    items: items.filter((i) => i.orderId === o.id).map((i) => ({ id: i.id, name: i.name, qty: i.qty, mods: i.mods.map((m) => m.name), note: i.note, voided: i.voided })),
  }));
}

export async function floor(rid: string) {
  const tables = await db.select().from(diningTables).where(and(eq(diningTables.restaurantId, rid), eq(diningTables.active, true))).orderBy(asc(diningTables.sortOrder), asc(diningTables.label));
  const open = await db.select().from(tabs).where(and(eq(tabs.restaurantId, rid), eq(tabs.status, "open"))).orderBy(desc(tabs.openedAt));
  const ids = open.map((t) => t.id);
  const items = ids.length ? await db.select({ tabId: orderItems.tabId, unitPrice: orderItems.unitPrice, qty: orderItems.qty, voided: orderItems.voided }).from(orderItems).where(inArray(orderItems.tabId, ids)) : [];
  const ords = ids.length ? await db.select({ tabId: orders.tabId, status: orders.status }).from(orders).where(inArray(orders.tabId, ids)) : [];
  const pays = ids.length ? await db.select({ tabId: payments.tabId, amount: payments.amount }).from(payments).where(and(inArray(payments.tabId, ids), eq(payments.status, "succeeded"))) : [];
  const reqs = await db.select().from(serviceRequests).where(and(eq(serviceRequests.restaurantId, rid), eq(serviceRequests.done, false), gte(serviceRequests.createdAt, new Date(Date.now() - 6 * 3600_000)))).orderBy(asc(serviceRequests.createdAt));
  const [r] = await db.query.restaurants.findMany({ where: (x, { eq }) => eq(x.id, rid), limit: 1 });
  const sum = (t: Tab) => {
    const tot = computeTotals(items.filter((i) => i.tabId === t.id), { discount: t.discount, serviceBps: r.serviceBps, taxBps: r.taxBps, serviceWaived: t.serviceWaived });
    const paid = pays.filter((p) => p.tabId === t.id).reduce((a, p) => a + p.amount, 0);
    const st = ords.filter((o) => o.tabId === t.id).map((o) => o.status);
    return { id: t.id, total: tot.total, due: Math.max(0, tot.total - paid), items: items.filter((i) => i.tabId === t.id && !i.voided).reduce((a, i) => a + i.qty, 0), openedAt: t.openedAt, customerName: t.customerName, kind: t.kind, channel: t.channel, app: t.deliveryApp, ref: t.externalRef, phone: t.customerPhone || t.loyaltyPhone,
      kitchen: st.includes("new") ? "new" : st.includes("preparing") ? "preparing" : st.includes("ready") ? "ready" : st.length ? "served" : null };
  };
  return {
    tables: tables.map((tb) => { const t = open.find((x) => x.tableId === tb.id); return { id: tb.id, label: tb.label, area: tb.area, seats: tb.seats, tab: t ? sum(t) : null, requests: reqs.filter((q) => q.tableId === tb.id).map((q) => ({ id: q.id, kind: q.kind, at: q.createdAt })) }; }),
    takeaway: open.filter((t) => !t.tableId).map(sum),
    requests: reqs.length,
  };
}
