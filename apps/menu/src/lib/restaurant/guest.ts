import "server-only";
import { and, eq, gte, sql } from "drizzle-orm";
import { db, diningTables, restaurants, orders } from "@core/db";
import { tabDetail, openTabFor, type TabDetail } from "./ordering";
import { provider } from "./pay";

export async function tableByToken(token: unknown) {
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{8,20}$/.test(token)) return null;
  const [row] = await db.select({ table: diningTables, restaurant: restaurants }).from(diningTables)
    .innerJoin(restaurants, eq(diningTables.restaurantId, restaurants.id)).where(and(eq(diningTables.token, token), eq(diningTables.active, true)));
  return row ?? null;
}

/** What a guest may see of their table's bill. */
export function guestView(d: TabDetail | null) {
  if (!d) return null;
  return {
    id: d.tab.id, status: d.tab.status, key: d.tab.guestKey,
    orders: d.orders.map((o) => ({
      id: o.id, number: o.number, status: o.status, at: o.createdAt,
      items: d.items.filter((i) => i.orderId === o.id).map((i) => ({ id: i.id, name: i.name, nameAr: i.nameAr, qty: i.qty, unitPrice: i.unitPrice, mods: i.mods, voided: i.voided })),
    })),
    totals: d.totals, paid: d.paid, due: d.due,
    offer: d.totals.discount ? d.tab.discountReason?.replace(/ \(.*\)$/, "") ?? null : null,
    // only the last digits: anyone at the table can see this
    loyalty: d.tab.loyaltyPhone ? `•••${d.tab.loyaltyPhone.slice(-4)}` : null,
  };
}
export type GuestTab = NonNullable<ReturnType<typeof guestView>>;

export async function guestTab(tableId: string) {
  const t = await openTabFor(tableId);
  return t ? guestView(await tabDetail(t.id)) : null;
}

export const canPayOnline = (r: { guestPay: boolean; payProvider: string }) => r.guestPay && !!provider(r.payProvider);

/** Simple brake on a table spamming the kitchen: at most 6 guest orders per tab in 5 minutes. */
export async function tooManyOrders(tabId: string) {
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(orders)
    .where(and(eq(orders.tabId, tabId), eq(orders.source, "guest"), gte(orders.createdAt, new Date(Date.now() - 5 * 60_000))));
  return n >= 6;
}
