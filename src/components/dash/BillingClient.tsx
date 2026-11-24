"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { PlanCards } from "@/components/site/PlanCards";
import type { PlanId } from "@/lib/plans";

export function BillingClient({ current, enabled, devSwitch, hasCustomer }: { current: PlanId; enabled: boolean; devSwitch: boolean; hasCustomer: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");
  async function go(url: string, body?: object, key = "x") {
    setBusy(key); setErr("");
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body ?? {}) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { setBusy(null); return setErr(j.error ?? "Something went wrong."); }
    if (j.url) window.location.href = j.url; else { setBusy(null); router.refresh(); }
  }
  return (
    <div className="space-y-6">
      {err && <p className="rounded-md bg-[#fdecee] p-3 text-sm text-danger" role="alert">{err}</p>}
      {!enabled && (
        <div className="rounded-md border border-dashed border-warning/50 bg-bg p-4 text-sm">
          <p className="font-semibold text-warning">Payments aren&apos;t connected yet</p>
          <p className="mt-1 text-muted">Add your Stripe keys and price IDs to turn on checkout. {devSwitch && "Meanwhile, the dev switcher below changes your plan directly so you can test limits."}</p>
          {devSwitch && (
            <div className="mt-3 flex flex-wrap gap-2">{(["free", "pro", "business", "agency"] as PlanId[]).map((p) => (
              <button key={p} type="button" className={p === current ? "btn-primary btn-sm" : "btn-secondary btn-sm"} disabled={!!busy} onClick={() => go("/api/billing/dev", { plan: p }, p)}>Dev: {p}</button>
            ))}</div>
          )}
        </div>
      )}
      {enabled && hasCustomer && (
        <button type="button" className="btn-secondary" disabled={!!busy} onClick={() => go("/api/billing/portal", {}, "portal")}>{busy === "portal" ? "Opening…" : "Manage billing, invoices or cancel"}</button>
      )}
      <PlanCards current={current} busy={busy} onPick={enabled ? (plan, interval) => go("/api/billing/checkout", { plan, interval }, plan) : undefined} />
    </div>
  );
}
