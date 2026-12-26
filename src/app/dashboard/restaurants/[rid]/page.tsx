import Link from "next/link";
import { and, count, eq, inArray, lte, sql } from "drizzle-orm";
import { db, tabs, orders, serviceRequests, menuItems, diningTables, staff, inventoryItems } from "@/db";
import { requireOwnedRestaurant } from "@/lib/restaurant/access";
import { parseRange, salesReport } from "@/lib/restaurant/reports";
import { fmt } from "@/lib/restaurant/money";
import { appUrl } from "@/lib/codes";
import { Flash, type Flashy } from "@/components/rest/Flash";
import { Icon } from "@/components/dash/icons";

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return <div className="rounded-xl bg-white p-5 ring-1 ring-border"><p className="text-sm text-muted">{label}</p><p className="display mt-1 text-3xl">{value}</p>{sub && <p className="mt-2 text-sm text-muted">{sub}</p>}</div>;
}

export default async function Overview({ params, searchParams }: { params: Promise<{ rid: string }>; searchParams: Flashy }) {
  const { rid } = await params;
  const sp = await searchParams;
  const { restaurant: r } = await requireOwnedRestaurant(rid);
  const rep = await salesReport(r, parseRange(r.timezone, {}));
  const [[open], kitchen, [reqs], [items], [tables], [team], low] = await Promise.all([
    db.select({ n: count() }).from(tabs).where(and(eq(tabs.restaurantId, rid), eq(tabs.status, "open"))),
    db.select({ status: orders.status, n: count() }).from(orders).where(and(eq(orders.restaurantId, rid), inArray(orders.status, ["new", "preparing", "ready"]))).groupBy(orders.status),
    db.select({ n: count() }).from(serviceRequests).where(and(eq(serviceRequests.restaurantId, rid), eq(serviceRequests.done, false))),
    db.select({ n: count() }).from(menuItems).where(eq(menuItems.restaurantId, rid)),
    db.select({ n: count() }).from(diningTables).where(and(eq(diningTables.restaurantId, rid), eq(diningTables.active, true))),
    db.select({ n: count() }).from(staff).where(and(eq(staff.restaurantId, rid), eq(staff.active, true))),
    db.select().from(inventoryItems).where(and(eq(inventoryItems.restaurantId, rid), eq(inventoryItems.active, true), sql`${inventoryItems.reorderLevel} > 0`, lte(inventoryItems.onHand, inventoryItems.reorderLevel))),
  ]);
  const k = (s: string) => kitchen.find((x) => x.status === s)?.n ?? 0;
  const steps: [boolean, string, string][] = [
    [items.n > 0, "Add your menu", "menu"],
    [tables.n > 0, "Add tables and print their QR codes", "tables"],
    [team.n > 0, "Give your team PINs for the POS and kitchen", "staff"],
    [r.payProvider !== "none" || !r.guestPay, "Choose how guests pay at the table", "settings"],
  ];
  const left = steps.filter((s) => !s[0]);
  const base = `/dashboard/restaurants/${rid}`;

  return (
    <div>
      <Flash {...sp} />
      {left.length > 0 && (
        <div className="mb-5 rounded-xl bg-white p-5 ring-1 ring-border">
          <p className="font-semibold">Finish setting up ({steps.length - left.length} of {steps.length} done)</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {steps.map(([done, label, href]) => (
              <li key={href}><Link href={`${base}/${href}`} className={`flex items-center gap-3 rounded-lg p-3 text-sm ${done ? "text-muted line-through" : "bg-surface font-medium hover:bg-accent-soft"}`}>
                <span className={`grid size-6 place-items-center rounded-full ${done ? "bg-accent" : "bg-white ring-1 ring-border"}`}>{done && <Icon name="check" className="size-3.5" />}</span>{label}</Link></li>
            ))}
          </ul>
        </div>
      )}
      <h2 className="mb-3 font-semibold">Today</h2>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Net sales" value={fmt(rep.net)} sub={`${rep.tabs} bills · avg ${fmt(rep.avgTicket)}`} />
        <Stat label="Open tables" value={String(open.n)} sub={reqs.n ? `${reqs.n} waiting for a waiter` : "No one waiting"} />
        <Stat label="In the kitchen" value={String(k("new") + k("preparing"))} sub={`${k("ready")} ready to serve`} />
        <Stat label="Table scans" value={String(rep.scans)} sub={`${rep.guestOrders} tables ordered from their phone`} />
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="rounded-xl bg-white p-5 ring-1 ring-border">
          <p className="font-semibold">Best sellers today</p>
          {rep.items.length ? (
            <ul className="mt-3 divide-y divide-border text-sm">{rep.items.slice(0, 6).map((i) => <li key={i.name} className="flex justify-between py-2"><span>{i.qty} × {i.name}</span><span className="text-muted">{fmt(i.revenue)}</span></li>)}</ul>
          ) : <p className="mt-2 text-sm text-muted">Nothing sold yet today.</p>}
        </div>
        <div className="rounded-xl bg-white p-5 ring-1 ring-border">
          <p className="font-semibold">Running low</p>
          {low.length ? (
            <ul className="mt-3 divide-y divide-border text-sm">{low.map((i) => <li key={i.id} className="flex justify-between py-2"><span>{i.name}</span><span className="text-danger">{Math.round(i.onHand * 100) / 100} {i.unit} left</span></li>)}</ul>
          ) : <p className="mt-2 text-sm text-muted">Nothing below its reorder level.</p>}
          <Link href={`${base}/inventory`} className="mt-3 inline-flex text-sm font-semibold hover:underline">Stock →</Link>
        </div>
      </div>
      <div className="mt-5 rounded-xl bg-surface p-5 text-sm">
        <p className="font-semibold">Staff devices</p>
        <p className="mt-1 text-muted">Open this link on the restaurant&apos;s tablet or phone. Staff sign in with their PIN; the kitchen screen and POS stay signed in for the shift.</p>
        <p className="mt-2 break-all font-mono text-[13px]">{appUrl()}/venue/{rid}</p>
      </div>
    </div>
  );
}
