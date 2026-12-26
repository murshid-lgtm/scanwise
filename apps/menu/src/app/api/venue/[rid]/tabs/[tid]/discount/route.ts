import { eq } from "drizzle-orm";
import { db, tabs } from "@core/db";
import { CAN } from "@/lib/restaurant/access";
import { venueRoute, venueTab, json } from "@/lib/restaurant/venue-api";

export const POST = venueRoute(CAN.discount, async (a, p, req) => {
  const b = await json<{ amount?: number; pct?: number; reason?: string; serviceWaived?: boolean }>(req);
  const d = await venueTab(a, p.tid);
  if (d.tab.status !== "open") return Response.json({ error: "This bill is closed." }, { status: 400 });
  const sub = d.totals.subtotal;
  const amount = typeof b.pct === "number" ? Math.round((sub * Math.min(100, Math.max(0, b.pct))) / 100) : Math.max(0, Math.min(sub, Math.round(b.amount ?? 0)));
  await db.update(tabs).set({ discount: amount, discountReason: amount ? `${(b.reason || "Discount").slice(0, 60)} (${a.name})` : null, serviceWaived: !!b.serviceWaived, promoId: null, rewardPoints: 0 }).where(eq(tabs.id, d.tab.id));
  return Response.json({ ok: true });
});
