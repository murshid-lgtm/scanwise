import { CAN } from "@/lib/restaurant/access";
import { venueRoute, venueTab } from "@/lib/restaurant/venue-api";
// the restaurant row holds owner-only secrets (WhatsApp token, webhook secret): never send it to the till
export const GET = venueRoute(CAN.pos, async (a, p) => {
  const { restaurant: _r, ...d } = await venueTab(a, p.tid);
  void _r;
  return Response.json(d, { headers: { "Cache-Control": "no-store" } });
});
