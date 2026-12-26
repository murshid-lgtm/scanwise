import { z } from "zod";
import { lineSchema, placeOrder, openTabFor, createTab, OrderError } from "@/lib/restaurant/ordering";
import { tableByToken, guestTab, tooManyOrders } from "@/lib/restaurant/guest";

const body = z.object({ token: z.string(), lines: z.array(lineSchema).min(1).max(40), note: z.string().trim().max(200).optional() });

export async function POST(req: Request) {
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: "Your order couldn't be read. Please try again." }, { status: 400 });
  const row = await tableByToken(p.data.token);
  if (!row) return Response.json({ error: "This table's code isn't active." }, { status: 404 });
  const { table, restaurant: r } = row;
  if (!r.acceptingOrders) return Response.json({ error: "Ordering from your phone is paused right now. Please ask a waiter." }, { status: 409 });
  try {
    const tab = (await openTabFor(table.id)) ?? (await createTab(r, { tableId: table.id, channel: "qr" }));
    if (await tooManyOrders(tab.id)) return Response.json({ error: "That's a lot of orders in a few minutes. Please ask a waiter." }, { status: 429 });
    const o = await placeOrder(r, tab, p.data.lines, { source: "guest", note: p.data.note });
    return Response.json({ ok: true, number: o.number, tab: await guestTab(table.id) });
  } catch (e) {
    if (e instanceof OrderError) return Response.json({ error: e.message }, { status: 400 });
    throw e;
  }
}
