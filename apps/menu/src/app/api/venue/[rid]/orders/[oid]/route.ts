import { and, eq } from "drizzle-orm";
import { db, orders, tabs } from "@core/db";
import { sendWaLater, WA_TEXT } from "@/lib/restaurant/whatsapp";
import { extrasOf } from "@/lib/restaurant/extras";
import { CAN } from "@/lib/restaurant/access";
import { venueRoute, json } from "@/lib/restaurant/venue-api";

const NEXT = ["new", "preparing", "ready", "served", "cancelled"] as const;
export const PATCH = venueRoute(CAN.kitchen, async (a, p, req) => {
  const { status, from } = await json<{ status?: string; from?: string }>(req);
  if (!NEXT.includes(status as (typeof NEXT)[number]) || !/^[0-9a-f-]{36}$/i.test(p.oid)) return Response.json({ error: "Bad status." }, { status: 400 });
  if (status === "cancelled" && !CAN.void.includes(a.role)) return Response.json({ error: "Only a manager can cancel an order." }, { status: 403 });
  // "from" makes updates from several kitchen screens safe: a stale tap can't move an order backwards.
  const fromOk = NEXT.includes(from as (typeof NEXT)[number]);
  const [o] = await db.update(orders).set({ status: status as (typeof NEXT)[number], updatedAt: new Date() })
    .where(and(eq(orders.id, p.oid), eq(orders.restaurantId, a.restaurant.id), ...(fromOk ? [eq(orders.status, from as (typeof NEXT)[number])] : []))).returning();
  if (o && status === "ready" && extrasOf(a.restaurant).waReady) {
    const [t] = await db.select().from(tabs).where(eq(tabs.id, o.tabId));
    if (t && t.kind !== "dine_in" && !t.deliveryApp) sendWaLater(a.restaurant, t.customerPhone, "ready", WA_TEXT.ready(a.restaurant, { number: o.number, kind: t.kind }));
  }
  return o ? Response.json({ ok: true }) : Response.json({ error: "Someone else already moved this order." }, { status: 409 });
});
