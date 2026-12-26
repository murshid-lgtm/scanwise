import { z } from "zod";
import { OrderError } from "@/lib/restaurant/ordering";
import { requestBooking } from "@/lib/restaurant/online";
import { restaurantBySlug } from "@/lib/restaurant/public";

const body = z.object({ slug: z.string(), name: z.string().max(80), phone: z.string().max(30), partySize: z.number().int(), date: z.string().max(10), time: z.string().max(5), note: z.string().max(400).optional() });

export async function POST(req: Request) {
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: "Check the booking details and try again." }, { status: 400 });
  const r = await restaurantBySlug(p.data.slug);
  if (!r) return Response.json({ error: "Restaurant not found." }, { status: 404 });
  try {
    const b = await requestBooking(r, p.data);
    return Response.json({ ok: true, url: `/o/${r.slug}/booking/${b.id}?k=${b.guestKey}` });
  } catch (e) {
    if (e instanceof OrderError) return Response.json({ error: e.message }, { status: 400 });
    throw e;
  }
}
