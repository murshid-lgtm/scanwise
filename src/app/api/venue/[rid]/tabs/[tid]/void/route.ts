import { CAN } from "@/lib/restaurant/access";
import { venueRoute, venueTab, json } from "@/lib/restaurant/venue-api";
import { voidItem } from "@/lib/restaurant/ordering";

export const POST = venueRoute(CAN.void, async (a, p, req) => {
  const b = await json<{ itemId?: string; reason?: string }>(req);
  await venueTab(a, p.tid);
  if (!b.itemId || !/^[0-9a-f-]{36}$/i.test(b.itemId)) return Response.json({ error: "Pick an item." }, { status: 400 });
  await voidItem(a.restaurant, b.itemId, (b.reason || "No reason").slice(0, 80) + ` (${a.name})`);
  return Response.json({ ok: true });
});
