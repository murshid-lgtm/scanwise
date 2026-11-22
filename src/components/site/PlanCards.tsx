"use client";
import { useState } from "react";
import Link from "next/link";
import { PLANS, type PlanId } from "@/lib/plans";

export function PlanCards({ current, onPick, busy }: { current?: PlanId; onPick?: (p: PlanId, i: "monthly" | "yearly") => void; busy?: string | null }) {
  const [yearly, setYearly] = useState(true);
  return (
    <div>
      <div className="mb-8 flex justify-center">
        <div role="radiogroup" aria-label="Billing period" className="flex rounded-full bg-surface p-1 text-sm font-bold">
          {[["Monthly", false], ["Yearly · 2+ months free", true]].map(([l, v]) => (
            <button key={String(l)} type="button" role="radio" aria-checked={yearly === v} onClick={() => setYearly(v as boolean)}
              className={`rounded-full px-4 py-2 ${yearly === v ? "bg-bg shadow-card" : "text-muted"}`}>{l}</button>
          ))}
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {(Object.keys(PLANS) as PlanId[]).map((id) => {
          const p = PLANS[id];
          const price = yearly ? p.yearly / 12 : p.monthly;
          const popular = id === "pro";
          return (
            <div key={id} className={`card relative flex flex-col p-6 ${popular ? "ring-2 ring-accent" : ""}`}>
              {popular && <span className="chip absolute -top-3 left-6 bg-accent text-on-accent">Most popular</span>}
              <h3 className="text-lg font-extrabold">{p.name}</h3>
              <p className="mt-1 min-h-10 text-sm text-muted">{p.blurb}</p>
              <p className="mt-4"><span className="text-4xl font-extrabold">${price % 1 ? price.toFixed(2) : price}</span><span className="text-muted"> /month</span></p>
              <p className="h-5 text-xs text-muted">{id !== "free" && yearly ? `$${p.yearly} billed yearly` : id === "free" ? "Free forever" : "billed monthly"}</p>
              <ul className="mt-5 flex-1 space-y-2 text-sm">{p.features.map((f) => <li key={f} className="flex gap-2"><span className="text-success" aria-hidden>✓</span>{f}</li>)}</ul>
              {onPick ? (
                current === id ? <span className="btn-secondary mt-6 pointer-events-none">Current plan</span>
                  : id === "free" ? <span className="mt-6 h-10" />
                  : <button type="button" className={`${popular ? "btn-primary" : "btn-secondary"} mt-6`} disabled={!!busy} onClick={() => onPick(id, yearly ? "yearly" : "monthly")}>{busy === id ? "Opening…" : `Choose ${p.name}`}</button>
              ) : (
                <Link href={id === "free" ? "/login?next=/dashboard/new" : `/login?next=/dashboard/billing`} className={`${popular ? "btn-primary" : "btn-secondary"} mt-6`}>{id === "free" ? "Start free" : `Get ${p.name}`}</Link>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
