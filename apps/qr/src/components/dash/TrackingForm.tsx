"use client";
import { useState } from "react";

type Init = { utm: boolean; utmSource: string; ga4Id: string; hasGa4Secret: boolean; metaPixelId: string; hasMetaToken: boolean };

export function TrackingForm({ init, canManage }: { init: Init; canManage: boolean }) {
  const [f, setF] = useState({ utm: init.utm, utmSource: init.utmSource, ga4Id: init.ga4Id, ga4Secret: "", metaPixelId: init.metaPixelId, metaToken: "" });
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    const r = await fetch("/api/account/tracking", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(f) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    setMsg(r.ok ? { ok: true, t: "Saved. New scans use these settings." } : { ok: false, t: j.error ?? "Couldn't save." });
    if (r.ok) setF({ ...f, ga4Secret: "", metaToken: "" });
  }
  return (
    <form onSubmit={save} className="space-y-5">
      <fieldset disabled={!canManage} className="space-y-5">
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" className="mt-1 size-4 accent-accent" checked={f.utm} onChange={set("utm")} />
          <span><strong className="block">Add UTM tags to links</strong><span className="text-muted">Website links get utm_source, utm_medium=qr and utm_campaign set to the code&apos;s name, so scans show up in your own analytics.</span></span>
        </label>
        <label className="block text-sm">UTM source<input className="input mt-1 max-w-xs" value={f.utmSource} onChange={set("utmSource")} placeholder="scanwise" /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">Google Analytics 4 measurement ID<input className="input mt-1" value={f.ga4Id} onChange={set("ga4Id")} placeholder="G-ABC123XYZ" autoCapitalize="characters" /></label>
          <label className="block text-sm">GA4 API secret<input className="input mt-1" type="password" autoComplete="off" value={f.ga4Secret} onChange={set("ga4Secret")} placeholder={init.hasGa4Secret ? "Saved. Type a new one to replace it" : "Admin → Data streams → Measurement Protocol"} /></label>
          <label className="block text-sm">Meta pixel ID<input className="input mt-1" inputMode="numeric" value={f.metaPixelId} onChange={set("metaPixelId")} placeholder="1234567890" /></label>
          <label className="block text-sm">Meta Conversions API token<input className="input mt-1" type="password" autoComplete="off" value={f.metaToken} onChange={set("metaToken")} placeholder={init.hasMetaToken ? "Saved. Type a new one to replace it" : "Events Manager → Settings → Generate token"} /></label>
        </div>
        <p className="text-sm text-muted">Each human scan is sent from our server as a <code>qr_scan</code> event to GA4 and a <code>QRScan</code> event to Meta. Type a single dash (-) in a secret field to remove it.</p>
        {msg && <p role="status" className={`text-sm ${msg.ok ? "text-accent-ink" : "text-danger"}`}>{msg.t}</p>}
        {canManage && <button className="btn-primary" disabled={busy}>{busy ? "Saving…" : "Save tracking"}</button>}
      </fieldset>
    </form>
  );
}
