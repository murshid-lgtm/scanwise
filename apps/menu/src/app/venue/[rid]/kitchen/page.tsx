import { requireVenue, CAN } from "@/lib/restaurant/access";
import { KitchenBoard } from "@/components/venue/KitchenBoard";
import { extrasOf } from "@/lib/restaurant/extras";
export const metadata = { title: "Kitchen" };
export default async function Kitchen({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const a = await requireVenue(rid, CAN.kitchen);
  return <KitchenBoard rid={rid} name={a.restaurant.name} who={a.name} canCancel={CAN.void.includes(a.role)} tz={a.restaurant.timezone} isStaff={a.role !== "owner"} paper={extrasOf(a.restaurant).paper} />;
}
