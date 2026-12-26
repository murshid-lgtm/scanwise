import { and, eq } from "drizzle-orm";
import { db, diningTables } from "@core/db";
import { CAN } from "@/lib/restaurant/access";
import { venueRoute, json } from "@/lib/restaurant/venue-api";
import { createTab, openTabFor } from "@/lib/restaurant/ordering";

/** Opens a bill for a table (or returns the open one), or a new takeaway bill. */
export const POST = venueRoute(CAN.pos, async (a, _p, req) => {
  const b = await json<{ tableId?: string; customerName?: string; customerPhone?: string; covers?: number; kind?: "takeaway" | "delivery"; channel?: string }>(req);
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
