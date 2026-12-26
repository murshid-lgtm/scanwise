import { notFound } from "next/navigation";
import { timingSafeEqual } from "crypto";
import { tabDetail } from "@/lib/restaurant/ordering";
import { fmt } from "@/lib/restaurant/money";
import { fmtTime } from "@/lib/restaurant/time";
import { canPayOnline } from "@/lib/restaurant/guest";
import { OrderTracker } from "@/components/online/OrderTracker";

export const metadata = { title: "Your order", robots: { index: false } };
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export default async function Track({ params, searchParams }: { params: Promise<{ rslug: string; tid: string }>; searchParams: Promise<{ k?: string }> }) {
  const { rslug, tid } = await params;
  const { k } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(tid)) notFound();
  const d = await tabDetail(tid);
  if (!d || d.restaurant.slug !== rslug || !k || !same(k, d.tab.guestKey)) notFound();
  const r = d.restaurant;
  return (
    <main className="mx-auto min-h-dvh max-w-xl bg-surface p-4" style={{ ["--brand" as string]: r.brandColor }}>
      <div className="rounded-xl bg-white p-6 shadow-card">
        <p className="text-sm text-muted">{r.name}</p>
        <h1 className="display-sm mt-1 text-3xl">{d.tab.kind === "delivery" ? "Delivery order" : "Pickup order"} #{d.orders[0]?.number ?? ""}</h1>
        <p className="mt-1 text-sm text-muted">For {d.tab.customerName}{d.tab.pickupAt ? ` · ${d.tab.kind === "delivery" ? "arriving around" : "ready around"} ${fmtTime(d.tab.pickupAt, r.timezone)}` : ""}</p>
        <OrderTracker tid={tid} k={k} kind={d.tab.kind} canPay={canPayOnline(r)} />
        <ul className="mt-6 divide-y divide-border text-sm">
          {d.items.filter((i) => !i.voided).map((i) => <li key={i.id} className="flex justify-between gap-3 py-2"><span>{i.qty} × {i.name}{i.mods.length > 0 && <span className="text-muted"> · {i.mods.map((m) => m.name).join(", ")}</span>}</span><span className="tabular-nums">{fmt(i.unitPrice * i.qty)}</span></li>)}
        </ul>
        <dl className="mt-3 space-y-1 border-t border-border pt-3 text-sm">
          {d.totals.discount > 0 && <div className="flex justify-between"><dt>{d.tab.discountReason ?? "Discount"}</dt><dd>−{fmt(d.totals.discount)}</dd></div>}
          {d.totals.tax > 0 && <div className="flex justify-between"><dt>Tax</dt><dd>{fmt(d.totals.tax)}</dd></div>}
          <div className="flex justify-between text-base font-semibold"><dt>Total</dt><dd>{fmt(d.totals.total)}</dd></div>
          <div className="flex justify-between text-muted"><dt>{d.due > 0 ? "To pay on collection" : "Paid"}</dt><dd>{fmt(d.due > 0 ? d.due : d.paid)}</dd></div>
        </dl>
        {d.tab.deliveryAddress && <p className="mt-4 rounded-lg bg-surface p-3 text-sm"><b>Deliver to:</b> {d.tab.deliveryAddress}</p>}
        {r.phone && <a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`} className="btn-secondary mt-5 w-full">Call {r.name}</a>}
        <a href={`/o/${r.slug}`} className="btn-ghost mt-2 w-full">Order something else</a>
      </div>
    </main>
  );
}
