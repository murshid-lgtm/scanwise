import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, orders, orderItems, tabs, diningTables } from "@core/db";
import { requireVenue, CAN } from "@/lib/restaurant/access";
import { extrasOf, appName } from "@/lib/restaurant/extras";
import { fmtTime } from "@/lib/restaurant/time";
import { AutoPrint } from "@/components/venue/AutoPrint";

export const metadata = { title: "Kitchen ticket" };

/** One kitchen ticket sized for the receipt printer; prints itself (used by the kitchen screen's auto-print). */
export default async function Ticket({ params }: { params: Promise<{ rid: string; oid: string }> }) {
  const { rid, oid } = await params;
  const a = await requireVenue(rid, CAN.kitchen);
  if (!/^[0-9a-f-]{36}$/i.test(oid)) notFound();
  const [row] = await db.select({ o: orders, t: tabs }).from(orders).innerJoin(tabs, eq(orders.tabId, tabs.id)).where(and(eq(orders.id, oid), eq(orders.restaurantId, rid)));
  if (!row) notFound();
  const items = await db.select().from(orderItems).where(and(eq(orderItems.orderId, oid), eq(orderItems.voided, false)));
  const table = row.t.tableId ? (await db.select().from(diningTables).where(eq(diningTables.id, row.t.tableId)))[0] : null;
  const where = table?.label ?? (row.t.deliveryApp ? `${appName(row.t.deliveryApp)} #${row.t.externalRef ?? ""}` : row.t.customerName || (row.t.kind === "delivery" ? "Delivery" : "Takeaway"));
  const paper = extrasOf(a.restaurant).paper === "58" ? "58mm" : "80mm";
  return (
    <main style={{ width: paper }} className="bg-white p-2 font-mono text-[13px] leading-snug text-black">
      <style>{`@page { size: ${paper} auto; margin: 2mm } body { background: #fff }`}</style>
      <p className="text-center text-3xl font-bold">#{row.o.number}</p>
      <p className="text-center text-lg font-bold">{where}</p>
      <p className="text-center">{fmtTime(row.o.createdAt, a.restaurant.timezone)}</p>
      <hr className="my-2 border-dashed border-black" />
      {items.map((i) => (
        <div key={i.id} className="mb-1.5">
          <p className="text-lg font-bold">{i.qty} × {i.name}</p>
          {i.nameAr && <p dir="rtl" className="font-bold">{i.nameAr}</p>}
          {i.mods.map((m, k) => <p key={k}>  + {m.name}</p>)}
          {i.note && <p className="font-bold">!! {i.note}</p>}
        </div>
      ))}
      {row.o.note && <><hr className="my-2 border-dashed border-black" /><p className="font-bold">NOTE: {row.o.note}</p></>}
      <AutoPrint />
    </main>
  );
}
