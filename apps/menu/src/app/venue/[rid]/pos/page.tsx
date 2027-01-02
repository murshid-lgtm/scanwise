import { requireVenue, CAN } from "@/lib/restaurant/access";
import { guestProps } from "@/lib/restaurant/guest-page";
import { provider } from "@/lib/restaurant/pay";
import { Pos } from "@/components/venue/Pos";
import { DELIVERY_APPS, extrasOf } from "@/lib/restaurant/extras";
import { menuUrl } from "@core/lib/apps";
export const metadata = { title: "POS" };
export const dynamic = "force-dynamic";
export default async function PosPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const a = await requireVenue(rid, CAN.pos);
  const { menu } = await guestProps(a.restaurant);
  const x = extrasOf(a.restaurant);
  const r = a.restaurant;
  const extra = {
    paper: x.paper, origin: menuUrl(),
    apps: DELIVERY_APPS.filter((d) => x.deliveryApps[d.id]?.on).map((d) => ({ id: d.id, name: d.name })),
    receiptHead: [r.address, r.phone, r.crNumber && `CR ${r.crNumber}`, r.taxNumber && `Tax no. ${r.taxNumber}`].filter(Boolean) as string[],
  };
  return (
    <Pos rid={rid} name={a.restaurant.name} who={a.name} isStaff={a.role !== "owner"} menu={menu} serviceBps={a.restaurant.serviceBps}
      can={{ pay: CAN.takePayment.includes(a.role), discount: CAN.discount.includes(a.role), void: CAN.void.includes(a.role), close: CAN.close.includes(a.role) }}
      payLink={!!provider(a.restaurant.payProvider)} extra={extra} />
  );
}
