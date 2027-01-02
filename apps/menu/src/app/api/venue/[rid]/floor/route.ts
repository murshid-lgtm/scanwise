import { CAN } from "@/lib/restaurant/access";
import { after } from "next/server";
import { venueRoute, floor } from "@/lib/restaurant/venue-api";
import { sendDueReminders } from "@/lib/restaurant/whatsapp";
export const GET = venueRoute(CAN.pos, async (a) => {
  after(() => sendDueReminders(a.restaurant).catch(() => {}));
  return Response.json(await floor(a.restaurant.id), { headers: { "Cache-Control": "no-store" } });
});
