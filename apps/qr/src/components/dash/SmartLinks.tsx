"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Rule = { kind: "device"; value: "ios" | "android" | "desktop"; url: string } | { kind: "country"; value: string; url: string } | { kind: "time"; days: number[]; from: string; to: string; url: string } | { kind: "date"; from: string; to?: string; url: string };
type Ab = { enabled: boolean; variants: { label: string; url: string; weight: number }[] };
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const COUNTRIES: [string, string][] = [["QA", "Qatar"], ["SA", "Saudi Arabia"], ["AE", "UAE"], ["KW", "Kuwait"], ["BH", "Bahrain"], ["OM", "Oman"], ["EG", "Egypt"], ["IN", "India"], ["PK", "Pakistan"], ["GB", "United Kingdom"], ["US", "United States"]];

export function SmartLinks({ id, isUrl = true, canEdit, plan, rules: initRules, ab: initAb, variants, domains, domainId, defaultHost, expiresAt: initExp, expiredUrl: initExpUrl }: {
  id: string; isUrl?: boolean; canEdit: boolean; plan: { name: string; rules: boolean; ab: boolean }; rules: Rule[]; ab: Ab | null;
  variants: { variant: string | null; n: number }[] | null; domains: { id: string; hostname: string }[]; domainId: string | null; defaultHost: string;
  /** "2027-03-01T23:59" in Qatar time, or "" */
  expiresAt: string; expiredUrl: string;
}) {
  const router = useRouter();
  const [rules, setRules] = useState<Rule[]>(initRules);
  const [ab, setAb] = useState<Ab>(initAb ?? { enabled: false, variants: [{ label: "A", url: "", weight: 50 }, { label: "B", url: "", weight: 50 }] });
  const [domain, setDomain] = useState(domainId ?? "");
  const [expiresAt, setExpiresAt] = useState(initExp);
  const [expiredUrl, setExpiredUrl] = useState(initExpUrl);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const lock = !canEdit || !plan.rules;

  const add = (kind: Rule["kind"]) => setRules((r) => [...r, kind === "device" ? { kind, value: "ios", url: "" } : kind === "country" ? { kind, value: "QA", url: "" } : kind === "date" ? { kind, from: "", to: "", url: "" } : { kind, days: [0, 1, 2, 3, 4, 5, 6], from: "07:00", to: "11:00", url: "" }]);
  const upd = (i: number, patch: Partial<Rule>) => setRules((r) => r.map((x, j) => (j === i ? ({ ...x, ...patch } as Rule) : x)));

  async function save() {
    setBusy(true); setMsg(null);
    const res = await fetch(`/api/codes/${id}/smart`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ rules, ab: plan.ab ? ab : null, domainId: domain || null, expiresAt: expiresAt || null, expiredUrl: expiredUrl || null }) }).catch(() => null);
    const j = res ? await res.json().catch(() => ({})) : { error: "No connection." };
    setBusy(false);
    if (!res?.ok) return setMsg({ error: j.error ?? "Couldn't save." });
    setMsg({ ok: "Saved. New scans follow these rules straight away." });
    router.refresh();
  }

  return (
    <section className="mt-6 rounded-xl bg-white p-5 ring-1 ring-border sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="display-sm text-2xl">{isUrl ? "Smart link" : "Link settings"}</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted">{isUrl ? "Send people to different pages depending on their phone, country, the time of day or the date, and test two pages against each other. The printed code stays the same." : "Set an end date for a campaign, or print it on your own short domain."}</p>
        </div>
        {!plan.rules && <a href="/dashboard/billing" className="btn-primary btn-sm">Upgrade to use</a>}
      </div>

      {variants && variants.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">{variants.map((v) => <span key={v.variant ?? "base"} className="chip bg-surface px-3 py-1.5 text-sm">{v.variant ? v.variant.replace(/^rule:/, "Rule: ").replace(/^ab:/, "Variant ") : "Main link"} · <b className="ms-1">{v.n}</b></span>)}</div>
      )}

      {isUrl && <>
      <fieldset disabled={lock} className="mt-5 space-y-3 disabled:opacity-60">
        <legend className="mb-2 font-semibold">Rules <span className="font-normal text-muted">(the first one that matches wins)</span></legend>
        {rules.map((r, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2 rounded-lg bg-surface p-3">
            <span className="text-sm font-semibold">If</span>
            {r.kind === "device" && <select aria-label="Device" className="input h-10 w-auto" value={r.value} onChange={(e) => upd(i, { value: e.target.value as "ios" })}><option value="ios">iPhone / iPad</option><option value="android">Android</option><option value="desktop">Computer</option></select>}
            {r.kind === "country" && <select aria-label="Country" className="input h-10 w-auto" value={r.value} onChange={(e) => upd(i, { value: e.target.value })}>{COUNTRIES.map(([c, n]) => <option key={c} value={c}>in {n}</option>)}</select>}
            {r.kind === "time" && (
              <>
                <span className="flex gap-1">{DAYS.map((d, k) => <button key={d} type="button" aria-pressed={r.days.includes(k)} onClick={() => upd(i, { days: r.days.includes(k) ? r.days.filter((x) => x !== k) : [...r.days, k].sort() })} className={`h-8 rounded-full px-2 text-xs font-semibold ${r.days.includes(k) ? "bg-ink text-white" : "bg-white"}`}>{d}</button>)}</span>
                <input aria-label="From" type="time" className="input h-10 w-28" value={r.from} onChange={(e) => upd(i, { from: e.target.value })} />–<input aria-label="Until" type="time" className="input h-10 w-28" value={r.to} onChange={(e) => upd(i, { to: e.target.value })} />
                <span className="text-xs text-muted">Qatar time</span>
              </>
            )}
            {r.kind === "date" && (
              <>
                <span className="text-sm">from</span><input aria-label="Starts" type="datetime-local" className="input h-10 w-auto" value={r.from} onChange={(e) => upd(i, { from: e.target.value })} />
                <span className="text-sm">until</span><input aria-label="Ends" type="datetime-local" className="input h-10 w-auto" value={r.to ?? ""} onChange={(e) => upd(i, { to: e.target.value })} />
                <span className="text-xs text-muted">Qatar time · leave “until” empty to keep it</span>
              </>
            )}
            <span className="text-sm font-semibold">go to</span>
            <input aria-label="Rule destination" type="url" placeholder="https://…" className="input h-10 min-w-48 flex-1" value={r.url} onChange={(e) => upd(i, { url: e.target.value })} />
            <button type="button" aria-label="Remove rule" className="btn-ghost btn-sm" onClick={() => setRules((x) => x.filter((_, j) => j !== i))}>×</button>
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-secondary btn-sm" onClick={() => add("device")}>+ By device</button>
          <button type="button" className="btn-secondary btn-sm" onClick={() => add("country")}>+ By country</button>
          <button type="button" className="btn-secondary btn-sm" onClick={() => add("time")}>+ By time of day</button>
          <button type="button" className="btn-secondary btn-sm" onClick={() => add("date")}>+ From a date</button>
        </div>
      </fieldset>

      <fieldset disabled={!canEdit || !plan.ab} className="mt-6 disabled:opacity-60">
        <legend className="mb-2 flex items-center gap-3 font-semibold">A/B test {!plan.ab && <span className="chip bg-surface text-muted">Growth and Scale</span>}</legend>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-ink" checked={ab.enabled} onChange={(e) => setAb({ ...ab, enabled: e.target.checked })} />Split the people no rule catches between these pages</label>
        {ab.enabled && (
          <div className="mt-3 space-y-2">
            {ab.variants.map((v, i) => (
              <div key={i} className="flex flex-wrap items-center gap-2">
                <span className="grid size-9 place-items-center rounded-full bg-ink font-semibold text-white">{v.label}</span>
                <input aria-label={`Page ${v.label}`} type="url" placeholder="https://…" className="input h-10 min-w-48 flex-1" value={v.url} onChange={(e) => setAb({ ...ab, variants: ab.variants.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)) })} />
                <input aria-label={`Share for ${v.label}`} type="number" min={0} max={100} className="input h-10 w-20" value={v.weight} onChange={(e) => setAb({ ...ab, variants: ab.variants.map((x, j) => (j === i ? { ...x, weight: Number(e.target.value) } : x)) })} /><span className="text-sm text-muted">%</span>
              </div>
            ))}
            {ab.variants.length < 4 && <button type="button" className="btn-ghost btn-sm" onClick={() => setAb({ ...ab, variants: [...ab.variants, { label: "ABCD"[ab.variants.length], url: "", weight: 25 }] })}>+ Another page</button>}
          </div>
        )}
      </fieldset>
      </>}

      <fieldset disabled={lock} className="mt-6 disabled:opacity-60">
        <legend className="mb-2 font-semibold">End date</legend>
        <p className="mb-2 text-sm text-muted">When the campaign is over, the code stops opening the offer. People who scan it after that see your fallback page, or a short “this offer has ended” note.</p>
        <div className="flex flex-wrap items-center gap-2">
          <input aria-label="Stops working after" type="datetime-local" className="input h-10 w-auto" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
          <input aria-label="After it ends, go to" type="url" placeholder="After it ends, go to (optional) https://…" className="input h-10 min-w-56 flex-1" value={expiredUrl} onChange={(e) => setExpiredUrl(e.target.value)} />
          {expiresAt && <button type="button" className="btn-ghost btn-sm" onClick={() => { setExpiresAt(""); setExpiredUrl(""); }}>Remove end date</button>}
        </div>
      </fieldset>

      <div className="mt-6">
        <p className="label">Printed link domain</p>
        {domains.length ? (
          <select aria-label="Short link domain" disabled={!canEdit} className="input h-10 w-auto" value={domain} onChange={(e) => setDomain(e.target.value)}>
            <option value="">{defaultHost} (default)</option>
            {domains.map((d) => <option key={d.id} value={d.id}>{d.hostname}</option>)}
          </select>
        ) : <p className="text-sm text-muted">Use your own domain, like go.yourbrand.com. <a href="/dashboard/domains" className="font-semibold text-ink underline">Add one</a>.</p>}
        <p className="hint">Changing the domain changes the code image: reprint it if it&apos;s already out.</p>
      </div>

      {canEdit && (
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button type="button" className="btn-primary" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save smart link"}</button>
          {msg?.ok && <p role="status" className="text-sm text-success">{msg.ok}</p>}
          {msg?.error && <p role="alert" className="text-sm text-danger">{msg.error}</p>}
        </div>
      )}
    </section>
  );
}
