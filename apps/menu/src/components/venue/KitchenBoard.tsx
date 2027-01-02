"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { SignOut } from "./SignOut";
import { PrinterButton, usePrinter } from "./PrinterButton";
import { LangToggle } from "./LangToggle";
import { printKitchenTicket } from "@/lib/client/printer";
import { useT } from "@/lib/client/staff-i18n";

type KItem = { id: string; name: string; qty: number; mods: string[]; note: string | null; voided: boolean };
type KOrder = { id: string; number: number; status: "new" | "preparing" | "ready" | "served" | "cancelled"; source: string; note: string | null; createdAt: string; updatedAt: string; where: string; items: KItem[] };

const COLS = [
  { status: "new", title: "New", next: "preparing", action: "Start" },
  { status: "preparing", title: "Cooking", next: "ready", action: "Ready" },
  { status: "ready", title: "Ready to serve", next: "served", action: "Served" },
] as const;

function beep() {
  try {
    const ctx = new AudioContext();
    [0, 0.18].forEach((t) => { const o = ctx.createOscillator(); const g = ctx.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(0.25, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.15); o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.16); });
  } catch {}
}
const ago = (iso: string, now: number) => { const s = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

const SOURCE: Record<string, string> = { guest: "From the table QR", staff: "From the POS", online: "Online order", talabat: "Talabat", snoonu: "Snoonu", keeta: "Keeta", other: "Delivery app" };

export function KitchenBoard({ rid, name, who, canCancel, isStaff, paper = "80" }: { rid: string; name: string; who: string; canCancel: boolean; tz: string; isStaff: boolean; paper?: "80" | "58" }) {
  const t = useT();
  const printer = usePrinter();
  const [autoPrint, setAutoPrint] = useState(false);
  useEffect(() => { setAutoPrint(localStorage.getItem(`tw_autoprint_${rid}`) === "1"); }, [rid]);
  const printed = useRef<Set<string> | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [orders, setOrders] = useState<KOrder[]>([]);
  const [now, setNow] = useState(Date.now());
  const [sound, setSound] = useState(false);
  const [offline, setOffline] = useState(false);
  const seen = useRef<Set<string> | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/venue/${rid}/kitchen`, { cache: "no-store" }).catch(() => null);
    if (!res) return setOffline(true);
    if (res.status === 401) { location.href = `/venue/${rid}/login`; return; }
    setOffline(false);
    const j = await res.json();
    const list: KOrder[] = j.orders;
    if (queue.current.size) return; // don't overwrite taps still being saved
    if (seen.current) { if (list.some((o) => o.status === "new" && !seen.current!.has(o.id)) && sound) beep(); }
    seen.current = new Set(list.map((o) => o.id));
    // print each new ticket once on this device (the first load only marks what's already there)
    if (printed.current === null) printed.current = new Set(list.map((o) => o.id));
    else if (autoPrint) for (const o of list.filter((x) => x.status === "new" && !printed.current!.has(x.id))) { printed.current.add(o.id); printTicket(o); }
    setOrders(list);
  }, [rid, sound, autoPrint]); // eslint-disable-line react-hooks/exhaustive-deps

  async function printTicket(o: KOrder) {
    if (printer.ready) { try { await printKitchenTicket(o, paper); return; } catch {} }
    // no direct printer: the browser's print dialog (silent with Chrome's --kiosk-printing)
    if (frame.current) frame.current.src = `/venue/${rid}/ticket/${o.id}?t=${Date.now()}`;
  }
  useEffect(() => { load(); const a = setInterval(load, 4000); const b = setInterval(() => setNow(Date.now()), 1000); return () => { clearInterval(a); clearInterval(b); }; }, [load]);

  // Taps on one ticket are sent in order, each saying which step it moves from.
  const queue = useRef(new Map<string, Promise<unknown>>());
  function move(o: KOrder, status: string) {
    const from = o.status;
    setOrders((l) => l.map((x) => (x.id === o.id ? { ...x, status: status as KOrder["status"], updatedAt: new Date().toISOString() } : x)));
    const prev = queue.current.get(o.id) ?? Promise.resolve();
    const next = prev.then(() => fetch(`/api/venue/${rid}/orders/${o.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status, from }) })).catch(() => null);
    queue.current.set(o.id, next);
    next.then(() => { if (queue.current.get(o.id) === next) { queue.current.delete(o.id); load(); } });
  }
  const served = orders.filter((o) => o.status === "served").slice(-6).reverse();

  return (
    <div className="flex min-h-dvh flex-col bg-ink text-white">
      <iframe ref={frame} title="Ticket printing" aria-hidden className="pointer-events-none fixed -left-[9999px] size-px opacity-0" tabIndex={-1} />
      <header className="flex flex-wrap items-center gap-3 px-5 py-3">
        <p className="font-semibold">{name} · {t("Kitchen")}</p>
        {offline && <span className="chip bg-danger text-white">{t("Offline — retrying")}</span>}
        <span className="text-sm text-white/50">{who}</span>
        <div className="ml-auto flex items-center gap-2">
          <LangToggle className="btn btn-sm bg-white/10 text-white" />
          <PrinterButton printer={printer} dark />
          <button type="button" aria-pressed={autoPrint} onClick={() => { const v = !autoPrint; setAutoPrint(v); localStorage.setItem(`tw_autoprint_${rid}`, v ? "1" : "0"); }} className={`btn-sm btn ${autoPrint ? "bg-accent text-ink" : "bg-white/10 text-white"}`}>{t("Auto-print")}</button>
          <button type="button" onClick={() => { setSound(!sound); if (!sound) beep(); }} className={`btn-sm btn ${sound ? "bg-accent text-ink" : "bg-white/10 text-white"}`} aria-pressed={sound}>{sound ? t("Sound on") : t("Sound off")}</button>
          {isStaff ? <SignOut rid={rid} className="btn btn-sm bg-white/10 text-white" /> : <Link href={`/venue/${rid}`} className="btn btn-sm bg-white/10 text-white">{t("Back")}</Link>}
        </div>
      </header>
      <div className="grid flex-1 gap-3 px-3 pb-3 lg:grid-cols-3">
        {COLS.map((c) => {
          const list = orders.filter((o) => o.status === c.status);
          return (
            <section key={c.status} aria-label={t(c.title)} className="flex min-h-40 flex-col rounded-xl bg-white/5 p-3">
              <h2 className="mb-3 flex items-center justify-between px-1 font-semibold">{t(c.title)}<span className="rounded-full bg-white/10 px-2.5 text-sm">{list.length}</span></h2>
              <div className="space-y-3">
                {list.map((o) => {
                  const mins = (now - new Date(o.createdAt).getTime()) / 60000;
                  const late = c.status !== "ready" && mins > 20 ? "ring-danger" : c.status !== "ready" && mins > 10 ? "ring-[#f5b301]" : "ring-transparent";
                  return (
                    <article key={o.id} className={`rounded-lg bg-white p-4 text-ink ring-4 ${late}`}>
                      <div className="flex items-baseline justify-between gap-2"><p className="text-xl font-bold">#{o.number} · {o.where}</p><span className="font-mono text-sm tabular-nums text-muted">{ago(o.createdAt, now)}</span></div>
                      <p className="flex items-center justify-between text-xs text-muted"><span className={SOURCE[o.source] && !["guest", "staff", "online"].includes(o.source) ? "chip bg-ink text-white" : ""}>{t(SOURCE[o.source] ?? "From the POS")}</span><button type="button" className="underline" onClick={() => printTicket(o)}>{t("Print")}</button></p>
                      <ul className="mt-3 space-y-1.5">
                        {o.items.map((i) => (
                          <li key={i.id} className={i.voided ? "text-muted line-through" : ""}>
                            <span className="text-lg font-semibold">{i.qty} × {i.name}</span>
                            {i.mods.length > 0 && <p className="text-sm text-muted">{i.mods.join(" · ")}</p>}
                            {i.note && <p className="rounded bg-[#fff1cc] px-2 py-0.5 text-sm font-medium text-warning">{i.note}</p>}
                          </li>
                        ))}
                      </ul>
                      {o.note && <p className="mt-2 rounded bg-[#fff1cc] px-2 py-1 text-sm text-warning">{o.note}</p>}
                      <div className="mt-3 flex gap-2">
                        <button type="button" onClick={() => move(o, c.next)} className="btn-primary h-12 flex-1 text-base">{t(c.action)}</button>
                        {c.status === "new" && canCancel && <button type="button" onClick={() => confirm(`Cancel order #${o.number}?`) && move(o, "cancelled")} className="btn-ghost h-12 text-danger">{t("Cancel")}</button>}
                      </div>
                    </article>
                  );
                })}
                {list.length === 0 && <p className="px-1 text-sm text-white/40">{t("Nothing here.")}</p>}
              </div>
            </section>
          );
        })}
      </div>
      {served.length > 0 && (
        <footer className="flex flex-wrap items-center gap-2 border-t border-white/10 px-5 py-3 text-sm">
          <span className="text-white/50">{t("Just served:")}</span>
          {served.map((o) => <button key={o.id} type="button" onClick={() => move(o, "ready")} className="rounded-full bg-white/10 px-3 py-1" title={t("Tap to bring back")}>#{o.number} {o.where} ↺</button>)}
        </footer>
      )}
    </div>
  );
}
