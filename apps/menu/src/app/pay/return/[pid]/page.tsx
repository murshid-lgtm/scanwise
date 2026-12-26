import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, payments, tabs, diningTables, restaurants } from "@core/db";
import { PayReturn } from "@/components/guest/PayReturn";

export const metadata = { title: "Payment", robots: { index: false } };

export default async function Return({ params }: { params: Promise<{ pid: string }> }) {
  const { pid } = await params;
  const [row] = /^[0-9a-f-]{36}$/i.test(pid)
    ? await db.select({ p: payments, t: tabs, r: restaurants }).from(payments).innerJoin(tabs, eq(payments.tabId, tabs.id)).innerJoin(restaurants, eq(payments.restaurantId, restaurants.id)).where(eq(payments.id, pid))
    : [];
  if (!row) notFound();
  const table = row.t.tableId ? (await db.select().from(diningTables).where(eq(diningTables.id, row.t.tableId)))[0] : null;
  const back = table ? `/m/${row.r.slug}/t/${table.token}` : row.t.channel === "online" ? `/o/${row.r.slug}/order/${row.t.id}?k=${row.t.guestKey}` : `/m/${row.r.slug}`;
  return <PayReturn pid={pid} initial={row.p.status} back={back} online={row.t.channel === "online"} receipt={`/receipt/${row.t.id}?k=${row.t.guestKey}`} name={row.r.name} />;
}
