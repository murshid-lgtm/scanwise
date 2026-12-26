"use client";
import { useState } from "react";
import Link from "next/link";
import { MENU_PLANS, MENU_PLAN_IDS, qar, YEARLY_LABEL } from "@core/lib/plans";
import { planRequestLink } from "@core/lib/whatsapp";

export function MenuPlans() {
  const [yearly, setYearly] = useState(true);
  return (
    <div>
      <div role="radiogroup" aria-label="Billing period" className="inline-flex rounded-full bg-white p-1 text-sm font-semibold ring-1 ring-border">
        {([["Monthly", false], [YEARLY_LABEL, true]] as const).map(([l, v]) => (
          <button key={l} type="button" role="radio" aria-checked={yearly === v} onClick={() => setYearly(v)} className={`rounded-full px-4 py-2 transition-colors ${yearly === v ? "bg-ink text-white" : "text-muted hover:text-ink"}`}>{l}</button>
        ))}
      </div>
      <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {MENU_PLAN_IDS.map((id) => {
          const p = MENU_PLANS[id];
          const price = Math.round((yearly ? p.yearly / 12 : p.monthly) * 100) / 100;
          const featured = id === "pro";
          return (
            <div key={id} className={`flex flex-col rounded-xl p-7 ${featured ? "bg-ink text-white shadow-pop" : "bg-white ring-1 ring-border"}`}>
              <div className="flex items-center justify-between gap-2"><h3 className="display-sm text-2xl">{p.name}</h3>{featured && <span className="chip bg-accent text-ink">Most picked</span>}</div>
              <p className={`mt-2 min-h-10 text-sm ${featured ? "text-white/65" : "text-muted"}`}>{p.blurb}</p>
              <p className="mt-6 flex items-baseline gap-1"><span className="display text-5xl"><span className="me-1 align-top text-xl font-semibold">QAR</span>{price % 1 ? price.toFixed(2) : price}</span><span className={`text-sm ${featured ? "text-white/60" : "text-muted"}`}>/month</span></p>
              <p className={`mt-1 h-5 text-sm ${featured ? "text-white/60" : "text-muted"}`}>{id === "free" ? "Free for one small place" : yearly ? `${qar(p.yearly)} billed yearly` : "Billed monthly"}</p>
              <ul className="mt-6 flex-1 space-y-2.5 text-[15px]">{p.features.map((f) => <li key={f} className="flex gap-2.5"><span aria-hidden className={`mt-[7px] size-2 shrink-0 rounded-full ${featured ? "bg-accent" : "bg-ink/30"}`} />{f}</li>)}</ul>
              {id === "free" ? <Link href="/login" className={`${featured ? "btn-primary" : "btn-secondary"} mt-8`}>Start free</Link>
                : <a href={planRequestLink({ app: "Tablewise", plan: p.name, yearly, price: yearly ? p.yearly : p.monthly })} target="_blank" rel="noopener" className={`${featured ? "btn-primary" : "btn-secondary"} mt-8`}>Get {p.name} on WhatsApp</a>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
