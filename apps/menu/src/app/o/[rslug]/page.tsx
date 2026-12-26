import { notFound } from "next/navigation";
import { GuestApp } from "@/components/guest/GuestApp";
import { guestProps } from "@/lib/restaurant/guest-page";
import { restaurantBySlug } from "@/lib/restaurant/public";
import { onlineOf, openNow } from "@/lib/restaurant/online";
import { canPayOnline } from "@/lib/restaurant/guest";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ rslug: string }> }) {
  const r = await restaurantBySlug((await params).rslug);
  return r ? { title: `${r.name} — Order online`, description: r.tagline ?? `Order pickup or delivery from ${r.name}.` } : { title: "Order online" };
}

/** The restaurant's own ordering page: pickup, delivery and table bookings, no commission. */
export default async function OrderOnline({ params }: { params: Promise<{ rslug: string }> }) {
  const r = await restaurantBySlug((await params).rslug);
  if (!r) notFound();
  const s = onlineOf(r);
  if (!s.ordering && !s.reservations) notFound();
  const p = await guestProps(r);
  return (
    <GuestApp restaurant={{ ...p.restaurant, acceptingOrders: r.acceptingOrders && s.ordering }} menu={p.menu} table={null} initialLang={p.lang}
      online={{ slug: r.slug, pickup: s.pickup, delivery: s.delivery, deliveryFee: s.deliveryFee, minOrder: s.minOrder, prepMinutes: s.prepMinutes, reservations: s.reservations, open: s.ordering && openNow(r), hours: `${s.openFrom}–${s.openTo}`, canPay: canPayOnline(r) }} />
  );
}
