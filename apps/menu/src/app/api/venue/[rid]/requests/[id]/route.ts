import { and, eq } from "drizzle-orm";
import { db, serviceRequests } from "@core/db";
import { CAN } from "@/lib/restaurant/access";
import { venueRoute } from "@/lib/restaurant/venue-api";
export const POST = venueRoute(CAN.pos, async (a, p) => {
  if (!/^[0-9a-f-]{36}$/i.test(p.id)) return Response.json({ error: "Not found" }, { status: 404 });
  await db.update(serviceRequests).set({ done: true }).where(and(eq(serviceRequests.id, p.id), eq(serviceRequests.restaurantId, a.restaurant.id)));
  return Response.json({ ok: true });
});
