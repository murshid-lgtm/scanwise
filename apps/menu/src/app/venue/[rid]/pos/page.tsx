import { requireVenue, CAN } from "@/lib/restaurant/access";
import { guestProps } from "@/lib/restaurant/guest-page";
import { provider } from "@/lib/restaurant/pay";
import { Pos } from "@/components/venue/Pos";
export const metadata = { title: "POS" };
export const dynamic = "force-dynamic";
export default async function PosPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const a = await requireVenue(rid, CAN.pos);
  const { menu } = await guestProps(a.restaurant);
  return (
    <Pos rid={rid} name={a.restaurant.name} who={a.name} isStaff={a.role !== "owner"} menu={menu} serviceBps={a.restaurant.serviceBps}
      can={{ pay: CAN.takePayment.includes(a.role), discount: CAN.discount.includes(a.role), void: CAN.void.includes(a.role), close: CAN.close.includes(a.role) }}
      payLink={!!provider(a.restaurant.payProvider)} />
  );
}
