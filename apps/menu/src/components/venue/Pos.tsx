"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { fmt, splitEven, parseMoney, amount as amt } from "@/lib/restaurant/money";
import { renderSvg } from "@core/lib/qr/render";
import type { GCategory, GItem } from "@/components/guest/GuestApp";
import { SignOut } from "./SignOut";
import { PrinterButton, usePrinter } from "./PrinterButton";
import { LangToggle } from "./LangToggle";
import { printReceipt, kickDrawer } from "@/lib/client/printer";
import { queue, queued, flush, newKey, isOffline } from "@/lib/client/outbox";
import { useT, type Tx } from "@/lib/client/staff-i18n";

type TabSum = { channel?: string; app?: string | null; ref?: string | null; phone?: string | null; id: string; total: number; due: number; items: number; openedAt: string; customerName: string | null; kind: string; kitchen: string | null };
type Floor = { tables: { id: string; label: string; area: string; seats: number; tab: TabSum | null; requests: { id: string; kind: string; at: string }[] }[]; takeaway: TabSum[]; requests: number };
type Detail = {
  tab: { id: string; status: string; guestKey: string; customerPhone: string | null; loyaltyPhone: string | null; deliveryApp: string | null; externalRef: string | null; discount: number; discountReason: string | null; serviceWaived: boolean; customerName: string | null; kind: string; channel: string; openedAt: string; invoiceNo: number | null };
  table: { label: string } | null;
  orders: { id: string; number: number; status: string; createdAt: string }[];
  items: { id: string; orderId: string; name: string; qty: number; unitPrice: number; mods: { name: string }[]; note: string | null; voided: boolean; voidReason: string | null }[];
  payments: { id: string; method: string; status: string; amount: number; tip: number; label: string | null }[];
  totals: { subtotal: number; discount: number; service: number; tax: number; total: number }; paid: number; tips: number; due: number;
};
type Draft = { key: string; item: GItem; qty: number; optionIds: string[]; mods: string[]; unit: number; note?: string };
type Can = { pay: boolean; discount: boolean; void: boolean; close: boolean };

const api = async (url: string, body?: unknown) => {
  const res = await fetch(url, body === undefined ? { cache: "no-store" } : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await res.json().catch(() => ({}));
  if (res.status === 401) location.reload();
  if (!res.ok) throw new Error(j.error ?? "Something went wrong.");
  return j;
};
const since = (iso: string) => { const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000); return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`; };

type Extra = { paper: "80" | "58"; apps: { id: string; name: string }[]; receiptHead: string[]; origin: string };

export function Pos({ rid, name, who, isStaff, menu, can, payLink, serviceBps, extra }: { rid: string; name: string; who: string; isStaff: boolean; menu: GCategory[]; can: Can; payLink: boolean; serviceBps: number; extra: Extra }) {
  const t = useT();
  const tr = t;
  const printer = usePrinter();
  const [waiting, setWaiting] = useState(0);
  const [offline, setOffline] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [appForm, setAppForm] = useState(false);
  const [floor, setFloor] = useState<Floor | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [view, setView] = useState<"bill" | "add" | "pay" | "discount" | "move" | "qr" | "offers">("bill");
  const [err, setErr] = useState<string | null>(null);
  const [area, setArea] = useState<string>("All");
  const [busy, setBusy] = useState(false);

  const loadFloor = useCallback(async () => {
    try {
      const f = await api(`/api/venue/${rid}/floor`);
      setFloor(f); setOffline(false);
      try { localStorage.setItem(`tw_floor_${rid}`, JSON.stringify(f)); } catch {}
    } catch (e) {
      if (isOffline(e)) { setOffline(true); setFloor((cur) => cur ?? (() => { try { return JSON.parse(localStorage.getItem(`tw_floor_${rid}`) ?? "null"); } catch { return null; } })()); }
    }
  }, [rid]);
  // the outbox: anything saved while offline goes out as soon as the connection is back
  const sync = useCallback(async () => {
    const n = await flush((q, error) => setErr(`${q.label}: ${error}`));
    setWaiting((await queued()).length);
    if (n) { setNotice(t("Back online. Everything saved offline has been sent.")); loadFloor(); }
  }, [loadFloor, t]);
  useEffect(() => { sync(); const i = setInterval(sync, 8000); window.addEventListener("online", sync); return () => { clearInterval(i); window.removeEventListener("online", sync); }; }, [sync]);
  /** Sends to the server, or keeps it on this device when there's no connection. */
  async function send(url: string, body: Record<string, unknown>, label: string, tabId: string) {
    const b = { ...body, clientKey: newKey() };
    try { await api(url, b); return "sent" as const; } catch (e) {
      if (!isOffline(e)) throw e;
      await queue({ key: b.clientKey, url, body: b, label, tabId, at: Date.now() });
      setWaiting((await queued()).length); setOffline(true);
      setNotice(t("No connection. Saved on this device: it will be sent when the connection is back."));
      return "queued" as const;
    }
  }
  const loadTab = useCallback(async (id = sel) => { if (!id) return; try { setDetail(await api(`/api/venue/${rid}/tabs/${id}`)); } catch (e) { setErr((e as Error).message); } }, [rid, sel]);
  useEffect(() => { loadFloor(); const i = setInterval(loadFloor, 5000); return () => clearInterval(i); }, [loadFloor]);
  useEffect(() => { if (!sel) return; loadTab(sel); const i = setInterval(() => loadTab(sel), 6000); return () => clearInterval(i); }, [sel, loadTab]);

  async function run(fn: () => Promise<unknown>) {
    setBusy(true); setErr(null);
    try { await fn(); await Promise.all([loadFloor(), loadTab()]); return true; } catch (e) { setErr((e as Error).message); return false; } finally { setBusy(false); }
  }
  async function openTable(tableId: string) {
    const j = await api(`/api/venue/${rid}/tabs`, { tableId }).catch((e) => { setErr(e.message); return null; });
    if (j) { setSel(j.id); setView("bill"); setDetail(null); loadFloor(); }
  }
  async function newAppOrder(app: string, ref: string, customerName: string) {
    const j = await api(`/api/venue/${rid}/tabs`, { deliveryApp: app, externalRef: ref, customerName }).catch((e) => { setErr(e.message); return null; });
    if (j) { setAppForm(false); setSel(j.id); setView("add"); setDetail(null); loadFloor(); }
  }
  async function newTakeaway() {
    const customerName = prompt("Customer name (optional)") ?? "";
    const j = await api(`/api/venue/${rid}/tabs`, { customerName, kind: "takeaway" }).catch((e) => { setErr(e.message); return null; });
    if (j) { setSel(j.id); setView("add"); setDetail(null); loadFloor(); }
  }

  const areas = useMemo(() => ["All", ...new Set((floor?.tables ?? []).map((t) => t.area))], [floor]);
  const tables = (floor?.tables ?? []).filter((t) => area === "All" || t.area === area);

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex flex-wrap items-center gap-3 border-b border-border bg-white px-4 py-2.5">
        <p className="font-semibold">{name}</p><span className="text-sm text-muted">{t("POS")} · {who}</span>
        {offline && <span className="chip bg-danger text-white">{t("Offline")}</span>}
        {waiting > 0 && <span className="chip bg-[#fff1cc] text-warning">{waiting} {t("waiting to send")}</span>}
        {floor && floor.requests > 0 && <span className="chip animate-pulse bg-[#fff1cc] text-warning">{floor.requests} table{floor.requests > 1 ? "s" : ""} calling</span>}
        <div className="ml-auto flex flex-wrap gap-2">
          <LangToggle />
          <PrinterButton printer={printer} />
          {printer.ready && can.pay && <button type="button" className="btn-secondary btn-sm" onClick={() => kickDrawer().catch((e) => setErr(e.message))}>{t("Open drawer")}</button>}
          <Link href={`/venue/${rid}/kitchen`} className="btn-secondary btn-sm">{t("Kitchen")}</Link>
          {can.close && <Link href={`/venue/${rid}/close`} className="btn-secondary btn-sm">{t("Close day")}</Link>}
          {isStaff ? <SignOut rid={rid} /> : <Link href={`/venue/${rid}`} className="btn-secondary btn-sm">{t("Back")}</Link>}
        </div>
      </header>
      {notice && <p role="status" className="flex items-center justify-between gap-3 bg-accent-soft px-4 py-2 text-sm"><span>{notice}</span><button type="button" className="text-xs underline" onClick={() => setNotice(null)}>{t("OK")}</button></p>}
      {appForm && <AppOrderForm apps={extra.apps} onCancel={() => setAppForm(false)} onOpen={newAppOrder} t={t} />}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* floor */}
        <section className={`min-h-0 flex-1 overflow-y-auto p-4 ${sel ? "hidden lg:block" : ""}`} aria-label="Floor">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {areas.map((a) => <button key={a} type="button" onClick={() => setArea(a)} className={`rounded-full px-4 py-1.5 text-sm font-medium ${area === a ? "bg-ink text-white" : "bg-white ring-1 ring-border"}`}>{a === "All" ? t("All") : a}</button>)}
            <span className="ms-auto" />
            {extra.apps.length > 0 && <button type="button" onClick={() => setAppForm(true)} className="btn-secondary btn-sm">{t("+ Delivery app")}</button>}
            <button type="button" onClick={newTakeaway} className="btn-dark btn-sm">{t("+ Takeaway")}</button>
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-3">
            {tables.map((t) => {
              const busyT = !!t.tab;
              const ready = t.tab?.kitchen === "ready";
              return (
                <button key={t.id} type="button" onClick={() => (t.tab ? (setSel(t.tab.id), setView("bill"), setDetail(null)) : openTable(t.id))}
                  className={`relative flex aspect-[5/4] flex-col justify-between rounded-xl p-3 text-start ring-2 transition ${sel === t.tab?.id && t.tab ? "ring-ink" : ready ? "ring-success" : "ring-transparent"} ${busyT ? "bg-accent-soft" : "bg-white"} shadow-card`}>
                  <span className="flex items-start justify-between"><span className="text-lg font-semibold">{t.label}</span>{t.requests.length > 0 && <span className="chip animate-pulse bg-[#f5b301] text-ink" title="Calling">{t.requests[0].kind === "bill" ? "Bill" : "Waiter"}</span>}</span>
                  {t.tab ? (
                    <span className="text-sm"><span className="block font-semibold tabular-nums">{fmt(t.tab.due || t.tab.total)}</span><span className="text-muted">{t.tab.items} items · {since(t.tab.openedAt)}{t.tab.kitchen === "ready" ? " · ready" : t.tab.kitchen === "new" ? " · new order" : ""}</span></span>
                  ) : <span className="text-sm text-muted">{tr("Free")} · {t.seats} {tr("seats")}</span>}
                </button>
              );
            })}
          </div>
          {(floor?.takeaway.length ?? 0) > 0 && (
            <>
              <h2 className="mb-2 mt-6 font-semibold">{t("Takeaway and delivery")}</h2>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-3">
                {floor!.takeaway.map((t) => (
                  <button key={t.id} type="button" onClick={() => { setSel(t.id); setView("bill"); setDetail(null); }} className={`rounded-xl bg-white p-3 text-start shadow-card ring-2 ${sel === t.id ? "ring-ink" : "ring-transparent"}`}>
                    <p className="font-semibold">{t.customerName || (t.app ? `#${t.ref ?? ""}` : tr("Takeaway"))}</p>{t.app && <span className="chip mt-1 bg-ink text-white">{extra.apps.find((x) => x.id === t.app)?.name ?? t.app}{t.ref ? ` #${t.ref}` : ""}</span>}{t.channel === "online" && <span className="chip mt-1 bg-accent text-ink">{t.kind === "delivery" ? tr("Online delivery") : tr("Online pickup")}</span>}<p className="text-sm text-muted">{fmt(t.due || t.total)} · {since(t.openedAt)}</p>
                  </button>
                ))}
              </div>
            </>
          )}
        </section>

        {/* bill panel */}
        {sel && (
          <aside className="flex min-h-0 w-full flex-col border-l border-border bg-white lg:w-[440px]" aria-label="Bill">
            <div className="flex items-center gap-2 border-b border-border px-4 py-3">
              <button type="button" onClick={() => { setSel(null); setDetail(null); }} className="btn-ghost btn-sm px-2" aria-label="Close bill panel">←</button>
              <div className="min-w-0 flex-1"><p className="truncate font-semibold">{detail?.table?.label ?? detail?.tab.customerName ?? "Takeaway"}</p><p className="text-xs text-muted">{detail ? `Open ${since(detail.tab.openedAt)}${detail.tab.channel === "qr" ? " · ordered by QR" : ""}` : "Loading…"}</p></div>
              {detail && detail.tab.status === "open" && (
                <div className="flex gap-1">
                  {(["bill", "add"] as const).map((v) => <button key={v} type="button" onClick={() => setView(v)} className={`rounded-full px-3 py-1.5 text-sm font-medium ${view === v ? "bg-ink text-white" : "bg-surface"}`}>{v === "bill" ? "Bill" : "+ Add"}</button>)}
                </div>
              )}
            </div>
            {err && <p role="alert" className="m-3 rounded-lg bg-[#fde8e8] p-3 text-sm text-danger">{err}</p>}
            {detail && (view === "add" ? <AddItems t={t} menu={menu} busy={busy} onSend={(lines, note) => run(() => send(`/api/venue/${rid}/tabs/${detail.tab.id}/order`, { lines, note }, `${t("Order for")} ${detail.table?.label ?? detail.tab.customerName ?? t("takeaway")}`, detail.tab.id)).then((ok) => ok && setView("bill"))} />
              : view === "pay" ? <PayPanel t={t} d={detail} busy={busy} onPay={(b) => run(async () => {
                  const r = await send(`/api/venue/${rid}/tabs/${detail.tab.id}/pay`, b, `${t("Payment")} ${fmt(b.amount)}`, detail.tab.id);
                  if (b.method === "cash" && printer.ready) kickDrawer().catch(() => {});
                  return r;
                }).then((ok) => ok && setView("bill"))} onBack={() => setView("bill")} />
              : view === "discount" ? <DiscountPanel d={detail} serviceBps={serviceBps} busy={busy} onSave={(b) => run(() => api(`/api/venue/${rid}/tabs/${detail.tab.id}/discount`, b)).then((ok) => ok && setView("bill"))} onBack={() => setView("bill")} />
              : view === "move" ? <MovePanel floor={floor} busy={busy} onMove={(tableId) => run(() => api(`/api/venue/${rid}/tabs/${detail.tab.id}/move`, { tableId })).then((ok) => ok && setView("bill"))} onBack={() => setView("bill")} />
              : view === "offers" ? <OffersPanel rid={rid} d={detail} can={can} busy={busy} onAction={(b) => run(() => api(`/api/venue/${rid}/tabs/${detail.tab.id}/offer`, b))} onBack={() => setView("bill")} />
              : view === "qr" ? <QrPay rid={rid} d={detail} onBack={() => { setView("bill"); loadTab(); }} />
              : <BillPanel t={t} d={detail} can={can} busy={busy} payLink={payLink} rid={rid} origin={extra.origin} restaurantName={name}
                  onPrint={printer.ready ? () => printReceipt(receiptOf(detail, name, extra.receiptHead, t), extra.paper).catch((e) => setErr(e.message)) : null}
                  onVoid={(itemId) => { const reason = prompt("Why is it being removed?"); if (reason !== null) run(() => api(`/api/venue/${rid}/tabs/${detail.tab.id}/void`, { itemId, reason })); }}
                  onView={setView}
                  onClose={(force) => run(() => api(`/api/venue/${rid}/tabs/${detail.tab.id}/close`, { force })).then((ok) => { if (ok) { setSel(null); setDetail(null); } })}
                  onDone={(id) => run(() => api(`/api/venue/${rid}/requests/${id}`, {}))}
                  requests={floor?.tables.find((t) => t.tab?.id === detail.tab.id)?.requests ?? []} />)}
          </aside>
        )}
      </div>
    </div>
  );
}

function waPhone(p: string | null | undefined) { let d = String(p ?? "").replace(/\D/g, "").replace(/^00/, ""); if (d.length === 8) d = `974${d}`; return d.length >= 10 ? d : null; }

function BillPanel({ t, d, can, busy, payLink, rid, origin, restaurantName, onPrint, onVoid, onView, onClose, onDone, requests }: { t: Tx; d: Detail; can: Can; busy: boolean; payLink: boolean; rid: string; origin: string; restaurantName: string; onPrint: (() => void) | null; onVoid: (id: string) => void; onView: (v: "add" | "pay" | "discount" | "move" | "qr" | "offers") => void; onClose: (force: boolean) => void; onDone: (id: string) => void; requests: { id: string; kind: string }[] }) {
  const open = d.tab.status === "open";
  void rid;
  const phone = waPhone(d.tab.loyaltyPhone || d.tab.customerPhone);
  const receiptUrl = `${origin}/receipt/${d.tab.id}?k=${d.tab.guestKey}`;
  const wa = phone ? `https://wa.me/${phone}?text=${encodeURIComponent(`${restaurantName}: ${open ? t("your bill") : t("thanks for visiting! Your receipt")}: ${receiptUrl}`)}` : null;
  const printBtn = (label: string) => onPrint ? <button type="button" className="btn-secondary btn-sm" onClick={onPrint}>{label}</button> : <a className="btn-secondary btn-sm" href={`/receipt/${d.tab.id}?k=${d.tab.guestKey}`} target="_blank">{label}</a>;
  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {requests.map((q) => <div key={q.id} className="mb-3 flex items-center justify-between rounded-lg bg-[#fff1cc] p-3 text-sm text-warning"><span className="font-semibold">{q.kind === "bill" ? t("Asking for the bill") : t("Calling a waiter")}</span><button type="button" className="btn-sm btn bg-white text-ink" onClick={() => onDone(q.id)}>{t("Done")}</button></div>)}
        {d.tab.deliveryApp && <p className="mb-3 rounded-lg bg-ink p-3 text-sm font-semibold text-white">{t("Delivery app order")}{d.tab.externalRef ? ` #${d.tab.externalRef}` : ""}</p>}
        {d.orders.length === 0 && <p className="py-10 text-center text-sm text-muted">{t("No orders yet. Tap + Add.")}</p>}
        {d.orders.map((o) => (
          <div key={o.id} className="mb-3">
            <p className="mb-1 flex justify-between text-xs font-semibold uppercase tracking-wide text-muted"><span>{t("Order")} #{o.number}</span><span>{t(o.status)}</span></p>
            <ul className="divide-y divide-border">
              {d.items.filter((i) => i.orderId === o.id).map((i) => (
                <li key={i.id} className={`flex items-start gap-2 py-2 text-sm ${i.voided ? "text-muted line-through" : ""}`}>
                  <span className="w-6 font-semibold">{i.qty}×</span>
                  <span className="flex-1">{i.name}{i.mods.length > 0 && <span className="block text-xs text-muted">{i.mods.map((m) => m.name).join(" · ")}</span>}{i.note && <span className="block text-xs text-warning">{i.note}</span>}{i.voided && i.voidReason && <span className="block text-xs no-underline">{t("Removed")}: {i.voidReason}</span>}</span>
                  <span className="tabular-nums">{fmt(i.unitPrice * i.qty)}</span>
                  {open && can.void && !i.voided && <button type="button" onClick={() => onVoid(i.id)} className="px-1 text-muted hover:text-danger" aria-label={`Remove ${i.name}`}>×</button>}
                </li>
              ))}
            </ul>
          </div>
        ))}
        <dl className="mt-3 space-y-1 border-t border-border pt-3 text-sm">
          <div className="flex justify-between"><dt>{t("Subtotal")}</dt><dd className="tabular-nums">{fmt(d.totals.subtotal)}</dd></div>
          {d.totals.discount > 0 && <div className="flex justify-between text-accent-ink"><dt>{t("Discount")} {d.tab.discountReason ? `· ${d.tab.discountReason}` : ""}</dt><dd className="tabular-nums">−{fmt(d.totals.discount)}</dd></div>}
          {(d.totals.service > 0 || d.tab.serviceWaived) && <div className="flex justify-between"><dt>{t("Service")} {d.tab.serviceWaived ? t("(waived)") : ""}</dt><dd className="tabular-nums">{fmt(d.totals.service)}</dd></div>}
          {d.totals.tax > 0 && <div className="flex justify-between"><dt>{t("Tax")}</dt><dd className="tabular-nums">{fmt(d.totals.tax)}</dd></div>}
          <div className="flex justify-between text-base font-semibold"><dt>{t("Total")}</dt><dd className="tabular-nums">{fmt(d.totals.total)}</dd></div>
          {d.payments.filter((p) => p.status !== "failed").map((p) => <div key={p.id} className={`flex justify-between ${p.status === "pending" ? "text-muted" : "text-success"}`}><dt className="capitalize">{t(p.method)}{p.label ? ` · ${p.label}` : ""}{p.status === "pending" ? ` (${t("waiting")})` : ""}{p.tip ? ` · ${t("tip")} ${fmt(p.tip)}` : ""}</dt><dd className="tabular-nums">−{fmt(p.amount)}</dd></div>)}
          <div className="flex justify-between text-lg font-bold"><dt>{t("Due")}</dt><dd className="tabular-nums">{fmt(d.due)}</dd></div>
        </dl>
      </div>
      {open ? (
        <div className="grid grid-cols-3 gap-2 border-t border-border p-3">
          <button type="button" className="btn-secondary btn-sm" onClick={() => onView("add")}>{t("+ Add items")}</button>
          {can.discount ? <button type="button" className="btn-secondary btn-sm" onClick={() => onView("discount")}>{t("Discount")}</button> : <span />}
          <button type="button" className="btn-secondary btn-sm" onClick={() => onView("move")}>{t("Move")}</button>
          <button type="button" className="btn-secondary btn-sm" onClick={() => onView("offers")}>{t("Loyalty · promo")}</button>
          {printBtn(t("Print bill"))}
          {payLink && can.pay ? <button type="button" className="btn-secondary btn-sm" disabled={d.due <= 0} onClick={() => onView("qr")}>{t("Card QR")}</button> : wa ? <a className="btn-secondary btn-sm" href={wa} target="_blank" rel="noopener">WhatsApp</a> : <span />}
          {payLink && can.pay && wa ? <a className="btn-secondary btn-sm" href={wa} target="_blank" rel="noopener">WhatsApp</a> : null}
          {d.due > 0 && can.pay ? <button type="button" className="btn-primary btn-sm" onClick={() => onView("pay")}>{t("Pay")} {fmt(d.due)}</button>
            : can.pay ? <button type="button" disabled={busy} className="btn-primary btn-sm" onClick={() => onClose(false)}>{d.totals.total === 0 ? t("Clear table") : t("Close bill")}</button> : <span />}
          {d.due > 0 && can.close && <button type="button" className="col-span-3 text-xs text-muted underline" onClick={() => confirm(t("Close with the rest unpaid? It will show in the reports as unpaid.")) && onClose(true)}>{t("Close without full payment (manager)")}</button>}
        </div>
      ) : (
        <div className="border-t border-border p-3 text-center text-sm">
          <p className="font-semibold">{t("Closed")}{d.tab.invoiceNo ? ` · ${t("Invoice")} ${d.tab.invoiceNo}` : ""}</p>
          <div className="mt-2 flex justify-center gap-2">{printBtn(t("Print receipt"))}{wa && <a className="btn-secondary btn-sm" href={wa} target="_blank" rel="noopener">{t("Send on WhatsApp")}</a>}</div>
        </div>
      )}
    </>
  );
}

function AddItems({ t, menu, busy, onSend }: { t: Tx; menu: GCategory[]; busy: boolean; onSend: (lines: { itemId: string; qty: number; optionIds: string[]; note?: string }[], note?: string) => void }) {
  const [cat, setCat] = useState(menu[0]?.id);
  const [draft, setDraft] = useState<Draft[]>([]);
  const [pickFor, setPickFor] = useState<GItem | null>(null);
  const [q, setQ] = useState("");
  const items = q ? menu.flatMap((c) => c.items).filter((i) => i.name.toLowerCase().includes(q.toLowerCase())) : menu.find((c) => c.id === cat)?.items ?? [];
  function add(item: GItem, optionIds: string[] = []) {
    const opts = item.groups.flatMap((g) => g.options).filter((o) => optionIds.includes(o.id));
    const key = `${item.id}|${optionIds.sort().join(",")}`;
    setDraft((d) => d.some((x) => x.key === key) ? d.map((x) => (x.key === key ? { ...x, qty: x.qty + 1 } : x)) : [...d, { key, item, qty: 1, optionIds, mods: opts.map((o) => o.name), unit: item.price + opts.reduce((a, o) => a + o.price, 0) }]);
  }
  const total = draft.reduce((a, l) => a + l.unit * l.qty, 0);
  return (
    <>
      <div className="border-b border-border p-3">
        <input className="input h-10" placeholder={t("Search dishes")} aria-label={t("Search dishes")} value={q} onChange={(e) => setQ(e.target.value)} />
        {!q && <div className="mt-2 flex gap-1.5 overflow-x-auto [scrollbar-width:none]">{menu.map((c) => <button key={c.id} type="button" onClick={() => setCat(c.id)} className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-medium ${cat === c.id ? "bg-ink text-white" : "bg-surface"}`}>{c.name}</button>)}</div>}
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-2 content-start gap-2 overflow-y-auto p-3">
        {items.map((i) => (
          <button key={i.id} type="button" disabled={i.soldOut} onClick={() => (i.groups.length ? setPickFor(i) : add(i))} className="rounded-lg bg-surface p-3 text-start text-sm disabled:opacity-40">
            <span className="block font-semibold leading-tight">{i.name}</span><span className="text-muted">{i.soldOut ? t("Sold out") : fmt(i.price)}</span>
          </button>
        ))}
      </div>
      {pickFor && <ModPicker item={pickFor} onCancel={() => setPickFor(null)} onPick={(ids) => { add(pickFor, ids); setPickFor(null); }} />}
      <div className="border-t border-border p-3">
        <ul className="mb-2 max-h-40 space-y-1 overflow-y-auto text-sm">
          {draft.map((l) => (
            <li key={l.key} className="flex items-center gap-2">
              <button type="button" className="size-7 rounded-full bg-surface" aria-label={`One less ${l.item.name}`} onClick={() => setDraft((d) => d.flatMap((x) => (x.key === l.key ? (x.qty > 1 ? [{ ...x, qty: x.qty - 1 }] : []) : [x])))}>−</button>
              <span className="w-5 text-center font-semibold">{l.qty}</span>
              <span className="flex-1 truncate">{l.item.name}{l.mods.length ? <span className="text-muted"> · {l.mods.join(", ")}</span> : null}</span>
              <span className="tabular-nums">{fmt(l.unit * l.qty)}</span>
            </li>
          ))}
        </ul>
        <button type="button" disabled={!draft.length || busy} onClick={() => onSend(draft.map((l) => ({ itemId: l.item.id, qty: l.qty, optionIds: l.optionIds })))} className="btn-primary h-12 w-full">{busy ? t("Sending…") : `${t("Send to kitchen")} · ${fmt(total)}`}</button>
      </div>
    </>
  );
}

function ModPicker({ item, onPick, onCancel }: { item: GItem; onPick: (ids: string[]) => void; onCancel: () => void }) {
  const [sel, setSel] = useState<Record<string, string[]>>({});
  const missing = item.groups.find((g) => (sel[g.id]?.length ?? 0) < g.minSelect);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4" role="dialog" aria-modal="true" aria-label={item.name}>
      <div className="w-full max-w-sm rounded-xl bg-white p-5">
        <p className="text-lg font-semibold">{item.name}</p>
        {item.groups.map((g) => (
          <fieldset key={g.id} className="mt-4"><legend className="text-sm font-semibold">{g.name} <span className="font-normal text-muted">{g.minSelect ? "required" : "optional"}{g.maxSelect > 1 ? `, up to ${g.maxSelect}` : ""}</span></legend>
            <div className="mt-2 flex flex-wrap gap-2">{g.options.map((o) => { const on = sel[g.id]?.includes(o.id); return <button key={o.id} type="button" aria-pressed={!!on} onClick={() => setSel((s) => { const cur = s[g.id] ?? []; return { ...s, [g.id]: on ? cur.filter((x) => x !== o.id) : g.maxSelect === 1 ? [o.id] : cur.length < g.maxSelect ? [...cur, o.id] : cur }; })} className={`rounded-full px-3 py-1.5 text-sm ${on ? "bg-ink text-white" : "bg-surface"}`}>{o.name}{o.price ? ` +${amt(o.price)}` : ""}</button>; })}</div>
          </fieldset>
        ))}
        <div className="mt-5 flex gap-2"><button type="button" className="btn-ghost flex-1" onClick={onCancel}>Cancel</button><button type="button" className="btn-primary flex-1" disabled={!!missing} onClick={() => onPick(Object.values(sel).flat())}>Add</button></div>
      </div>
    </div>
  );
}

function PayPanel({ t, d, busy, onPay, onBack }: { t: Tx; d: Detail; busy: boolean; onPay: (b: { method: string; amount: number; tip: number; label?: string }) => void; onBack: () => void }) {
  const [method, setMethod] = useState<"cash" | "card" | "other">("cash");
  const [split, setSplit] = useState(1);
  const share = splitEven(d.due, split)[0];
  const [amountS, setAmountS] = useState(amt(d.due));
  const [tendered, setTendered] = useState("");
  const [tipS, setTipS] = useState("");
  useEffect(() => setAmountS(amt(share)), [share]);
  const amount = Math.min(d.due, parseMoney(amountS) ?? 0);
  const tip = parseMoney(tipS) ?? 0;
  const given = parseMoney(tendered) ?? 0;
  const change = method === "cash" && given ? given - amount - tip : 0;
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4">
      <button type="button" onClick={onBack} className="mb-3 self-start text-sm text-muted">{t("← Back to bill")}</button>
      <p className="text-sm text-muted">{t("Due")}</p><p className="display text-4xl">{fmt(d.due)}</p>
      <div className="mt-4 grid grid-cols-3 gap-2">{(["cash", "card", "other"] as const).map((m) => <button key={m} type="button" aria-pressed={method === m} onClick={() => setMethod(m)} className={`h-12 rounded-lg font-semibold capitalize ${method === m ? "bg-ink text-white" : "bg-surface"}`}>{m === "card" ? t("Card terminal") : t(m)}</button>)}</div>
      <div className="mt-4 flex items-center justify-between text-sm"><span>{t("Split equally")}</span><div className="flex items-center rounded-full bg-surface"><button type="button" className="size-9" aria-label="Fewer people" onClick={() => setSplit(Math.max(1, split - 1))}>−</button><span className="w-16 text-center font-semibold">{split === 1 ? t("No split") : `${split} ${t("ways")}`}</span><button type="button" className="size-9" aria-label="More people" onClick={() => setSplit(Math.min(20, split + 1))}>+</button></div></div>
      <label className="label mt-4" htmlFor="pay-amount">{t("Amount for this payment")}</label>
      <input id="pay-amount" className="input text-lg" inputMode="decimal" value={amountS} onChange={(e) => setAmountS(e.target.value)} />
      <label className="label mt-3" htmlFor="pay-tip">{t("Tip (optional)")}</label>
      <input id="pay-tip" className="input" inputMode="decimal" placeholder="0.00" value={tipS} onChange={(e) => setTipS(e.target.value)} />
      {method === "cash" && (
        <>
          <label className="label mt-3" htmlFor="pay-given">{t("Cash given")}</label>
          <input id="pay-given" className="input" inputMode="decimal" placeholder="e.g. 200" value={tendered} onChange={(e) => setTendered(e.target.value)} />
          <div className="mt-2 flex flex-wrap gap-2">{[50, 100, 200, 500].filter((v) => v * 100 >= amount).map((v) => <button key={v} type="button" onClick={() => setTendered(String(v))} className="rounded-full bg-surface px-3 py-1 text-sm">{v}</button>)}</div>
          {given > 0 && <p className={`mt-3 text-lg font-semibold ${change < 0 ? "text-danger" : ""}`}>{change < 0 ? `${t("Short by")} ${fmt(-change)}` : `${t("Change")}: ${fmt(change)}`}</p>}
        </>
      )}
      <button type="button" disabled={busy || amount <= 0 || (method === "cash" && given > 0 && change < 0)} onClick={() => onPay({ method, amount, tip, label: split > 1 ? `1 of ${split}` : undefined })} className="btn-primary mt-5 h-14 w-full text-base">{busy ? t("Recording…") : `${t("Take")} ${fmt(amount + tip)} ${method === "card" ? t("by card") : t(method)}`}</button>
    </div>
  );
}

function DiscountPanel({ d, serviceBps, busy, onSave, onBack }: { d: Detail; serviceBps: number; busy: boolean; onSave: (b: { amount?: number; pct?: number; reason: string; serviceWaived: boolean }) => void; onBack: () => void }) {
  const [kind, setKind] = useState<"pct" | "amount">("pct");
  const [v, setV] = useState("");
  const [reason, setReason] = useState(d.tab.discountReason?.replace(/ \(.*\)$/, "") ?? "");
  const [waive, setWaive] = useState(d.tab.serviceWaived);
  return (
    <div className="flex-1 overflow-y-auto p-4">
      <button type="button" onClick={onBack} className="mb-3 text-sm text-muted">← Back to bill</button>
      <p className="font-semibold">Discount on {fmt(d.totals.subtotal)}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">{(["pct", "amount"] as const).map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={`h-10 rounded-lg font-medium ${kind === k ? "bg-ink text-white" : "bg-surface"}`}>{k === "pct" ? "Percent" : "Amount (QAR)"}</button>)}</div>
      <div className="mt-3 flex flex-wrap gap-2">{kind === "pct" && [10, 15, 20, 50, 100].map((p) => <button key={p} type="button" onClick={() => setV(String(p))} className="rounded-full bg-surface px-3 py-1 text-sm">{p}%</button>)}</div>
      <input className="input mt-3" inputMode="decimal" aria-label="Discount value" placeholder={kind === "pct" ? "e.g. 10" : "e.g. 25.00"} value={v} onChange={(e) => setV(e.target.value)} />
      <input className="input mt-3" aria-label="Reason" placeholder="Reason (e.g. regular guest, late food)" value={reason} onChange={(e) => setReason(e.target.value)} />
      {serviceBps > 0 && <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={waive} onChange={(e) => setWaive(e.target.checked)} className="size-4" />Waive the {serviceBps / 100}% service charge</label>}
      <div className="mt-4 flex gap-2">
        <button type="button" className="btn-ghost flex-1" disabled={busy} onClick={() => onSave({ amount: 0, reason: "", serviceWaived: false })}>Remove discount</button>
        <button type="button" className="btn-primary flex-1" disabled={busy} onClick={() => onSave(kind === "pct" ? { pct: parseFloat(v) || 0, reason, serviceWaived: waive } : { amount: parseMoney(v) ?? 0, reason, serviceWaived: waive })}>Apply</button>
      </div>
    </div>
  );
}

type OfferInfo = { loyalty: { enabled: boolean; rewardPoints: number; rewardValue: number; pointsPerQar: number }; phone: string | null; member: { name: string | null; points: number; visits: number } | null; rewardPoints: number; reason: string | null };

function OffersPanel({ rid, d, can, busy, onAction, onBack }: { rid: string; d: Detail; can: Can; busy: boolean; onAction: (b: Record<string, string>) => Promise<boolean>; onBack: () => void }) {
  const [info, setInfo] = useState<OfferInfo | null>(null);
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const load = useCallback(() => api(`/api/venue/${rid}/tabs/${d.tab.id}/offer`).then(setInfo).catch(() => {}), [rid, d.tab.id]);
  useEffect(() => { load(); }, [load, d.totals.discount]);
  const act = async (b: Record<string, string>) => { if (await onAction(b)) { setCode(""); load(); } };
  const lo = info?.loyalty;
  const canReward = !!(lo && info?.member && info.member.points >= lo.rewardPoints && info.rewardPoints === 0);
  return (
    <div className="flex-1 space-y-5 overflow-y-auto p-4">
      <button type="button" onClick={onBack} className="text-sm text-muted">← Back to bill</button>
      {d.totals.discount > 0 && (
        <div className="flex items-center justify-between rounded-lg bg-accent-soft p-3 text-sm">
          <span><b>{d.tab.discountReason?.replace(/ \(.*\)$/, "") || "Discount"}</b> · −{fmt(d.totals.discount)}</span>
          {can.pay && <button type="button" className="text-xs underline" disabled={busy} onClick={() => act({ action: "clear" })}>Remove</button>}
        </div>
      )}
      <section>
        <p className="font-semibold">Loyalty</p>
        {!lo ? <p className="mt-2 text-sm text-muted">Loading…</p> : !lo.enabled ? <p className="mt-2 text-sm text-muted">Loyalty is off. The owner can switch it on under Offers.</p> : info?.phone ? (
          <div className="mt-2 rounded-lg bg-surface p-3 text-sm">
            <p><b>{info.member?.name || "Guest"}</b> · <span dir="ltr">{info.phone}</span></p>
            <p className="mt-1 text-muted">{info.member ? `${info.member.points} points · ${info.member.visits} visits` : "New member: points are added when this bill closes."}</p>
            {info.rewardPoints > 0 ? <p className="mt-2 font-semibold text-accent-ink">Reward applied: {info.rewardPoints} points will be used.</p>
              : canReward && can.pay ? <button type="button" className="btn-primary btn-sm mt-3 w-full" disabled={busy} onClick={() => act({ action: "redeem" })}>Use {lo.rewardPoints} points for {fmt(Math.min(lo.rewardValue, d.totals.subtotal))} off</button>
              : <p className="mt-2 text-xs text-muted">A reward needs {lo.rewardPoints} points ({fmt(lo.rewardValue)} off).</p>}
          </div>
        ) : (
          <form className="mt-2 space-y-2" onSubmit={(e) => { e.preventDefault(); act({ action: "phone", phone, name }); }}>
            <input className="input" type="tel" inputMode="tel" placeholder="Guest's mobile number" aria-label="Guest's mobile number" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <input className="input" placeholder="Name (optional)" aria-label="Guest name" value={name} onChange={(e) => setName(e.target.value)} />
            <button className="btn-secondary w-full" disabled={busy || !phone.trim()}>Find or add member</button>
          </form>
        )}
      </section>
      {can.pay && (
        <section>
          <p className="font-semibold">Promo code</p>
          <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); act({ action: "promo", code }); }}>
            <input className="input" placeholder="e.g. WELCOME10" aria-label="Promo code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
            <button className="btn-secondary shrink-0" disabled={busy || !code.trim()}>Apply</button>
          </form>
          <p className="mt-2 text-xs text-muted">One offer per bill: a promo or reward replaces any other discount.</p>
        </section>
      )}
    </div>
  );
}

function MovePanel({ floor, busy, onMove, onBack }: { floor: Floor | null; busy: boolean; onMove: (id: string) => void; onBack: () => void }) {
  const free = (floor?.tables ?? []).filter((t) => !t.tab);
  return (
    <div className="flex-1 overflow-y-auto p-4">
      <button type="button" onClick={onBack} className="mb-3 text-sm text-muted">← Back to bill</button>
      <p className="font-semibold">Move this bill to</p>
      <div className="mt-3 grid grid-cols-3 gap-2">{free.map((t) => <button key={t.id} type="button" disabled={busy} onClick={() => onMove(t.id)} className="h-14 rounded-lg bg-surface font-semibold">{t.label}</button>)}</div>
      {free.length === 0 && <p className="mt-3 text-sm text-muted">No free tables.</p>}
    </div>
  );
}

function QrPay({ rid, d, onBack }: { rid: string; d: Detail; onBack: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { api(`/api/venue/${rid}/tabs/${d.tab.id}/paylink`, { amount: d.due }).then((j) => setUrl(j.url)).catch((e) => setErr(e.message)); }, [rid, d.tab.id, d.due]);
  const svg = url ? renderSvg(url, { pattern: "soft", corner: "round" }, { size: 240 }).svg : null;
  return (
    <div className="flex-1 overflow-y-auto p-4 text-center">
      <button type="button" onClick={onBack} className="mb-3 block text-sm text-muted">← Back to bill</button>
      <p className="font-semibold">Guest scans to pay {fmt(d.due)} by card</p>
      {err && <p className="mt-3 text-sm text-danger">{err}</p>}
      {svg && <div className="mx-auto mt-4 w-60 [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />}
      <p className="mt-3 text-sm text-muted">The bill updates here when the payment goes through.</p>
    </div>
  );
}

function AppOrderForm({ apps, onOpen, onCancel, t }: { apps: { id: string; name: string }[]; onOpen: (app: string, ref: string, name: string) => void; onCancel: () => void; t: Tx }) {
  const [app, setApp] = useState(apps[0]?.id ?? "");
  const [ref, setRef] = useState("");
  const [nm, setNm] = useState("");
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4" role="dialog" aria-modal="true" aria-label={t("Delivery app order")}>
      <form className="w-full max-w-sm space-y-3 rounded-xl bg-white p-5" onSubmit={(e) => { e.preventDefault(); onOpen(app, ref, nm); }}>
        <p className="text-lg font-semibold">{t("Delivery app order")}</p>
        <div className="grid grid-cols-2 gap-2">{apps.map((a) => <button key={a.id} type="button" aria-pressed={app === a.id} onClick={() => setApp(a.id)} className={`h-12 rounded-lg font-semibold ${app === a.id ? "bg-ink text-white" : "bg-surface"}`}>{a.name}</button>)}</div>
        <input className="input" placeholder={t("App order number")} aria-label={t("App order number")} value={ref} onChange={(e) => setRef(e.target.value)} autoCapitalize="characters" required />
        <input className="input" placeholder={t("Customer name (optional)")} aria-label={t("Customer name (optional)")} value={nm} onChange={(e) => setNm(e.target.value)} />
        <div className="flex gap-2"><button type="button" className="btn-ghost flex-1" onClick={onCancel}>{t("Cancel")}</button><button className="btn-primary flex-1" disabled={!app || !ref.trim()}>{t("Open and add items")}</button></div>
      </form>
    </div>
  );
}

function receiptOf(d: Detail, name: string, head: string[], t: Tx) {
  const tot: [string, number][] = [["Subtotal", d.totals.subtotal]];
  if (d.totals.discount) tot.push(["Discount", -d.totals.discount]);
  if (d.totals.service) tot.push(["Service", d.totals.service]);
  if (d.totals.tax) tot.push(["Tax", d.totals.tax]);
  for (const p of d.payments.filter((x) => x.status === "succeeded")) tot.push([`Paid ${p.method}`, p.amount]);
  tot.push(d.tab.status === "closed" ? ["Total", d.totals.total] : ["Due", d.due]);
  void t;
  return {
    name, lines: [...head, new Date().toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }), d.table?.label ?? d.tab.customerName ?? ""].filter(Boolean),
    invoice: d.tab.status === "closed" ? `TAX INVOICE ${d.tab.invoiceNo ?? ""}` : "BILL - NOT PAID",
    items: d.items.filter((i) => !i.voided).map((i) => ({ name: i.name + (i.mods.length ? ` (${i.mods.map((m) => m.name).join(", ")})` : ""), qty: i.qty, total: i.unitPrice * i.qty })),
    totals: d.tab.status === "closed" ? [...tot.filter(([l]) => l !== "Total"), ["Total", d.totals.total]] as [string, number][] : tot, footer: "Thank you",
  };
}
