import { and, eq, gte } from "drizzle-orm";
import { db, serviceRequests } from "@core/db";
import { tableByToken } from "@/lib/restaurant/guest";

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as { token?: string; kind?: string } | null;
  const row = await tableByToken(b?.token);
  if (!row) return Response.json({ error: "Not found" }, { status: 404 });
  const kind = b?.kind === "bill" ? "bill" : "waiter";
  const [recent] = await db.select().from(serviceRequests).where(and(eq(serviceRequests.tableId, row.table.id), eq(serviceRequests.done, false), eq(serviceRequests.kind, kind), gte(serviceRequests.createdAt, new Date(Date.now() - 10 * 60_000))));
  if (!recent) await db.insert(serviceRequests).values({ restaurantId: row.restaurant.id, tableId: row.table.id, kind });
  return Response.json({ ok: true });
}
