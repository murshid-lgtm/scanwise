import { tableByToken, guestTab, canPayOnline } from "@/lib/restaurant/guest";

export async function GET(req: Request) {
  const row = await tableByToken(new URL(req.url).searchParams.get("token"));
  if (!row) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({ tab: await guestTab(row.table.id), canPay: canPayOnline(row.restaurant), accepting: row.restaurant.acceptingOrders }, { headers: { "Cache-Control": "no-store" } });
}
