import { CAN } from "@/lib/restaurant/access";
import { venueRoute, kitchenOrders } from "@/lib/restaurant/venue-api";
export const GET = venueRoute(CAN.kitchen, async (a) => Response.json({ orders: await kitchenOrders(a.restaurant.id) }, { headers: { "Cache-Control": "no-store" } }));
