"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TYPES, type QrType } from "@/lib/qr/types";
import { renderSvg, type Design } from "@/lib/qr/render";
import { motion, AnimatePresence } from "motion/react";

export type Row = {
  id: string; name: string; type: QrType; dynamic: boolean; status: "active" | "paused"; readOnly: boolean;
  summary: string; payload: string; design: Design; createdAt: string; total: number; recent: number;
};

export function CodeList({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("all");
  const [type, setType] = useState("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [confirm, setConfirm] = useState<Row | null>(null);

  const shown = useMemo(() => rows.filter((r) =>
    (kind === "all" || (kind === "dynamic" ? r.dynamic : kind === "static" ? !r.dynamic : r.status === kind)) &&
    (type === "all" || r.type === type) &&
    (!q.trim() || `${r.name} ${r.summary}`.toLowerCase().includes(q.trim().toLowerCase()))), [rows, q, kind, type]);

  async function act(r: Row, action: "pause" | "resume" | "duplicate" | "delete") {
    setBusy(r.id + action); setMsg(null);
    const res = action === "duplicate" ? await fetch(`/api/codes/${r.id}/duplicate`, { method: "POST" })
      : action === "delete" ? await fetch(`/api/codes/${r.id}`, { method: "DELETE" })
      : await fetch(`/api/codes/${r.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: action === "pause" ? "paused" : "active" }) });
    const j = await res.json().catch(() => ({}));
    setBusy(null); setConfirm(null);
    if (!res.ok) return setMsg({ ok: false, t: j.error ?? "Something went wrong." });
    setMsg({ ok: true, t: { pause: "Code paused. Scanners now see a 'switched off' page.", resume: "Code switched back on.", duplicate: "Copy created.", delete: "Code deleted." }[action] });
    router.refresh();
  }

  if (!rows.length)
    return (
      <div className="border-y border-ink py-16 text-center">
        <h2 className="display-sm text-2xl">Nothing printed yet</h2>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted">Make your first one. Editable codes can be changed after printing; static ones are free and unlimited.</p>
        <Link href="/dashboard/new" className="btn-primary mt-6">Create your first code</Link>
      </div>
    );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <label htmlFor="search" className="sr-only">Search codes</label>
        <input id="search" type="search" className="input max-w-xs flex-1" placeholder="Search by name or destination" value={q} onChange={(e) => setQ(e.target.value)} />
        <label htmlFor="f-kind" className="sr-only">Filter by kind</label>
        <select id="f-kind" className="input w-auto" value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="all">All codes</option><option value="dynamic">Editable</option><option value="static">Static</option><option value="active">Active</option><option value="paused">Paused</option>
        </select>
        <label htmlFor="f-type" className="sr-only">Filter by type</label>
        <select id="f-type" className="input w-auto" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="all">All types</option>{Object.values(TYPES).map((t) => <option key={t.type} value={t.type}>{t.label}</option>)}
        </select>
      </div>
      {msg && <motion.p key={msg.t} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} role="status" className={`rounded-md p-3 text-sm ${msg.ok ? "bg-[#e8f6ee] text-success" : "bg-[#fdecee] text-danger"}`}>{msg.t}</motion.p>}
      {shown.length === 0 ? <p className="border-y border-ink/15 py-8 text-center text-sm text-muted">No codes match that search.</p> : (
        <ul className="divide-y divide-ink/15 border-y border-ink">
          <AnimatePresence initial={false}>
          {shown.map((r, i) => (
            <motion.li key={r.id} layout className="flex flex-wrap items-center gap-4 py-4"
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.35, delay: Math.min(i, 8) * 0.03 } }} exit={{ opacity: 0, x: -24, transition: { duration: 0.25 } }}>
              <Link href={`/dashboard/codes/${r.id}`} className={`size-14 shrink-0 bg-white p-1 shadow-paper [&>svg]:size-full ${r.status === "paused" ? "opacity-40" : ""}`} aria-label={`Open ${r.name}`}
                dangerouslySetInnerHTML={{ __html: renderSvg(r.payload, { ...r.design, frame: "none" }, { size: 56 }).svg }} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/dashboard/codes/${r.id}`} className="truncate font-semibold hover:text-accent-ink">{r.name}</Link>
                  <span className="spec">{TYPES[r.type].label}</span>
                  <span className={`chip ${r.dynamic ? "bg-ink text-bg" : "border border-ink/30 text-muted"}`}>{r.dynamic ? "Editable" : "Static"}</span>
                  {r.status === "paused" && <span className="chip border border-warning/50 text-warning">Paused</span>}
                  {r.readOnly && <span className="chip border border-warning/50 text-warning">Read-only</span>}
                </div>
                <p className="mt-0.5 truncate text-sm text-muted">{r.summary}</p>
              </div>
              <div className="w-24 text-right text-sm">
                {r.dynamic ? <><p className="font-semibold tabular-nums">{r.total.toLocaleString()}</p><p className="text-xs text-muted">{r.recent} in 30 days</p></> : <p className="text-xs text-muted">not tracked</p>}
              </div>
              <div className="flex gap-1">
                {r.dynamic && <button type="button" className="btn-ghost btn-sm" disabled={!!busy} onClick={() => act(r, r.status === "paused" ? "resume" : "pause")}>{r.status === "paused" ? "Resume" : "Pause"}</button>}
                <button type="button" className="btn-ghost btn-sm" disabled={!!busy} onClick={() => act(r, "duplicate")}>Duplicate</button>
                <button type="button" className="btn-ghost btn-sm text-danger" disabled={!!busy} onClick={() => setConfirm(r)}>Delete</button>
              </div>
            </motion.li>
          ))}
          </AnimatePresence>
        </ul>
      )}
      {confirm && (
        <div role="dialog" aria-modal="true" aria-labelledby="del-title" className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4" onKeyDown={(e) => e.key === "Escape" && setConfirm(null)}>
          <div className="card w-full max-w-md p-6 shadow-pop">
            <h2 id="del-title" className="display-sm text-lg">Delete “{confirm.name}”?</h2>
            <p className="mt-2 text-sm text-muted">{confirm.dynamic ? "Printed copies will stop working: scanners will see a 'removed' page. Its scan history is deleted. This can't be undone." : "It disappears from your list. Printed copies keep working, since static codes don't depend on us."}</p>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className="btn-secondary" autoFocus onClick={() => setConfirm(null)}>Cancel</button>
              <button type="button" className="btn-danger" disabled={!!busy} onClick={() => act(confirm, "delete")}>{busy ? "Deleting…" : "Delete code"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
