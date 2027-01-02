import { and, asc, desc, eq, gte, inArray } from "drizzle-orm";
import { db, reservations, tabs, orderItems } from "@core/db";
import { requireOwnedRestaurant } from "@/lib/restaurant/access";
import { onlineOf, openNow } from "@/lib/restaurant/online";
import { fmt, amount, computeTotals } from "@/lib/restaurant/money";
import { fmtDateTime, startOfLocalDay, businessDate } from "@/lib/restaurant/time";
import { menuUrl } from "@core/lib/apps";
import { renderSvg } from "@core/lib/qr/render";
import { Flash } from "@core/components/ui/Flash";
import { Submit } from "@core/components/ui/forms";
import { CopyLink } from "@/components/rest/CopyLink";
import { saveOnlineAction, setBookingAction } from "../../online-actions";

const NEXT: Record<string, [string, string][]> = {
  requested: [["confirmed", "Confirm"], ["cancelled", "Decline"]],
  confirmed: [["seated", "Seated"], ["no_show", "No-show"], ["cancelled", "Cancel"]],
  seated: [], cancelled: [["confirmed", "Restore"]], no_show: [["seated", "They came"]],
};
const LABEL: Record<string, string> = { requested: "New", confirmed: "Confirmed", seated: "Seated", cancelled: "Cancelled", no_show: "No-show" };

export default async function Online({ params, searchParams }: { params: Promise<{ rid: string }>; searchParams: Promise<{ ok?: string; error?: string; wa?: string }> }) {
  const { rid } = await params;
  const sp = await searchParams;
  const { restaurant: r } = await requireOwnedRestaurant(rid);
  const s = onlineOf(r);
  const link = `${menuUrl()}/o/${r.slug}`;
  const qr = renderSvg(link, { pattern: "soft", corner: "round", fg: "#18181b" }, { size: 180 }).svg;
  const since = startOfLocalDay(businessDate(r.timezone), r.timezone);
  const [books, recent] = await Promise.all([
    db.select().from(reservations).where(and(eq(reservations.restaurantId, rid), gte(reservations.at, since))).orderBy(asc(reservations.at)).limit(60),
    db.select().from(tabs).where(and(eq(tabs.restaurantId, rid), eq(tabs.channel, "online"))).orderBy(desc(tabs.openedAt)).limit(12),
  ]);
  const items = recent.length ? await db.select().from(orderItems).where(inArray(orderItems.tabId, recent.map((t) => t.id))) : [];
  const pending = books.filter((b) => b.status === "requested").length;

  return (
    <div className="space-y-6">
      <Flash ok={sp.ok} error={sp.error} />
      {sp.wa?.startsWith("https://wa.me/") && <a href={sp.wa} target="_blank" rel="noopener" className="btn-primary">Send the confirmation on WhatsApp</a>}
      <section className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <form action={saveOnlineAction.bind(null, rid)} className="space-y-5 rounded-xl bg-white p-5 ring-1 ring-border">
          <div><h2 className="display-sm text-2xl">Your own ordering page</h2><p className="mt-1 text-sm text-muted">Take pickup and delivery orders and table bookings from your Instagram bio, Google profile or WhatsApp, with no commission. Orders go straight to the kitchen screen and the POS.</p></div>
          <div className="grid gap-3 sm:grid-cols-3">
            {([["ordering", "Online ordering", s.ordering], ["pickup", "Pickup", s.pickup], ["delivery", "Delivery", s.delivery]] as const).map(([k, l, v]) => (
              <label key={k} className="flex items-center gap-2 rounded-lg bg-surface p-3 text-sm font-semibold"><input type="checkbox" name={k} defaultChecked={v} className="size-5 accent-ink" />{l}</label>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div><label className="label" htmlFor="fee">Delivery fee (QAR)</label><input id="fee" name="deliveryFee" inputMode="decimal" defaultValue={amount(s.deliveryFee)} className="input" /></div>
            <div><label className="label" htmlFor="min">Minimum order (QAR)</label><input id="min" name="minOrder" inputMode="decimal" defaultValue={amount(s.minOrder)} className="input" /></div>
            <div><label className="label" htmlFor="prep">Ready in (minutes)</label><input id="prep" name="prepMinutes" type="number" min={5} max={180} defaultValue={s.prepMinutes} className="input" /></div>
            <div><label className="label" htmlFor="of">Open from</label><input id="of" name="openFrom" type="time" defaultValue={s.openFrom} className="input" /></div>
            <div><label className="label" htmlFor="ot">Until</label><input id="ot" name="openTo" type="time" defaultValue={s.openTo} className="input" /></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex items-center gap-2 rounded-lg bg-surface p-3 text-sm font-semibold"><input type="checkbox" name="reservations" defaultChecked={s.reservations} className="size-5 accent-ink" />Take table bookings</label>
            <div><label className="label" htmlFor="mp">Largest party online</label><input id="mp" name="maxParty" type="number" min={1} max={100} defaultValue={s.maxParty} className="input" /></div>
          </div>
          <Submit>Save</Submit>
        </form>
        <div className="space-y-4 rounded-xl bg-white p-5 ring-1 ring-border">
          <div className="flex items-center gap-2"><h3 className="font-semibold">Share your page</h3>
            {s.ordering ? <span className={`chip ${openNow(r) ? "bg-accent text-ink" : "bg-surface text-muted"}`}>{openNow(r) ? "Open now" : `Opens ${s.openFrom}`}</span> : <span className="chip bg-surface text-muted">Ordering off</span>}</div>
          <div className="mx-auto w-44 [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />
          <CopyLink url={link} />
          <div className="grid grid-cols-2 gap-2">
            <a href={`/o/${r.slug}`} target="_blank" className="btn-secondary btn-sm">Open ordering page</a>
            {s.reservations ? <a href={`/o/${r.slug}/book`} target="_blank" className="btn-secondary btn-sm">Open booking page</a> : <span />}
          </div>
        </div>
      </section>

      <section className="rounded-xl bg-white p-5 ring-1 ring-border">
        <div className="flex items-center gap-3"><h2 className="display-sm text-2xl">Bookings</h2>{pending > 0 && <span className="chip bg-[#fff1cc] text-warning">{pending} to confirm</span>}</div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-muted"><tr>{["When", "Guest", "People", "Note", "Status", ""].map((h) => <th key={h} className="py-1.5 pr-3 font-medium">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-border">
              {books.map((b) => (
                <tr key={b.id} className={b.status === "cancelled" || b.status === "no_show" ? "text-muted" : ""}>
                  <td className="py-2.5 pr-3 whitespace-nowrap font-medium">{fmtDateTime(b.at, r.timezone)}</td>
                  <td className="pr-3">{b.name} <a href={`tel:${b.phone}`} dir="ltr" className="text-muted underline">{b.phone}</a></td>
                  <td className="pr-3">{b.partySize}</td>
                  <td className="max-w-56 truncate pr-3 text-muted">{b.note}</td>
                  <td className="pr-3"><span className={`chip ${b.status === "requested" ? "bg-[#fff1cc] text-warning" : b.status === "confirmed" ? "bg-accent-soft text-accent-ink" : "bg-surface"}`}>{LABEL[b.status] ?? b.status}</span></td>
                  <td className="whitespace-nowrap text-right">{(NEXT[b.status] ?? []).map(([st, l]) => <form key={st} action={setBookingAction.bind(null, rid, b.id, st)} className="inline"><button className={st === "confirmed" || st === "seated" ? "btn-dark btn-sm ms-1" : "btn-ghost btn-sm"}>{l}</button></form>)}</td>
                </tr>
              ))}
              {books.length === 0 && <tr><td colSpan={6} className="py-6 text-center text-muted">{s.reservations ? "No upcoming bookings." : "Turn on table bookings above to take them online."}</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl bg-white p-5 ring-1 ring-border">
        <h2 className="display-sm text-2xl">Latest online orders</h2>
        <ul className="mt-3 divide-y divide-border text-sm">
          {recent.map((t) => {
            const tot = t.total ?? computeTotals(items.filter((i) => i.tabId === t.id), { discount: t.discount, serviceBps: r.serviceBps, taxBps: r.taxBps, serviceWaived: t.serviceWaived }).total;
            return <li key={t.id} className="flex flex-wrap items-center gap-3 py-2.5"><span className="chip bg-surface">{t.kind === "delivery" ? "Delivery" : "Pickup"}</span><span className="font-medium">{t.customerName}</span><span className="text-muted">{fmtDateTime(t.openedAt, r.timezone)}</span><span className="ms-auto tabular-nums">{fmt(tot)}</span><span className={`chip ${t.status === "open" ? "bg-[#fff1cc] text-warning" : "bg-accent-soft text-accent-ink"}`}>{t.status === "open" ? "Open" : t.status === "closed" ? "Done" : "Void"}</span></li>;
          })}
          {recent.length === 0 && <li className="py-6 text-center text-muted">No online orders yet.</li>}
        </ul>
      </section>
    </div>
  );
}
