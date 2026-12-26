"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { TYPES, type QrType } from "@core/lib/qr/types";
import { renderSvg, type Design } from "@core/lib/qr/render";
import { TypeIcon } from "@core/components/TypeIcon";
import { downloadPng, downloadSvg } from "@core/components/download";
import { QrField } from "@/components/site/QrField";
import { Icon, type IconName } from "@core/components/icons";
import { Toast, type ToastMsg } from "./Toast";

export type Row = {
  id: string; name: string; type: QrType; dynamic: boolean; status: "active" | "paused"; readOnly: boolean;
  summary: string; payload: string; design: Design; createdAt: string; total: number; recent: number;
};

const FILTERS = [["all", "All"], ["dynamic", "Editable"], ["static", "Static"], ["paused", "Paused"]] as const;
type Action = "pause" | "resume" | "duplicate" | "delete" | "png" | "svg";

function Thumb({ r, size }: { r: Row; size: number }) {
  const svg = useMemo(() => renderSvg(r.payload, { ...r.design, frame: "none" }, { size }).svg.replace(/width="[^"]+" height="[^"]+"/, 'width="100%" height="100%"'), [r.payload, r.design, size]);
  return <div aria-hidden className={`[&>svg]:block [&>svg]:h-auto [&>svg]:w-full ${r.status === "paused" ? "opacity-35 grayscale" : ""}`} dangerouslySetInnerHTML={{ __html: svg }} />;
}

function Menu({ r, onAct, busy }: { r: Row; onAct: (a: Action) => void; busy: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", close); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  const items: [Action, string, IconName][] = [
    ["png", "Download PNG", "download"], ["svg", "Download SVG", "download"], ["duplicate", "Duplicate", "duplicate"],
    ...(r.dynamic ? [[r.status === "paused" ? "resume" : "pause", r.status === "paused" ? "Switch on" : "Pause", r.status === "paused" ? "play" : "pause"] as [Action, string, IconName]] : []),
    ["delete", "Delete", "trash"],
  ];
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-label={`Actions for ${r.name}`} aria-haspopup="menu" aria-expanded={open} disabled={busy} onClick={() => setOpen((o) => !o)}
        className="grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-surface hover:text-ink"><Icon name="more" /></button>
      <AnimatePresence>
        {open && (
          <motion.div role="menu" initial={{ opacity: 0, scale: 0.95, y: -4 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.15 }}
            className="absolute right-0 top-10 z-20 w-48 origin-top-right rounded-lg bg-white p-1.5 shadow-pop ring-1 ring-border">
            {items.map(([a, l, ic]) => (
              <button key={a} type="button" role="menuitem" onClick={() => { setOpen(false); onAct(a); }}
                className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-surface ${a === "delete" ? "text-danger" : ""}`}>
                <Icon name={ic} className="size-4" />{l}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function CodeList({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<(typeof FILTERS)[number][0]>("all");
  const [type, setType] = useState("all");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMsg>(null);
  const [confirm, setConfirm] = useState<Row | null>(null);

  useEffect(() => { try { const v = localStorage.getItem("codes-view"); if (v === "list" || v === "grid") setView(v); } catch {} }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 3200); return () => clearTimeout(t); }, [toast]);
  const say = (ok: boolean, t: string) => setToast({ ok, t, id: Date.now() });

  const counts = useMemo(() => ({ all: rows.length, dynamic: rows.filter((r) => r.dynamic).length, static: rows.filter((r) => !r.dynamic).length, paused: rows.filter((r) => r.status === "paused").length }), [rows]);
  const shown = useMemo(() => rows.filter((r) =>
    (kind === "all" || (kind === "dynamic" ? r.dynamic : kind === "static" ? !r.dynamic : r.status === "paused")) &&
    (type === "all" || r.type === type) &&
    (!q.trim() || `${r.name} ${r.summary}`.toLowerCase().includes(q.trim().toLowerCase()))), [rows, q, kind, type]);

  async function act(r: Row, a: Action) {
    if (a === "delete") return setConfirm(r);
    if (a === "png") return downloadPng(r.payload, r.design, r.name, 1024).then(() => say(true, "PNG downloaded"));
    if (a === "svg") { downloadSvg(r.payload, r.design, r.name); return say(true, "SVG downloaded"); }
    setBusy(r.id);
    const res = a === "duplicate" ? await fetch(`/api/codes/${r.id}/duplicate`, { method: "POST" })
      : await fetch(`/api/codes/${r.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: a === "pause" ? "paused" : "active" }) });
    const j = await res.json().catch(() => ({}));
    setBusy(null);
    if (!res.ok) return say(false, j.error ?? "Something went wrong.");
    say(true, { pause: "Paused. Scanners now see a “switched off” page.", resume: "Switched back on.", duplicate: "Copy created." }[a as "pause" | "resume" | "duplicate"]);
    router.refresh();
  }
  async function doDelete(r: Row) {
    setBusy(r.id);
    const res = await fetch(`/api/codes/${r.id}`, { method: "DELETE" });
    setBusy(null); setConfirm(null);
    if (!res.ok) return say(false, "Couldn't delete it. Try again.");
    say(true, "Code deleted."); router.refresh();
  }

  if (!rows.length)
    return (
      <div className="relative overflow-hidden rounded-xl bg-white px-6 py-16 text-center ring-1 ring-border sm:py-24">
        <QrField corner="tr" seed={4} className="w-1/2 text-ink/[.06]" />
        <QrField corner="bl" seed={8} className="w-1/3 text-ink/[.06]" />
        <div className="relative mx-auto max-w-md">
          <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-accent"><Icon name="codes" className="size-8" /></div>
          <h2 className="display mt-6 text-4xl">Make your first code</h2>
          <p className="mt-3 text-muted">Pick what it should open. You can style it, download it and, if it&apos;s editable, change where it goes after printing.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-2">
            {(["url", "wifi", "whatsapp", "vcard", "maps"] as QrType[]).map((t) => (
              <Link key={t} href={`/dashboard/new?type=${t}`} className="flex items-center gap-2 rounded-full bg-surface px-4 py-2.5 text-sm font-medium transition-colors hover:bg-accent">
                <TypeIcon type={t} className="size-4" />{TYPES[t].label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    );

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div role="tablist" aria-label="Filter codes" className="flex rounded-full bg-white p-1 ring-1 ring-border">
          {FILTERS.map(([k, l]) => (
            <button key={k} role="tab" type="button" aria-selected={kind === k} onClick={() => setKind(k)}
              className={`relative rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${kind === k ? "text-white" : "text-muted hover:text-ink"}`}>
              {kind === k && <motion.span layoutId="code-filter" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
              <span className="relative">{l} <span className={kind === k ? "text-white/60" : "text-muted/70"}>{counts[k]}</span></span>
            </button>
          ))}
        </div>
        <label className="relative min-w-[200px] flex-1 sm:max-w-xs">
          <span className="sr-only">Search codes</span>
          <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input type="search" className="input h-11 rounded-full bg-white pl-10" placeholder="Search name or destination" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <label className="sr-only" htmlFor="f-type">Filter by type</label>
        <select id="f-type" className="input h-11 w-auto rounded-full bg-white pr-8" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="all">All types</option>{Object.values(TYPES).map((t) => <option key={t.type} value={t.type}>{t.label}</option>)}
        </select>
        <div className="ml-auto flex rounded-full bg-white p-1 ring-1 ring-border" role="group" aria-label="Layout">
          {(["grid", "list"] as const).map((v) => (
            <button key={v} type="button" aria-pressed={view === v} aria-label={v === "grid" ? "Grid view" : "List view"} onClick={() => { setView(v); try { localStorage.setItem("codes-view", v); } catch {} }}
              className={`grid size-9 place-items-center rounded-full transition-colors ${view === v ? "bg-surface text-ink" : "text-muted hover:text-ink"}`}><Icon name={v} className="size-4" /></button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="rounded-xl bg-white p-12 text-center text-muted ring-1 ring-border">No codes match. <button type="button" className="font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4" onClick={() => { setQ(""); setKind("all"); setType("all"); }}>Clear filters</button></p>
      ) : view === "grid" ? (
        <motion.ul layout className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence initial={false}>
            {shown.map((r, i) => (
              <motion.li key={r.id} layout initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 9) * 0.035 } }} exit={{ opacity: 0, scale: 0.96 }}
                className="group relative flex flex-col rounded-xl bg-white p-4 ring-1 ring-border transition-shadow hover:shadow-[0_24px_48px_-28px_rgba(24,24,27,.35)]">
                <Link href={`/dashboard/codes/${r.id}`} className="relative block overflow-hidden rounded-lg bg-surface p-6" aria-label={`Open ${r.name}`}>
                  <div className="mx-auto w-full max-w-[150px] rounded-md bg-white p-2.5 shadow-paper transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:-rotate-2 group-hover:scale-[1.04]"><Thumb r={r} size={150} /></div>
                  <span className="absolute left-3 top-3 flex gap-1.5">
                    <span className={`chip ${r.dynamic ? "bg-ink text-white" : "bg-white text-muted ring-1 ring-border"}`}>{r.dynamic ? "Editable" : "Static"}</span>
                    {r.status === "paused" && <span className="chip bg-[#fff1cc] text-warning">Paused</span>}
                    {r.readOnly && <span className="chip bg-[#fff1cc] text-warning">Read-only</span>}
                  </span>
                </Link>
                <div className="mt-4 flex items-start gap-2 px-1">
                  <div className="min-w-0 flex-1">
                    <Link href={`/dashboard/codes/${r.id}`} className="block truncate text-[17px] font-semibold hover:underline">{r.name}</Link>
                    <p className="mt-0.5 flex items-center gap-1.5 truncate text-sm text-muted"><TypeIcon type={r.type} className="size-3.5 shrink-0" /><span className="truncate">{r.summary}</span></p>
                  </div>
                  <Menu r={r} busy={busy === r.id} onAct={(a) => act(r, a)} />
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-border px-1 pt-3 text-sm">
                  {r.dynamic ? (
                    <span className="flex items-baseline gap-1.5"><span className="display-sm text-xl">{r.total.toLocaleString()}</span><span className="text-muted">scans · {r.recent} this month</span></span>
                  ) : <span className="text-muted">Static codes aren&apos;t tracked</span>}
                  {r.dynamic && <Link href={`/dashboard/codes/${r.id}?tab=stats`} className="text-sm font-semibold text-accent-ink hover:underline">Stats</Link>}
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      ) : (
        <ul className="overflow-hidden rounded-xl bg-white ring-1 ring-border">
          <AnimatePresence initial={false}>
            {shown.map((r) => (
              <motion.li key={r.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -20 }} className="flex items-center gap-4 border-b border-border px-4 py-3 last:border-0 hover:bg-surface/60">
                <Link href={`/dashboard/codes/${r.id}`} className="w-12 shrink-0 rounded-md bg-white p-1 shadow-paper" aria-label={`Open ${r.name}`}><Thumb r={r} size={56} /></Link>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2"><Link href={`/dashboard/codes/${r.id}`} className="truncate font-semibold hover:underline">{r.name}</Link>
                    <span className={`chip hidden sm:inline-flex ${r.dynamic ? "bg-ink text-white" : "bg-surface text-muted"}`}>{r.dynamic ? "Editable" : "Static"}</span>
                    {r.status === "paused" && <span className="chip bg-[#fff1cc] text-warning">Paused</span>}</div>
                  <p className="truncate text-sm text-muted">{TYPES[r.type].label} · {r.summary}</p>
                </div>
                <span className="hidden w-28 text-right text-sm sm:block">{r.dynamic ? <><span className="font-semibold">{r.total}</span> <span className="text-muted">scans</span></> : <span className="text-muted">Not tracked</span>}</span>
                <Menu r={r} busy={busy === r.id} onAct={(a) => act(r, a)} />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}

      <AnimatePresence>
        {confirm && (
          <motion.div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onKeyDown={(e) => e.key === "Escape" && setConfirm(null)}>
            <motion.div role="dialog" aria-modal="true" aria-labelledby="del-title" className="w-full max-w-md rounded-xl bg-white p-6 shadow-pop" initial={{ scale: 0.95, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }}>
              <div className="grid size-11 place-items-center rounded-full bg-[#fde8e8] text-danger"><Icon name="trash" /></div>
              <h2 id="del-title" className="display-sm mt-4 text-2xl">Delete “{confirm.name}”?</h2>
              <p className="mt-2 text-muted">{confirm.dynamic ? "Printed copies stop working: scanners see a “removed” page, and its scan history is deleted. This can't be undone." : "It disappears from your list. Printed copies keep working, because static codes don't depend on us."}</p>
              <div className="mt-6 flex justify-end gap-2">
                <button type="button" className="btn-secondary" autoFocus onClick={() => setConfirm(null)}>Cancel</button>
                <button type="button" className="btn-danger" disabled={busy === confirm.id} onClick={() => doDelete(confirm)}>{busy === confirm.id ? "Deleting…" : "Delete code"}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <Toast msg={toast} />
    </div>
  );
}
