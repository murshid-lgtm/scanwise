import { and, eq } from "drizzle-orm";
import { db, diningTables } from "@core/db";
import { CAN } from "@/lib/restaurant/access";
import { venueRoute, json } from "@/lib/restaurant/venue-api";
import { createTab, openTabFor } from "@/lib/restaurant/ordering";
import { DELIVERY_APPS } from "@/lib/restaurant/extras";
import { tabs } from "@core/db";

/** Opens a bill for a table (or returns the open one), or a new takeaway bill. */
export const POST = venueRoute(CAN.pos, async (a, _p, req) => {
  const b = await json<{ tableId?: string; customerName?: string; customerPhone?: string; covers?: number; kind?: "takeaway" | "delivery"; channel?: string; deliveryApp?: string; externalRef?: string }>(req);
  if (b.deliveryApp) {
    const app = DELIVERY_APPS.find((x) => x.id === b.deliveryApp);
    if (!app) return Response.json({ error: "Pick the delivery app." }, { status: 400 });
    const ref = (b.externalRef ?? "").trim().slice(0, 40) || null;
    if (ref) {
      const [dup] = await db.select().from(tabs).where(and(eq(tabs.restaurantId, a.restaurant.id), eq(tabs.deliveryApp, app.id), eq(tabs.externalRef, ref), eq(tabs.status, "open")));
      if (dup) return Response.json({ id: dup.id });
    }
    const tab = await createTab(a.restaurant, { kind: "delivery", channel: "delivery_app", deliveryApp: app.id, externalRef: ref, staffId: a.staffId, customerName: b.customerName?.slice(0, 60) || null });
    return Response.json({ id: tab.id });
  }
  if (b.tableId) {
    const [t] = /^[0-9a-f-]{36}$/i.test(b.tableId) ? await db.select().from(diningTables).where(and(eq(diningTables.id, b.tableId), eq(diningTables.restaurantId, a.restaurant.id))) : [];
    if (!t) return Response.json({ error: "Table not found." }, { status: 404 });
    const tab = (await openTabFor(t.id)) ?? (await createTab(a.restaurant, { tableId: t.id, channel: "pos", staffId: a.staffId, covers: b.covers ?? null }));
    return Response.json({ id: tab.id });
  }
  const channel = ["pos", "phone", "talabat", "snoonu", "other"].includes(b.channel ?? "") ? b.channel! : "pos";
  const tab = await createTab(a.restaurant, { kind: b.kind === "delivery" ? "delivery" : "takeaway", channel, staffId: a.staffId, customerName: b.customerName?.slice(0, 60) || null, customerPhone: b.customerPhone?.slice(0, 30) || null });
  return Response.json({ id: tab.id });
});
