import { CAN } from "@/lib/restaurant/access";
import { venueRoute, venueTab, json } from "@/lib/restaurant/venue-api";
import { applyPromo, attachMember, redeemReward, clearOffers, memberByPhone, loyaltyOf } from "@/lib/restaurant/offers";
import { OrderError } from "@/lib/restaurant/ordering";

type Body = { action?: "promo" | "phone" | "redeem" | "clear"; code?: string; phone?: string; name?: string };

export const POST = venueRoute(CAN.pos, async (a, p, req) => {
  const b = await json<Body>(req);
  const d = await venueTab(a, p.tid);
  if (d.tab.status !== "open") throw new OrderError("This bill is closed.");
  const money = CAN.takePayment.includes(a.role);
  switch (b.action) {
    case "phone": await attachMember(a.restaurant, d.tab, b.phone, b.name); break;
    case "promo": if (!money) throw new OrderError("Ask a cashier or manager."); await applyPromo(a.restaurant, d.tab, b.code ?? "", d.totals.subtotal); break;
    case "redeem": if (!money) throw new OrderError("Ask a cashier or manager."); await redeemReward(a.restaurant, d.tab, d.totals.subtotal); break;
    case "clear": if (!money) throw new OrderError("Ask a cashier or manager."); await clearOffers(d.tab); break;
    default: throw new OrderError("Unknown action.");
  }
  return Response.json({ ok: true });
});

/** What the POS shows about the guest on this bill. */
export const GET = venueRoute(CAN.pos, async (a, p) => {
  const d = await venueTab(a, p.tid);
  const s = loyaltyOf(a.restaurant);
  const m = d.tab.loyaltyPhone ? await memberByPhone(a.restaurant.id, d.tab.loyaltyPhone) : null;
  return Response.json({ loyalty: s, phone: d.tab.loyaltyPhone, member: m && { name: m.name, points: m.points, visits: m.visits }, rewardPoints: d.tab.rewardPoints, reason: d.tab.discountReason });
});
