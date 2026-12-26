import { timingSafeEqual } from "crypto";
import { tabDetail } from "@/lib/restaurant/ordering";
import { startOnlinePayment } from "@/lib/restaurant/online";

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as { tid?: string; k?: string } | null;
  if (!b?.tid || !/^[0-9a-f-]{36}$/i.test(b.tid) || !b.k) return Response.json({ error: "Not found" }, { status: 404 });
  const d = await tabDetail(b.tid);
  if (!d || !same(b.k, d.tab.guestKey) || d.tab.channel !== "online") return Response.json({ error: "Not found" }, { status: 404 });
  const url = await startOnlinePayment(d.restaurant, d.tab.id);
  return url ? Response.json({ url }) : Response.json({ error: "Card payment isn't available. Pay when you collect." }, { status: 409 });
}
