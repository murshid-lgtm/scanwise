import { CAN } from "@/lib/restaurant/access";
import { venueRoute, venueTab } from "@/lib/restaurant/venue-api";
export const GET = venueRoute(CAN.pos, async (a, p) => Response.json(await venueTab(a, p.tid), { headers: { "Cache-Control": "no-store" } }));
