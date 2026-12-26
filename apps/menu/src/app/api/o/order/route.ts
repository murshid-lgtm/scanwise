import { z } from "zod";
import { lineSchema, OrderError } from "@/lib/restaurant/ordering";
import { placeOnlineOrder, startOnlinePayment } from "@/lib/restaurant/online";
import { restaurantBySlug } from "@/lib/restaurant/public";

const body = z.object({
  slug: z.string(), kind: z.enum(["takeaway", "delivery"]), name: z.string().max(80), phone: z.string().max(30),
  address: z.string().max(400).optional(), note: z.string().trim().max(200).optional(), payNow: z.boolean().optional(),
  lines: z.array(lineSchema).min(1).max(40),
});

export async function POST(req: Request) {
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: "Your order couldn't be read. Please try again." }, { status: 400 });
  const r = await restaurantBySlug(p.data.slug);
  if (!r) return Response.json({ error: "Restaurant not found." }, { status: 404 });
  try {
    const { tab, number } = await placeOnlineOrder(r, p.data);
    const track = `/o/${r.slug}/order/${tab.id}?k=${tab.guestKey}`;
    const payUrl = p.data.payNow ? await startOnlinePayment(r, tab.id) : null;
    return Response.json({ ok: true, number, track, payUrl });
  } catch (e) {
    if (e instanceof OrderError) return Response.json({ error: e.message }, { status: 400 });
    throw e;
  }
}
