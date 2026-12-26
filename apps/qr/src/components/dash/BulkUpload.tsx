"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { renderSvg } from "@core/lib/qr/render";

type Row = { name: string; url: string };
const SAMPLE = "name,url\nTable 1,https://example.com/menu?t=1\nTable 2,https://example.com/menu?t=2\nSpring flyer,https://example.com/offer";
const COLORS = ["#18181b", "#1d4ed8", "#047857", "#b91c1c", "#7c3aed", "#c2410c"];

/** Small CSV reader: quoted fields, commas or semicolons, a header row with "name" and "url" (or link). */
function parse(text: string): { rows: Row[]; error: string | null } {
  const lines: string[][] = [];
  let cur: string[] = [], f = "", q = false;
  const delim = (text.split("\n")[0].match(/;/g)?.length ?? 0) > (text.split("\n")[0].match(/,/g)?.length ?? 0) ? ";" : ",";
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { f += '"'; i++; } else if (ch === '"') q = false; else f += ch; }
    else if (ch === '"') q = true;
    else if (ch === delim) { cur.push(f); f = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; cur.push(f); lines.push(cur); cur = []; f = ""; }
    else f += ch;
  }
  if (f || cur.length) { cur.push(f); lines.push(cur); }
  const clean = lines.filter((l) => l.some((c) => c.trim()));
  if (!clean.length) return { rows: [], error: null };
  const head = clean[0].map((h) => h.trim().toLowerCase());
  let ni = head.findIndex((h) => ["name", "title", "label"].includes(h));
  let ui = head.findIndex((h) => ["url", "link", "destination", "website"].includes(h));
  let body = clean.slice(1);
  if (ni < 0 || ui < 0) { if (clean[0].length >= 2 && /^https?:|\./.test(clean[0][1])) { ni = 0; ui = 1; body = clean; } else return { rows: [], error: "The first row needs the column names name and url." }; }
  return { rows: body.map((l) => ({ name: (l[ni] ?? "").trim(), url: (l[ui] ?? "").trim() })).filter((r) => r.name || r.url), error: null };
}

export function BulkUpload({ left }: { left: number }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [label, setLabel] = useState("");
  const [fg, setFg] = useState(COLORS[0]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; error?: string; batch?: string } | null>(null);
  const { rows, error } = useMemo(() => parse(text), [text]);
  const bad = rows.filter((r) => !r.name || !/^(https?:\/\/)?[^\s.]+\.[^\s]+$/i.test(r.url));
  const preview = renderSvg("https://qr.mellodeals.com/r/Example12", { fg, pattern: "soft", corner: "round" }, { size: 120 }).svg;

  async function go() {
    setBusy(true); setMsg(null);
    const res = await fetch("/api/codes/bulk", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ label: label || undefined, rows, design: { fg, bg: "#ffffff", pattern: "soft", corner: "round", frame: "none" } }) }).catch(() => null);
    const j = res ? await res.json().catch(() => ({})) : { error: "No connection." };
    setBusy(false);
    if (!res?.ok) return setMsg({ error: j.error ?? "Couldn't create the codes." });
    setMsg({ ok: `${j.created} codes made.`, batch: j.batch });
    setText("");
    router.refresh();
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
      <section className="rounded-xl bg-white p-5 ring-1 ring-border">
        <div className="flex flex-wrap items-center gap-2">
          <label className="btn-dark btn-sm cursor-pointer">Choose CSV file<input type="file" accept=".csv,text/csv,text/plain" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { setText(await f.text()); setLabel((l) => l || f.name.replace(/\.[^.]+$/, "")); } }} /></label>
          <button type="button" className="btn-ghost btn-sm" onClick={() => setText(SAMPLE)}>Use an example</button>
          <a className="btn-ghost btn-sm" download="qr-codes-template.csv" href={`data:text/csv;charset=utf-8,${encodeURIComponent(SAMPLE)}`}>Download template</a>
          <span className="ms-auto text-sm text-muted">{left} editable codes left</span>
        </div>
        <textarea aria-label="CSV" value={text} onChange={(e) => setText(e.target.value)} placeholder={"Or paste here. First row: name,url\n" + SAMPLE.split("\n").slice(1).join("\n")} className="input mt-3 min-h-40 font-mono text-[13px]" />
        {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
        {rows.length > 0 && (
          <div className="mt-4 max-h-80 overflow-auto rounded-lg ring-1 ring-border">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-surface text-left text-muted"><tr><th className="px-3 py-2 font-medium">#</th><th className="px-3 py-2 font-medium">Name</th><th className="px-3 py-2 font-medium">Opens</th></tr></thead>
              <tbody className="divide-y divide-border">{rows.slice(0, 200).map((r, i) => { const off = bad.includes(r); return <tr key={i} className={off ? "bg-[#fde8e8]" : ""}><td className="px-3 py-1.5 text-muted">{i + 1}</td><td className="px-3 py-1.5">{r.name || <i className="text-danger">missing</i>}</td><td className="max-w-72 truncate px-3 py-1.5 text-muted">{r.url || <i className="text-danger">missing</i>}</td></tr>; })}</tbody>
            </table>
            {rows.length > 200 && <p className="p-2 text-center text-xs text-muted">…and {rows.length - 200} more</p>}
          </div>
        )}
      </section>
      <section className="h-fit space-y-4 rounded-xl bg-white p-5 ring-1 ring-border">
        <div className="flex gap-4">
          <div className="w-24 shrink-0 rounded-lg p-1 ring-1 ring-border [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: preview }} />
          <div>
            <p className="label">Colour</p>
            <div className="flex flex-wrap gap-2">{COLORS.map((c) => <button key={c} type="button" aria-label={`Colour ${c}`} aria-pressed={fg === c} onClick={() => setFg(c)} className={`size-8 rounded-full ring-offset-2 ${fg === c ? "ring-2 ring-ink" : ""}`} style={{ background: c }} />)}</div>
            <p className="hint">You can restyle any code later, one by one.</p>
          </div>
        </div>
        <div><label className="label" htmlFor="bl">Name this upload</label><input id="bl" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Ramadan flyers" className="input" maxLength={60} /></div>
        <button type="button" className="btn-primary w-full" disabled={busy || !rows.length || bad.length > 0 || rows.length > left || rows.length > 500} onClick={go}>
          {busy ? "Making codes…" : rows.length ? `Make ${rows.length} codes` : "Add rows to start"}
        </button>
        {bad.length > 0 && <p className="text-sm text-danger">{bad.length} row{bad.length > 1 ? "s need" : " needs"} a name and a valid link (highlighted).</p>}
        {rows.length > left && <p className="text-sm text-danger">That&apos;s more than the {left} codes left on your plan.</p>}
        {msg?.error && <p role="alert" className="text-sm text-danger">{msg.error}</p>}
        {msg?.ok && (
          <div role="status" className="rounded-lg bg-accent-soft p-4 text-sm">
            <p className="font-semibold">{msg.ok}</p>
            <div className="mt-3 flex flex-wrap gap-2"><a href={`/api/codes/bulk/${encodeURIComponent(msg.batch!)}`} className="btn-dark btn-sm">Download ZIP</a><a href="/dashboard" className="btn-secondary btn-sm">See them</a></div>
          </div>
        )}
      </section>
    </div>
  );
}
