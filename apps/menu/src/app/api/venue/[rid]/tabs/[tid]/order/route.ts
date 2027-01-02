import { z } from "zod";
import { CAN } from "@/lib/restaurant/access";
import { venueRoute, venueTab } from "@/lib/restaurant/venue-api";
import { lineSchema, placeOrder } from "@/lib/restaurant/ordering";

const body = z.object({ lines: z.array(lineSchema).min(1).max(60), note: z.string().trim().max(200).optional(), clientKey: z.string().regex(/^[\w-]{8,64}$/).optional() });
export const POST = venueRoute(CAN.pos, async (a, p, req) => {
  const b = body.safeParse(await req.json().catch(() => null));
  if (!b.success) return Response.json({ error: "Check the order." }, { status: 400 });
  const d = await venueTab(a, p.tid);
  const o = await placeOrder(a.restaurant, d.tab, b.data.lines, { source: "staff", staffId: a.staffId, note: b.data.note, clientKey: b.data.clientKey });
  return Response.json({ ok: true, number: o.number });
});
