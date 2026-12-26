"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { PlanCards } from "@/components/site/PlanCards";
import type { PlanId } from "@core/lib/plans";
import { Icon } from "@core/components/icons";
import { SALES_WHATSAPP_DISPLAY } from "@core/lib/whatsapp";

export function BillingClient({ current, enabled, devSwitch, hasCustomer, email }: { current: PlanId; enabled: boolean; devSwitch: boolean; hasCustomer: boolean; email?: string | null }) {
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
        <div className="flex items-start gap-4 rounded-xl bg-white p-5 ring-1 ring-border">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft"><Icon name="card" /></span>
          <div>
            <p className="font-semibold">Upgrade by WhatsApp</p>
            <p className="mt-1 text-sm text-muted">Pick a plan below and send us the message it writes for you ({SALES_WHATSAPP_DISPLAY}). We&apos;ll confirm payment by bank transfer or cash and switch your plan on, usually the same day.</p>
            {devSwitch && (
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-dashed border-border pt-4">
                <span className="text-xs font-semibold text-warning">Developer only:</span>
                {(["free", "pro", "business", "agency"] as PlanId[]).map((p) => (
                  <button key={p} type="button" className={p === current ? "btn-dark btn-sm" : "btn-secondary btn-sm"} disabled={!!busy} onClick={() => go("/api/billing/dev", { plan: p }, p)}>Dev: {p}</button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      {enabled && hasCustomer && (
        <button type="button" className="btn-secondary" disabled={!!busy} onClick={() => go("/api/billing/portal", {}, "portal")}>{busy === "portal" ? "Opening…" : "Manage billing, invoices or cancel"}</button>
      )}
      <PlanCards current={current} busy={busy} onPick={enabled ? (plan, interval) => go("/api/billing/checkout", { plan, interval }, plan) : undefined} soon={!enabled} email={email} />
    </div>
  );
}
