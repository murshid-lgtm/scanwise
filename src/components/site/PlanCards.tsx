"use client";
import { useState } from "react";
import Link from "next/link";
import { PLANS, type PlanId } from "@/lib/plans";

export function PlanCards({ current, onPick, busy }: { current?: PlanId; onPick?: (p: PlanId, i: "monthly" | "yearly") => void; busy?: string | null }) {
  const [yearly, setYearly] = useState(true);
  return (
    <div>
      <div role="radiogroup" aria-label="Billing period" className="mb-8 inline-flex border border-ink text-sm">
        {([["Monthly", false], ["Yearly — 2+ months free", true]] as const).map(([l, v]) => (
          <button key={l} type="button" role="radio" aria-checked={yearly === v} onClick={() => setYearly(v)}
            className={`px-4 py-2 ${yearly === v ? "bg-ink text-bg" : "hover:bg-surface"}`}>{l}</button>
        ))}
      </div>
      <div className="grid border-t border-ink md:grid-cols-4">
        {(Object.keys(PLANS) as PlanId[]).map((id) => {
          const p = PLANS[id];
          const price = yearly ? p.yearly / 12 : p.monthly;
          const featured = id === "pro";
          return (
            <div key={id} className={`flex flex-col border-b border-ink/15 py-6 md:border-b-0 md:px-5 md:first:pl-0 md:[&:not(:first-child)]:border-l ${featured ? "md:border-t-4 md:border-t-accent md:-mt-px md:pt-5" : ""}`}>
              <h3 className="display-sm text-xl">{p.name}</h3>
              <p className="mt-1 min-h-10 text-sm text-muted">{p.blurb}</p>
              <p className="mt-5 flex items-baseline gap-1"><span className="display text-4xl">${price % 1 ? price.toFixed(2) : price}</span><span className="text-sm text-muted">/ month</span></p>
              <p className="spec mt-1 h-4">{id === "free" ? "free forever" : yearly ? `$${p.yearly} billed yearly` : "billed monthly"}</p>
              <ul className="mt-6 flex-1 space-y-2 text-sm">{p.features.map((f) => <li key={f} className="border-t border-ink/10 pt-2">{f}</li>)}</ul>
              {onPick ? (
                current === id ? <span className="spec mt-6 flex h-10 items-center">Your current plan</span>
                  : id === "free" ? <span className="mt-6 h-10" />
                  : <button type="button" className={`${featured ? "btn-primary" : "btn-secondary"} mt-6`} disabled={!!busy} onClick={() => onPick(id, yearly ? "yearly" : "monthly")}>{busy === id ? "Opening…" : `Choose ${p.name}`}</button>
              ) : (
                <Link href={id === "free" ? "/login?next=/dashboard/new" : "/login?next=/dashboard/billing"} className={`${featured ? "btn-primary" : "btn-secondary"} mt-6`}>{id === "free" ? "Start free" : `Choose ${p.name}`}</Link>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
