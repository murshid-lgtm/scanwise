import { z } from "zod";
import { tableByToken, guestTab } from "@/lib/restaurant/guest";
import { openTabFor, tabDetail, OrderError } from "@/lib/restaurant/ordering";
import { applyPromo, attachMember, loyaltyOf } from "@/lib/restaurant/offers";

const body = z.object({ token: z.string(), promo: z.string().max(40).optional(), phone: z.string().max(30).optional(), name: z.string().trim().max(60).optional() });

/** Guests can add a promo code or their mobile number (to earn points). Spending points is staff-only. */
export async function POST(req: Request) {
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: "That couldn't be read." }, { status: 400 });
  const row = await tableByToken(p.data.token);
  if (!row) return Response.json({ error: "This table's code isn't active." }, { status: 404 });
  const tab = await openTabFor(row.table.id);
  if (!tab) return Response.json({ error: "Order something first, then add your code." }, { status: 409 });
  try {
    let points: number | null = null;
    if (p.data.promo) {
      const d = await tabDetail(tab.id);
      await applyPromo(row.restaurant, tab, p.data.promo, d!.totals.subtotal);
    }
    if (p.data.phone) points = (await attachMember(row.restaurant, tab, p.data.phone, p.data.name)).points;
    return Response.json({ ok: true, points, tab: await guestTab(row.table.id), loyalty: loyaltyOf(row.restaurant) });
  } catch (e) {
    if (e instanceof OrderError) return Response.json({ error: e.message }, { status: 400 });
    throw e;
  }
}
