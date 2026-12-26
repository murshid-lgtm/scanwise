import { asc, desc, eq, sql } from "drizzle-orm";
import { db, promos, priceRules, loyaltyMembers, menuCategories } from "@core/db";
import { requireOwnedRestaurant } from "@/lib/restaurant/access";
import { fmt, amount } from "@/lib/restaurant/money";
import { loyaltyOf, offerPct } from "@/lib/restaurant/offers";
import { fmtDateTime } from "@/lib/restaurant/time";
import { Flash } from "@core/components/ui/Flash";
import { Submit, ConfirmSubmit } from "@core/components/ui/forms";
import { saveLoyaltyAction, addPromoAction, togglePromoAction, deletePromoAction, addRuleAction, toggleRuleAction, deleteRuleAction } from "../../offer-actions";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default async function Offers({ params, searchParams }: { params: Promise<{ rid: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { rid } = await params;
  const sp = await searchParams;
  const { restaurant: r } = await requireOwnedRestaurant(rid);
  const lo = loyaltyOf(r);
  const [codes, rules, cats, top, [stats]] = await Promise.all([
    db.select().from(promos).where(eq(promos.restaurantId, rid)).orderBy(desc(promos.createdAt)),
    db.select().from(priceRules).where(eq(priceRules.restaurantId, rid)).orderBy(asc(priceRules.fromTime)),
    db.select({ id: menuCategories.id, name: menuCategories.name }).from(menuCategories).where(eq(menuCategories.restaurantId, rid)).orderBy(asc(menuCategories.sortOrder)),
    db.select().from(loyaltyMembers).where(eq(loyaltyMembers.restaurantId, rid)).orderBy(desc(loyaltyMembers.spent)).limit(15),
    db.select({ n: sql<number>`count(*)::int`, points: sql<number>`coalesce(sum(${loyaltyMembers.points}),0)::int`, repeat: sql<number>`count(*) filter (where ${loyaltyMembers.visits} > 1)::int` }).from(loyaltyMembers).where(eq(loyaltyMembers.restaurantId, rid)),
  ]);
  const liveNow = rules.filter((x) => offerPct([x], "", r.timezone) > 0 || (x.categoryIds.length > 0 && x.categoryIds.some((c) => offerPct([x], c, r.timezone) > 0)));

  return (
    <div className="space-y-6">
      <Flash ok={sp.ok} error={sp.error} />

      {/* Loyalty */}
      <section className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
        <form action={saveLoyaltyAction.bind(null, rid)} className="space-y-4 rounded-xl bg-white p-5 ring-1 ring-border">
          <div className="flex items-start justify-between gap-3">
            <div><h2 className="display-sm text-2xl">Loyalty points</h2><p className="mt-1 text-sm text-muted">Guests add their mobile number to the bill, from their phone or at the POS, and earn points when it closes.</p></div>
            <label className="flex shrink-0 items-center gap-2 text-sm font-semibold"><input type="checkbox" name="enabled" aria-label="Loyalty programme on" defaultChecked={lo.enabled} className="size-5 accent-ink" />On</label>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div><label className="label" htmlFor="ppq">Points per QAR 1</label><input id="ppq" name="pointsPerQar" type="number" min={1} max={100} defaultValue={lo.pointsPerQar} className="input" /></div>
            <div><label className="label" htmlFor="rp">Points for a reward</label><input id="rp" name="rewardPoints" type="number" min={10} defaultValue={lo.rewardPoints} className="input" /></div>
            <div><label className="label" htmlFor="rv">Reward value (QAR)</label><input id="rv" name="rewardValue" inputMode="decimal" defaultValue={amount(lo.rewardValue)} className="input" /></div>
          </div>
          <p className="hint">With these numbers a guest gets {fmt(lo.rewardValue)} off after spending about {fmt(Math.round((lo.rewardPoints / lo.pointsPerQar) * 100))}: {((lo.rewardValue / ((lo.rewardPoints / lo.pointsPerQar) * 100)) * 100).toFixed(1)}% back.</p>
          <Submit>Save loyalty</Submit>
        </form>
        <div className="rounded-xl bg-white p-5 ring-1 ring-border">
          <div className="grid grid-cols-3 gap-3 text-center">
            {[["Members", stats.n], ["Came back", stats.repeat], ["Points out", stats.points]].map(([l, v]) => <div key={l} className="rounded-lg bg-surface p-3"><p className="display text-3xl">{Number(v).toLocaleString("en")}</p><p className="text-xs text-muted">{l}</p></div>)}
          </div>
          <p className="mb-2 mt-5 font-semibold">Best guests</p>
          {top.length === 0 ? <p className="text-sm text-muted">No members yet. They appear after their first bill closes.</p> : (
            <table className="w-full text-sm">
              <thead className="text-left text-muted"><tr>{["Guest", "Visits", "Spent", "Points", "Last visit"].map((h) => <th key={h} className="py-1.5 font-medium">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-border">{top.map((m) => (
                <tr key={m.id}><td className="py-2"><span className="font-medium">{m.name || "Guest"}</span> <span dir="ltr" className="text-muted">{m.phone}</span></td><td>{m.visits}</td><td className="tabular-nums">{fmt(m.spent)}</td><td className="font-semibold">{m.points}</td><td className="text-muted">{m.lastVisit ? fmtDateTime(m.lastVisit, r.timezone) : "—"}</td></tr>
              ))}</tbody>
            </table>
          )}
        </div>
      </section>

      {/* Promo codes */}
      <section className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-xl bg-white p-5 ring-1 ring-border">
          <h2 className="display-sm text-2xl">Promo codes</h2>
          <p className="mt-1 text-sm text-muted">Guests type them on their bill; staff can add them at the POS. One offer per bill.</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-muted"><tr>{["Code", "Off", "Min. bill", "Used", "Dates", ""].map((h) => <th key={h} className="py-1.5 pr-3 font-medium">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-border">
                {codes.map((p) => (
                  <tr key={p.id} className={p.active ? "" : "text-muted"}>
                    <td className="py-2 pr-3 font-mono font-semibold">{p.code}</td>
                    <td className="pr-3">{p.kind === "pct" ? `${p.value}%` : fmt(p.value)}</td>
                    <td className="pr-3">{p.minSpend ? fmt(p.minSpend) : "—"}</td>
                    <td className="pr-3">{p.uses}{p.maxUses !== null ? ` / ${p.maxUses}` : ""}</td>
                    <td className="pr-3 whitespace-nowrap">{p.startsOn || p.endsOn ? `${p.startsOn ?? "…"} → ${p.endsOn ?? "…"}` : "Always"}</td>
                    <td className="whitespace-nowrap text-right">
                      <form action={togglePromoAction.bind(null, rid, p.id)} className="inline"><button className="btn-ghost btn-sm">{p.active ? "Pause" : "Resume"}</button></form>
                      <form action={deletePromoAction.bind(null, rid, p.id)} className="inline"><ConfirmSubmit message={`Delete ${p.code}?`}>×</ConfirmSubmit></form>
                    </td>
                  </tr>
                ))}
                {codes.length === 0 && <tr><td colSpan={6} className="py-6 text-center text-muted">No promo codes yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
        <form action={addPromoAction.bind(null, rid)} className="h-fit space-y-4 rounded-xl bg-white p-5 ring-1 ring-border">
          <h3 className="font-semibold">New promo code</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="code">Code</label><input id="code" name="code" required placeholder="WELCOME10" className="input font-mono uppercase" /></div>
            <div><label className="label" htmlFor="kind">Type</label><select id="kind" name="kind" className="input"><option value="pct">Percent off</option><option value="amount">QAR off</option></select></div>
            <div><label className="label" htmlFor="value">Value</label><input id="value" name="value" required inputMode="decimal" placeholder="10" className="input" /></div>
            <div><label className="label" htmlFor="minSpend">Minimum bill (QAR)</label><input id="minSpend" name="minSpend" inputMode="decimal" placeholder="0" className="input" /></div>
            <div><label className="label" htmlFor="maxUses">Max uses</label><input id="maxUses" name="maxUses" type="number" min={1} placeholder="No limit" className="input" /></div>
            <div />
            <div><label className="label" htmlFor="startsOn">From</label><input id="startsOn" name="startsOn" type="date" className="input" /></div>
            <div><label className="label" htmlFor="endsOn">Until</label><input id="endsOn" name="endsOn" type="date" className="input" /></div>
          </div>
          <Submit>Create code</Submit>
        </form>
      </section>

      {/* Happy hour */}
      <section className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-xl bg-white p-5 ring-1 ring-border">
          <div className="flex items-center gap-3"><h2 className="display-sm text-2xl">Happy hours</h2>{liveNow.length > 0 && <span className="chip bg-accent text-ink">On now: {liveNow.map((x) => x.name).join(", ")}</span>}</div>
          <p className="mt-1 text-sm text-muted">Prices drop automatically on the guest menu and the POS during these hours. Guests see the old price crossed out.</p>
          <ul className="mt-4 divide-y divide-border">
            {rules.map((x) => (
              <li key={x.id} className={`flex flex-wrap items-center gap-3 py-3 ${x.active ? "" : "text-muted"}`}>
                <span className="display text-3xl">−{x.pctOff}%</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{x.name}</p>
                  <p className="text-sm text-muted">{x.days.length === 7 ? "Every day" : x.days.map((d) => DAYS[d]).join(", ")} · {x.fromTime}–{x.toTime} · {x.categoryIds.length ? cats.filter((c) => x.categoryIds.includes(c.id)).map((c) => c.name).join(", ") : "Whole menu"}</p>
                </div>
                <form action={toggleRuleAction.bind(null, rid, x.id)}><button className="btn-ghost btn-sm">{x.active ? "Pause" : "Resume"}</button></form>
                <form action={deleteRuleAction.bind(null, rid, x.id)}><ConfirmSubmit message={`Delete ${x.name}?`}>×</ConfirmSubmit></form>
              </li>
            ))}
            {rules.length === 0 && <li className="py-6 text-center text-sm text-muted">No happy hours yet. Try 20% off drinks on weekday afternoons.</li>}
          </ul>
        </div>
        <form action={addRuleAction.bind(null, rid)} className="h-fit space-y-4 rounded-xl bg-white p-5 ring-1 ring-border">
          <h3 className="font-semibold">New happy hour</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="hn">Name</label><input id="hn" name="name" placeholder="Afternoon coffee" className="input" /></div>
            <div><label className="label" htmlFor="pct">Percent off</label><input id="pct" name="pctOff" type="number" min={1} max={90} required placeholder="20" className="input" /></div>
            <div><label className="label" htmlFor="ft">From</label><input id="ft" name="fromTime" type="time" required defaultValue="15:00" className="input" /></div>
            <div><label className="label" htmlFor="tt">Until</label><input id="tt" name="toTime" type="time" required defaultValue="18:00" className="input" /></div>
          </div>
          <fieldset><legend className="label">Days</legend><div className="flex flex-wrap gap-2">{DAYS.map((d, i) => <label key={d} className="flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-sm"><input type="checkbox" name="days" value={i} defaultChecked className="accent-ink" />{d}</label>)}</div></fieldset>
          {cats.length > 0 && <fieldset><legend className="label">Only these sections <span className="font-normal text-muted">(none = whole menu)</span></legend><div className="flex flex-wrap gap-2">{cats.map((c) => <label key={c.id} className="flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-sm"><input type="checkbox" name="categoryIds" value={c.id} className="accent-ink" />{c.name}</label>)}</div></fieldset>}
          <Submit>Add happy hour</Submit>
        </form>
      </section>
    </div>
  );
}
