import { and, eq } from "drizzle-orm";
import { db, diningTables, tabs } from "@core/db";
import { CAN } from "@/lib/restaurant/access";
import { venueRoute, venueTab, json } from "@/lib/restaurant/venue-api";
import { openTabFor } from "@/lib/restaurant/ordering";

export const POST = venueRoute(CAN.pos, async (a, p, req) => {
  const b = await json<{ tableId?: string }>(req);
  const d = await venueTab(a, p.tid);
  const [t] = b.tableId && /^[0-9a-f-]{36}$/i.test(b.tableId) ? await db.select().from(diningTables).where(and(eq(diningTables.id, b.tableId), eq(diningTables.restaurantId, a.restaurant.id))) : [];
  if (!t) return Response.json({ error: "Pick a table." }, { status: 400 });
  if (await openTabFor(t.id)) return Response.json({ error: `${t.label} already has an open bill.` }, { status: 409 });
  await db.update(tabs).set({ tableId: t.id, kind: "dine_in" }).where(eq(tabs.id, d.tab.id));
  return Response.json({ ok: true });
});
