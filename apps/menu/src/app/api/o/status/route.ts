import { timingSafeEqual } from "crypto";
import { tabDetail } from "@/lib/restaurant/ordering";

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Live status for a guest's own online order (needs the secret from their tracking link). */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const tid = u.searchParams.get("tid") ?? "", k = u.searchParams.get("k") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(tid)) return Response.json({ error: "Not found" }, { status: 404 });
  const d = await tabDetail(tid);
  if (!d || !k || !same(k, d.tab.guestKey)) return Response.json({ error: "Not found" }, { status: 404 });
  const st = d.orders.map((o) => o.status);
  const status = d.tab.status === "void" || st.every((s) => s === "cancelled") ? "cancelled" : st.includes("new") ? "new" : st.includes("preparing") ? "preparing" : st.includes("ready") ? "ready" : "served";
  return Response.json({ status, paid: d.paid, due: d.due, total: d.totals.total }, { headers: { "Cache-Control": "no-store" } });
}
