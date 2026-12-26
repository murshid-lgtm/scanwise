"use client";
import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { PLANS, qar, YEARLY_LABEL, type PlanId } from "@core/lib/plans";
import { planRequestLink } from "@core/lib/whatsapp";

export function PlanCards({ current, onPick, busy, soon, email }: { current?: PlanId; onPick?: (p: PlanId, i: "monthly" | "yearly") => void; busy?: string | null; soon?: boolean; email?: string | null }) {
  const [yearly, setYearly] = useState(true);
  return (
    <div>
      <div role="radiogroup" aria-label="Billing period" className="mb-10 inline-flex rounded-full bg-surface p-1 text-sm font-semibold">
        {([["Monthly", false], [YEARLY_LABEL, true]] as const).map(([l, v]) => (
          <button key={l} type="button" role="radio" aria-checked={yearly === v} onClick={() => setYearly(v)} className={`relative rounded-full px-4 py-2 transition-colors ${yearly === v ? "text-bg" : "text-muted hover:text-ink"}`}>
            {yearly === v && <motion.span layoutId="billing-toggle" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
            <span className="relative">{l}</span>
          </button>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {(Object.keys(PLANS) as PlanId[]).map((id) => {
          const p = PLANS[id];
          const price = Math.round((yearly ? p.yearly / 12 : p.monthly) * 100) / 100;
          const featured = id === "pro";
          return (
            <div key={id} className={`flex flex-col rounded-xl p-7 transition-transform duration-300 hover:-translate-y-1 ${featured ? "bg-ink text-white shadow-pop" : "border border-border bg-white"}`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="display-sm text-2xl">{p.name}</h3>
                {featured && <span className="chip bg-accent text-ink">Most picked</span>}
              </div>
              <p className={`mt-2 min-h-12 text-sm ${featured ? "text-white/65" : "text-muted"}`}>{p.blurb}</p>
              <p className="mt-6 flex items-baseline gap-1">
                <motion.span key={`${id}${yearly}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="display text-5xl"><span className="mr-1 align-top text-xl font-semibold">QAR</span>{price % 1 ? price.toFixed(2) : price}</motion.span>
                <span className={`text-sm ${featured ? "text-white/60" : "text-muted"}`}>/month</span>
              </p>
              <p className={`mt-1 h-5 text-sm ${featured ? "text-white/60" : "text-muted"}`}>{id === "free" ? "Free forever" : yearly ? `${qar(p.yearly)} billed yearly` : "Billed monthly"}</p>
              <ul className="mt-6 flex-1 space-y-2.5 text-[15px]">
                {p.features.map((f) => <li key={f} className="flex gap-2.5"><span aria-hidden className={`mt-[7px] size-2 shrink-0 rounded-full ${featured ? "bg-accent" : "bg-ink/30"}`} />{f}</li>)}
              </ul>
              {current === id && !onPick ? (
                <span className={`mt-8 flex h-11 items-center justify-center rounded-full text-sm font-semibold ${featured ? "bg-white/10" : "bg-surface"}`}>Your current plan</span>
              ) : soon ? (
                id === "free" ? <span className={`mt-8 flex h-11 items-center justify-center rounded-full text-sm font-medium ${featured ? "bg-white/10 text-white/70" : "bg-surface text-muted"}`}>Included</span>
                  : <a href={planRequestLink({ app: "ScanWise", plan: p.name, yearly, price: yearly ? p.yearly : p.monthly, email })} target="_blank" rel="noopener" className={`${featured ? "btn-primary" : "btn-secondary"} mt-8`}>Get {p.name} on WhatsApp</a>
              ) : onPick ? (
                current === id ? <span className={`mt-8 flex h-11 items-center justify-center rounded-full text-sm font-semibold ${featured ? "bg-white/10" : "bg-surface"}`}>Your current plan</span>
                  : id === "free" ? <span className="mt-8 h-11" />
                  : <button type="button" className={`${featured ? "btn-primary" : "btn-secondary"} mt-8`} disabled={!!busy} onClick={() => onPick(id, yearly ? "yearly" : "monthly")}>{busy === id ? "Opening…" : `Choose ${p.name}`}</button>
              ) : (
                id === "free" ? <Link href="/login?next=/dashboard/new" className={`${featured ? "btn-primary" : "btn-secondary"} mt-8`}>Start free</Link>
                  : <a href={planRequestLink({ app: "ScanWise", plan: p.name, yearly, price: yearly ? p.yearly : p.monthly })} target="_blank" rel="noopener" className={`${featured ? "btn-primary" : "btn-secondary"} mt-8`}>Get {p.name} on WhatsApp</a>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
