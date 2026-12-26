import { CAN } from "@/lib/restaurant/access";
import { venueRoute, floor } from "@/lib/restaurant/venue-api";
export const GET = venueRoute(CAN.pos, async (a) => Response.json(await floor(a.restaurant.id), { headers: { "Cache-Control": "no-store" } }));
