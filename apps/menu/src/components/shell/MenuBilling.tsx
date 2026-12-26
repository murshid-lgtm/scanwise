"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { MENU_PLANS, MENU_PLAN_IDS, YEARLY_LABEL, qar, type MenuPlanId } from "@core/lib/plans";
import { planRequestLink, SALES_WHATSAPP_DISPLAY } from "@core/lib/whatsapp";

export function MenuBilling({ current, enabled, devSwitch, hasCustomer, email }: { current: MenuPlanId; enabled: boolean; devSwitch: boolean; hasCustomer: boolean; email?: string | null }) {
  const router = useRouter();
  const [yearly, setYearly] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");
  async function go(url: string, body: object, key: string) {
    setBusy(key); setErr("");
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { setBusy(null); return setErr(j.error ?? "Something went wrong."); }
    if (j.url) location.href = j.url; else { setBusy(null); router.refresh(); }
  }
  return (
    <div className="space-y-5">
      {err && <p role="alert" className="rounded-md bg-[#fdecee] p-3 text-sm text-danger">{err}</p>}
      {!enabled && <p className="rounded-xl bg-white p-5 text-sm ring-1 ring-border"><span className="font-semibold">Upgrade by WhatsApp.</span> <span className="text-muted">Pick a plan and send us the message it writes for you ({SALES_WHATSAPP_DISPLAY}). We&apos;ll confirm payment by bank transfer or cash and switch your plan on, usually the same day.</span></p>}
      {devSwitch && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-warning/50 p-4">
          <span className="text-xs font-semibold text-warning">Developer only:</span>
          {MENU_PLAN_IDS.map((p) => <button key={p} type="button" className={p === current ? "btn-dark btn-sm" : "btn-secondary btn-sm"} disabled={!!busy} onClick={() => go("/api/billing/dev", { plan: p }, p)}>Dev: {p}</button>)}
        </div>
      )}
      {enabled && hasCustomer && <button type="button" className="btn-secondary" disabled={!!busy} onClick={() => go("/api/billing/portal", {}, "portal")}>Manage billing, invoices or cancel</button>}
      <div role="radiogroup" aria-label="Billing period" className="inline-flex rounded-full bg-white p-1 text-sm font-semibold ring-1 ring-border">
        {([["Monthly", false], [YEARLY_LABEL, true]] as const).map(([l, v]) => <button key={l} type="button" role="radio" aria-checked={yearly === v} onClick={() => setYearly(v)} className={`rounded-full px-4 py-2 ${yearly === v ? "bg-ink text-white" : "text-muted"}`}>{l}</button>)}
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {MENU_PLAN_IDS.map((id) => {
          const p = MENU_PLANS[id];
          const price = Math.round((yearly ? p.yearly / 12 : p.monthly) * 100) / 100;
          const featured = id === "starter";
          return (
            <div key={id} className={`flex flex-col rounded-xl p-6 ${featured ? "bg-ink text-white shadow-pop" : "bg-white ring-1 ring-border"}`}>
              <p className="display-sm text-2xl">{p.name}</p>
              <p className={`mt-1 min-h-10 text-sm ${featured ? "text-white/65" : "text-muted"}`}>{p.blurb}</p>
              <p className="display mt-4 text-4xl"><span className="mr-1 align-top text-lg font-semibold">QAR</span>{price % 1 ? price.toFixed(2) : price}<span className="text-base font-normal opacity-60">/month</span></p>
              <p className={`mt-1 text-xs ${featured ? "text-white/60" : "text-muted"}`}>{id === "free" ? "Free for one small place" : yearly ? `${qar(p.yearly)} billed yearly` : "Billed monthly"}</p>
              <ul className="mt-5 flex-1 space-y-2 text-sm">{p.features.map((f) => <li key={f}>· {f}</li>)}</ul>
              {current === id ? <span className={`mt-6 flex h-11 items-center justify-center rounded-full text-sm font-semibold ${featured ? "bg-white/10" : "bg-surface"}`}>Your current plan</span>
                : id === "free" ? <span className="mt-6 h-11" />
                : !enabled ? <a href={planRequestLink({ app: "Tablewise", plan: p.name, yearly, price: yearly ? p.yearly : p.monthly, email })} target="_blank" rel="noopener" className={`${featured ? "btn-primary" : "btn-secondary"} mt-6`}>Get {p.name} on WhatsApp</a>
                : <button type="button" className={`${featured ? "btn-primary" : "btn-secondary"} mt-6`} disabled={!!busy} onClick={() => go("/api/billing/checkout", { plan: id, interval: yearly ? "yearly" : "monthly" }, id)}>{busy === id ? "Opening…" : `Choose ${p.name}`}</button>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
