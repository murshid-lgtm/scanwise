"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { t, pick, type Lang, type Key } from "@/lib/restaurant/i18n";
import { fmt, splitEven } from "@/lib/restaurant/money";
import { TAG_LABEL, ALLERGENS, type DietTag } from "@/lib/restaurant/constants";

export type GOption = { id: string; name: string; nameAr: string | null; price: number };
export type GGroup = { id: string; name: string; nameAr: string | null; minSelect: number; maxSelect: number; options: GOption[] };
export type GItem = { id: string; name: string; nameAr: string | null; description: string | null; descriptionAr: string | null; price: number; image: string | null; tags: string[]; calories: number | null; soldOut: boolean; featured: boolean; groups: GGroup[]; wasPrice?: number | null; offerPct?: number };
export type GCategory = { id: string; name: string; nameAr: string | null; availableFrom: string | null; availableTo: string | null; availableNow: boolean; items: GItem[] };
export type GRestaurant = { name: string; nameAr: string | null; tagline: string | null; taglineAr: string | null; logo: string | null; brandColor: string; currency: string; serviceBps: number; taxBps: number; acceptingOrders: boolean; loyalty?: { enabled: boolean; rewardPoints: number; rewardValue: number; pointsPerQar: number } };
type TabItem = { id: string; name: string; nameAr: string | null; qty: number; unitPrice: number; mods: { name: string; nameAr?: string | null }[]; voided: boolean };
type GTab = { id: string; status: string; key: string; orders: { id: string; number: number; status: string; items: TabItem[] }[]; totals: { subtotal: number; discount: number; service: number; tax: number; total: number }; paid: number; due: number; offer?: string | null; loyalty?: string | null };
type CartLine = { key: string; itemId: string; qty: number; optionIds: string[]; note?: string; unit: number; name: string; nameAr: string | null; mods: string[] };

const FILTERS: { id: string; en: string; ar: string; test: (i: GItem) => boolean }[] = [
  { id: "veg", en: "Vegetarian", ar: "نباتي", test: (i) => i.tags.includes("vegetarian") || i.tags.includes("vegan") },
  { id: "vegan", en: "Vegan", ar: "نباتي صرف", test: (i) => i.tags.includes("vegan") },
  { id: "nonuts", en: "No nuts", ar: "بدون مكسرات", test: (i) => !i.tags.includes("nuts") },
  { id: "nogluten", en: "No gluten", ar: "بدون غلوتين", test: (i) => !i.tags.includes("gluten") },
  { id: "nodairy", en: "No dairy", ar: "بدون ألبان", test: (i) => !i.tags.includes("dairy") },
];

function Price({ i, money, className = "" }: { i: Pick<GItem, "price" | "wasPrice" | "offerPct">; money: (v: number) => string; className?: string }) {
  if (!i.wasPrice || i.wasPrice <= i.price) return <span className={className}>{money(i.price)}</span>;
  return (
    <span className={`inline-flex flex-wrap items-baseline gap-1.5 ${className}`}>
      <span>{money(i.price)}</span>
      <s className="text-xs font-normal text-muted">{money(i.wasPrice)}</s>
      <span className="chip bg-accent text-ink">−{i.offerPct}%</span>
    </span>
  );
}

function onColor(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? "#18181b" : "#ffffff";
}

export type GOnline = { slug: string; pickup: boolean; delivery: boolean; deliveryFee: number; minOrder: number; prepMinutes: number; reservations: boolean; open: boolean; hours: string; canPay: boolean };

export function GuestApp({ restaurant: r, menu, table, initialLang, online }: { restaurant: GRestaurant; menu: GCategory[]; table: { token: string; label: string } | null; initialLang: Lang; online?: GOnline }) {
  const [lang, setLang] = useState<Lang>(initialLang);
  const L = (k: Key) => t(lang, k);
  const P = (en: string, ar?: string | null) => pick(lang, en, ar);
  const money = (v: number) => fmt(v, r.currency, lang);
  const storeKey = table ? `sw-cart-${table.token}` : online ? `sw-cart-o-${online.slug}` : null;
  const [cart, setCart] = useState<CartLine[]>([]);
  const [open, setOpen] = useState<GItem | null>(null);
  const [sheet, setSheet] = useState<"cart" | "bill" | null>(null);
  const [tab, setTab] = useState<GTab | null>(null);
  const [canPay, setCanPay] = useState(false);
  const [accepting, setAccepting] = useState(r.acceptingOrders);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<string[]>([]);
  const [active, setActive] = useState(menu[0]?.id);

  useEffect(() => {
    try { const v = localStorage.getItem("sw-lang"); if (v === "ar" || v === "en") setLang(v); } catch {}
    if (storeKey) try { const c = JSON.parse(localStorage.getItem(storeKey) || "[]"); if (Array.isArray(c)) setCart(c); } catch {}
  }, [storeKey]);
  useEffect(() => { if (storeKey) try { localStorage.setItem(storeKey, JSON.stringify(cart)); } catch {} }, [cart, storeKey]);
  useEffect(() => { document.documentElement.dir = lang === "ar" ? "rtl" : "ltr"; document.documentElement.lang = lang; try { localStorage.setItem("sw-lang", lang); } catch {} }, [lang]);
  useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(null), 3200); return () => clearTimeout(id); }, [toast]);

  const refresh = useCallback(async () => {
    if (!table) return;
    const res = await fetch(`/api/m/tab?token=${table.token}`, { cache: "no-store" }).catch(() => null);
    if (!res?.ok) return;
    const j = await res.json();
    setTab(j.tab); setCanPay(j.canPay); setAccepting(j.accepting);
  }, [table]);
  useEffect(() => { refresh(); const id = setInterval(() => { if (document.visibilityState === "visible") refresh(); }, 7000); return () => clearInterval(id); }, [refresh]);

  const featured = useMemo(() => menu.flatMap((c) => c.items.filter((i) => i.featured && c.availableNow)), [menu]);
  const shown = useMemo(() => menu.map((c) => ({ ...c, items: c.items.filter((i) => filters.every((f) => FILTERS.find((x) => x.id === f)!.test(i))) })).filter((c) => c.items.length), [menu, filters]);
  const count = cart.reduce((a, l) => a + l.qty, 0);
  const cartTotal = cart.reduce((a, l) => a + l.unit * l.qty, 0);
  const canOrder = (!!table && accepting) || (!!online && online.open && accepting);

  function addLine(item: GItem, qty: number, optionIds: string[], note: string) {
    const opts = item.groups.flatMap((g) => g.options).filter((o) => optionIds.includes(o.id));
    const unit = item.price + opts.reduce((a, o) => a + o.price, 0);
    const key = `${item.id}|${[...optionIds].sort().join(",")}|${note}`;
    setCart((c) => {
      const ex = c.find((l) => l.key === key);
      if (ex) return c.map((l) => (l.key === key ? { ...l, qty: Math.min(50, l.qty + qty) } : l));
      return [...c, { key, itemId: item.id, qty, optionIds, note: note || undefined, unit, name: item.name, nameAr: item.nameAr, mods: opts.map((o) => P(o.name, o.nameAr)) }];
    });
    setOpen(null);
  }

  const brand = r.brandColor;
  const ink = onColor(brand);
  const scrollTo = (id: string) => { setActive(id); document.getElementById(`cat-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }); };

  // highlight the section in view
  const obs = useRef<IntersectionObserver | null>(null);
  useEffect(() => {
    obs.current?.disconnect();
    obs.current = new IntersectionObserver((es) => { const v = es.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]; if (v) setActive(v.target.id.slice(4)); }, { rootMargin: "-120px 0px -60% 0px" });
    document.querySelectorAll("[id^=cat-]").forEach((el) => obs.current!.observe(el));
    return () => obs.current?.disconnect();
  }, [shown]);

  return (
    <div className="mx-auto min-h-dvh max-w-xl bg-surface pb-32" style={{ ["--brand" as string]: brand, ["--on-brand" as string]: ink }}>
      <header className="relative overflow-hidden bg-white px-5 pb-5 pt-6">
        <div className="flex items-start gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {r.logo ? <img src={r.logo} alt="" className="size-16 rounded-2xl object-cover" /> : <span className="grid size-16 place-items-center rounded-2xl text-2xl font-bold" style={{ background: brand, color: ink }}>{P(r.name, r.nameAr).slice(0, 1)}</span>}
          <div className="min-w-0 flex-1">
            <h1 className="display-sm text-[28px]">{P(r.name, r.nameAr)}</h1>
            {(r.tagline || r.taglineAr) && <p className="mt-1 text-sm text-muted">{P(r.tagline ?? "", r.taglineAr)}</p>}
            {table && <p className="mt-2 inline-flex rounded-full px-3 py-1 text-sm font-semibold" style={{ background: brand, color: ink }}>{table.label}</p>}
          </div>
          <button type="button" onClick={() => setLang(lang === "en" ? "ar" : "en")} className="rounded-full bg-surface px-3 py-2 text-sm font-semibold" aria-label={lang === "en" ? "عربي" : "English"}>{lang === "en" ? "عربي" : "EN"}</button>
        </div>
        {online ? (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            {online.pickup && <span className="chip bg-surface px-3 py-1.5 text-sm">{L("pickup")}</span>}
            {online.delivery && <span className="chip bg-surface px-3 py-1.5 text-sm">{L("delivery")} · {money(online.deliveryFee)}</span>}
            <span className="chip bg-surface px-3 py-1.5 text-sm">{L("readyIn")} {online.prepMinutes} {L("minutes")}</span>
            {online.minOrder > 0 && <span className="chip bg-surface px-3 py-1.5 text-sm">{L("minOrder")} {money(online.minOrder)}</span>}
            {online.reservations && <a href={`/o/${online.slug}/book`} className="btn-secondary btn-sm ms-auto">{L("bookTable")}</a>}
            {!online.open && <p className="w-full rounded-lg bg-[#fff6dd] p-3 text-warning">{L("onlineClosed")} {online.hours}</p>}
          </div>
        ) : !table && <p className="mt-4 rounded-lg bg-surface p-3 text-sm text-muted">{L("browseOnly")}</p>}
        {table && !accepting && <p className="mt-4 rounded-lg bg-[#fff6dd] p-3 text-sm text-warning">{L("closed")}</p>}
      </header>

      <nav className="sticky top-0 z-20 border-b border-border bg-white/95 backdrop-blur" aria-label={L("menu")}>
        <div className="flex gap-2 overflow-x-auto px-4 py-3 [scrollbar-width:none]">
          {shown.map((c) => (
            <button key={c.id} type="button" onClick={() => scrollTo(c.id)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${active === c.id ? "bg-ink text-white" : "bg-surface text-muted"}`}>{P(c.name, c.nameAr)}</button>
          ))}
        </div>
        <div className="flex gap-2 overflow-x-auto px-4 pb-3 text-xs [scrollbar-width:none]">
          <span className="shrink-0 self-center text-muted">{L("filters")}:</span>
          {FILTERS.map((f) => {
            const on = filters.includes(f.id);
            return <button key={f.id} type="button" aria-pressed={on} onClick={() => setFilters(on ? filters.filter((x) => x !== f.id) : [...filters, f.id])} className={`shrink-0 rounded-full border px-3 py-1.5 font-medium ${on ? "border-ink bg-ink text-white" : "border-border bg-white"}`}>{lang === "ar" ? f.ar : f.en}</button>;
          })}
        </div>
      </nav>

      {featured.length > 0 && filters.length === 0 && (
        <section className="px-4 pt-5">
          <h2 className="mb-3 font-semibold">{L("featured")}</h2>
          <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
            {featured.map((i) => (
              <button key={i.id} type="button" onClick={() => setOpen(i)} className="w-40 shrink-0 snap-start overflow-hidden rounded-xl bg-white text-start ring-1 ring-border">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {i.image ? <img src={i.image} alt="" className="h-28 w-full object-cover" /> : null}
                <div className="flex h-full flex-col p-3">{!i.image && <span className="mb-2 h-1.5 w-8 rounded-full" style={{ background: brand }} />}<p className="text-sm font-semibold leading-snug">{P(i.name, i.nameAr)}</p>{!i.image && (i.description || i.descriptionAr) && <p className="mt-1 line-clamp-2 text-xs text-muted">{P(i.description ?? "", i.descriptionAr)}</p>}<p className="mt-auto pt-1 text-sm text-muted"><Price i={i} money={money} /></p></div>
              </button>
            ))}
          </div>
        </section>
      )}

      {shown.length === 0 && <p className="p-8 text-center text-muted">{L("noMatch")}</p>}
      {shown.map((c) => (
        <section key={c.id} id={`cat-${c.id}`} className="scroll-mt-28 px-4 pt-6">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h2 className="display-sm text-2xl">{P(c.name, c.nameAr)}</h2>
            {c.availableFrom && c.availableTo && <span className={`text-xs ${c.availableNow ? "text-muted" : "font-semibold text-warning"}`}>{c.availableNow ? `${L("servedFrom")} ${c.availableFrom}–${c.availableTo}` : `${L("notNow")} · ${c.availableFrom}–${c.availableTo}`}</span>}
          </div>
          <ul className="space-y-3">
            {c.items.map((i) => {
              const off = i.soldOut || !c.availableNow;
              return (
                <li key={i.id}>
                  <button type="button" onClick={() => setOpen(i)} className={`flex w-full gap-3 rounded-xl bg-white p-3 text-start ring-1 ring-border ${off ? "opacity-60" : ""}`}>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{P(i.name, i.nameAr)}</p>
                      {(i.description || i.descriptionAr) && <p className="mt-1 line-clamp-2 text-sm text-muted">{P(i.description ?? "", i.descriptionAr)}</p>}
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <Price i={i} money={money} className="font-semibold" />
                        {i.soldOut && <span className="chip bg-ink text-white">{L("soldOut")}</span>}
                        {i.tags.filter((x) => !ALLERGENS.includes(x as DietTag)).map((x) => <span key={x} className="chip bg-accent-soft text-accent-ink">{TAG_LABEL[x as DietTag]?.[lang] ?? x}</span>)}
                      </div>
                    </div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {i.image && <img src={i.image} alt="" className="size-24 shrink-0 rounded-lg object-cover" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {/* bottom bar */}
      {table && (
        <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-xl px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="flex gap-2">
            <button type="button" onClick={() => setSheet("bill")} className="flex h-14 items-center gap-2 rounded-full bg-white px-5 font-semibold shadow-pop ring-1 ring-border">
              {L("bill")}{tab && tab.due > 0 && <span className="text-sm text-muted">{money(tab.due)}</span>}
            </button>
            {count > 0 ? (
              <button type="button" onClick={() => setSheet("cart")} className="flex h-14 flex-1 items-center justify-between rounded-full px-5 font-semibold shadow-pop" style={{ background: brand, color: ink }}>
                <span className="flex items-center gap-2"><span className="grid size-7 place-items-center rounded-full bg-black/15 text-sm">{count}</span>{L("viewOrder")}</span><span>{money(cartTotal)}</span>
              </button>
            ) : (
              <button type="button" onClick={async () => { await fetch("/api/m/request", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: table.token, kind: "waiter" }) }); setToast(L("waiterComing")); }} className="h-14 flex-1 rounded-full bg-ink px-5 font-semibold text-white shadow-pop">{L("callWaiter")}</button>
            )}
          </div>
        </div>
      )}

      {online && (count > 0 || online.reservations) && (
        <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-xl px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {count > 0 ? (
            <button type="button" onClick={() => setSheet("cart")} className="flex h-14 w-full items-center justify-between rounded-full px-5 font-semibold shadow-pop" style={{ background: brand, color: ink }}>
              <span className="flex items-center gap-2"><span className="grid size-7 place-items-center rounded-full bg-black/15 text-sm">{count}</span>{L("checkout")}</span><span>{money(cartTotal)}</span>
            </button>
          ) : <a href={`/o/${online.slug}/book`} className="flex h-14 w-full items-center justify-center rounded-full bg-ink px-5 font-semibold text-white shadow-pop">{L("bookTable")}</a>}
        </div>
      )}

      <AnimatePresence>
        {sheet === "cart" && online && <CheckoutSheet key="checkout" lang={lang} money={money} cart={cart} setCart={setCart} online={online} onClose={() => setSheet(null)} onDone={() => setCart([])} />}
        {open && <ItemSheet key={open.id} item={open} lang={lang} money={money} canOrder={canOrder && !open.soldOut && !!menu.find((c) => c.items.some((x) => x.id === open.id))?.availableNow} onClose={() => setOpen(null)} onAdd={addLine} />}
        {sheet === "cart" && table && <CartSheet key="cart" lang={lang} money={money} cart={cart} setCart={setCart} token={table.token} onClose={() => setSheet(null)} onSent={(tb, n) => { setCart([]); setTab(tb); setSheet("bill"); setToast(`${L("sent")} · #${n}`); }} />}
        {sheet === "bill" && table && <BillSheet key="bill" lang={lang} money={money} tab={tab} canPay={canPay} token={table.token} r={r} onClose={() => setSheet(null)} onToast={setToast} onTab={setTab} />}
      </AnimatePresence>

      <AnimatePresence>{toast && <motion.p role="status" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="fixed inset-x-4 top-4 z-50 mx-auto max-w-md rounded-full bg-ink px-5 py-3 text-center text-sm font-semibold text-white shadow-pop">{toast}</motion.p>}</AnimatePresence>
    </div>
  );
}

function Sheet({ children, onClose, label }: { children: React.ReactNode; onClose: () => void; label: string }) {
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [onClose]);
  return (
    <>
      <motion.div className="fixed inset-0 z-40 bg-ink/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.div role="dialog" aria-modal="true" aria-label={label} className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] max-w-xl flex-col overflow-hidden rounded-t-[28px] bg-white"
        initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 380, damping: 38 }}>
        {children}
      </motion.div>
    </>
  );
}

function ItemSheet({ item, lang, money, canOrder, onClose, onAdd }: { item: GItem; lang: Lang; money: (v: number) => string; canOrder: boolean; onClose: () => void; onAdd: (i: GItem, qty: number, opts: string[], note: string) => void }) {
  const [qty, setQty] = useState(1);
  const [sel, setSel] = useState<Record<string, string[]>>({});
  const [note, setNote] = useState("");
  const L = (k: Key) => t(lang, k);
  const P = (en: string, ar?: string | null) => pick(lang, en, ar);
  const opts = Object.values(sel).flat();
  const unit = item.price + item.groups.flatMap((g) => g.options).filter((o) => opts.includes(o.id)).reduce((a, o) => a + o.price, 0);
  const missing = item.groups.find((g) => (sel[g.id]?.length ?? 0) < g.minSelect);
  const toggle = (g: GGroup, id: string) => setSel((s) => {
    const cur = s[g.id] ?? [];
    if (cur.includes(id)) return { ...s, [g.id]: cur.filter((x) => x !== id) };
    if (g.maxSelect === 1) return { ...s, [g.id]: [id] };
    return cur.length >= g.maxSelect ? s : { ...s, [g.id]: [...cur, id] };
  });
  const allergens = item.tags.filter((x) => ALLERGENS.includes(x as DietTag));
  return (
    <Sheet onClose={onClose} label={P(item.name, item.nameAr)}>
      <div className="overflow-y-auto">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {item.image && <img src={item.image} alt="" className="h-56 w-full object-cover" />}
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <h2 className="display-sm text-2xl">{P(item.name, item.nameAr)}</h2>
            <button type="button" onClick={onClose} aria-label={L("close")} className="grid size-9 shrink-0 place-items-center rounded-full bg-surface text-lg">×</button>
          </div>
          {(item.description || item.descriptionAr) && <p className="mt-2 text-muted">{P(item.description ?? "", item.descriptionAr)}</p>}
          <p className="mt-2 text-sm text-muted"><Price i={item} money={money} />{item.calories ? ` · ${item.calories} ${L("kcal")}` : ""}</p>
          {allergens.length > 0 && <p className="mt-3 rounded-lg bg-[#fff6dd] p-3 text-sm text-warning">{L("contains")}: {allergens.map((a) => TAG_LABEL[a as DietTag][lang]).join(lang === "ar" ? "، " : ", ")}</p>}
          {item.groups.map((g) => (
            <fieldset key={g.id} className="mt-5">
              <legend className="flex w-full items-baseline justify-between font-semibold">{P(g.name, g.nameAr)}<span className="text-xs font-normal text-muted">{g.minSelect ? L("required") : L("optional")}{g.maxSelect > 1 ? ` · ${L("upTo")} ${g.maxSelect}` : ""}</span></legend>
              <div className="mt-2 space-y-2">
                {g.options.map((o) => {
                  const on = sel[g.id]?.includes(o.id) ?? false;
                  return (
                    <label key={o.id} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 ${on ? "border-ink bg-surface" : "border-border"}`}>
                      <input type={g.maxSelect === 1 ? "radio" : "checkbox"} name={g.id} checked={on} onChange={() => toggle(g, o.id)} className="size-4 accent-[#18181b]" />
                      <span className="flex-1">{P(o.name, o.nameAr)}</span>{o.price > 0 && <span className="text-sm text-muted">+{money(o.price)}</span>}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}
          {canOrder && (
            <div className="mt-5"><label className="label" htmlFor="item-note">{L("note")}</label><input id="item-note" className="input" value={note} maxLength={140} placeholder={L("notePh")} onChange={(e) => setNote(e.target.value)} /></div>
          )}
        </div>
      </div>
      {canOrder ? (
        <div className="flex items-center gap-3 border-t border-border p-4">
          <div className="flex items-center rounded-full bg-surface">
            <button type="button" aria-label="−" className="size-12 text-xl" onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
            <span className="w-6 text-center font-semibold" aria-live="polite">{qty}</span>
            <button type="button" aria-label="+" className="size-12 text-xl" onClick={() => setQty(Math.min(50, qty + 1))}>+</button>
          </div>
          <button type="button" disabled={!!missing} onClick={() => onAdd(item, qty, opts, note.trim())} className="flex h-12 flex-1 items-center justify-between rounded-full px-5 font-semibold disabled:opacity-50" style={{ background: "var(--brand)", color: "var(--on-brand)" }}>
            <span>{missing ? `${L("pick")} ${P(missing.name, missing.nameAr)}` : L("addToOrder")}</span><span>{money(unit * qty)}</span>
          </button>
        </div>
      ) : item.soldOut ? <p className="border-t border-border p-4 text-center font-semibold">{L("soldOut")}</p> : null}
    </Sheet>
  );
}

function CartSheet({ lang, money, cart, setCart, token, onClose, onSent }: { lang: Lang; money: (v: number) => string; cart: CartLine[]; setCart: (f: (c: CartLine[]) => CartLine[]) => void; token: string; onClose: () => void; onSent: (t: GTab, n: number) => void }) {
  const L = (k: Key) => t(lang, k);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const total = cart.reduce((a, l) => a + l.unit * l.qty, 0);
  async function send() {
    setBusy(true); setErr(null);
    const res = await fetch("/api/m/order", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, lines: cart.map((l) => ({ itemId: l.itemId, qty: l.qty, optionIds: l.optionIds, note: l.note })) }) }).catch(() => null);
    const j = res ? await res.json().catch(() => ({})) : { error: "No connection. Try again." };
    setBusy(false);
    if (!res?.ok) return setErr(j.error ?? "Something went wrong.");
    onSent(j.tab, j.number);
  }
  return (
    <Sheet onClose={onClose} label={L("yourOrder")}>
      <div className="flex items-center justify-between border-b border-border p-5"><h2 className="display-sm text-2xl">{L("yourOrder")}</h2><button type="button" onClick={onClose} aria-label={L("close")} className="grid size-9 place-items-center rounded-full bg-surface text-lg">×</button></div>
      <ul className="divide-y divide-border overflow-y-auto px-5">
        {cart.length === 0 && <li className="py-8 text-center text-muted">{L("empty")}</li>}
        {cart.map((l) => (
          <li key={l.key} className="flex items-center gap-3 py-4">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{pick(lang, l.name, l.nameAr)}</p>
              {(l.mods.length > 0 || l.note) && <p className="text-sm text-muted">{[...l.mods, l.note].filter(Boolean).join(" · ")}</p>}
              <p className="text-sm">{money(l.unit * l.qty)}</p>
            </div>
            <div className="flex items-center rounded-full bg-surface">
              <button type="button" aria-label={`− ${l.name}`} className="size-10" onClick={() => setCart((c) => c.flatMap((x) => (x.key === l.key ? (x.qty > 1 ? [{ ...x, qty: x.qty - 1 }] : []) : [x])))}>−</button>
              <span className="w-6 text-center font-semibold">{l.qty}</span>
              <button type="button" aria-label={`+ ${l.name}`} className="size-10" onClick={() => setCart((c) => c.map((x) => (x.key === l.key ? { ...x, qty: Math.min(50, x.qty + 1) } : x)))}>+</button>
            </div>
          </li>
        ))}
      </ul>
      <div className="border-t border-border p-4">
        {err && <p role="alert" className="mb-3 rounded-lg bg-[#fde8e8] p-3 text-sm text-danger">{err}</p>}
        <button type="button" disabled={busy || !cart.length} onClick={send} className="flex h-14 w-full items-center justify-between rounded-full px-5 font-semibold disabled:opacity-50" style={{ background: "var(--brand)", color: "var(--on-brand)" }}>
          <span>{busy ? L("sending") : L("sendOrder")}</span><span>{money(total)}</span>
        </button>
      </div>
    </Sheet>
  );
}

function CheckoutSheet({ lang, money, cart, setCart, online, onClose, onDone }: { lang: Lang; money: (v: number) => string; cart: CartLine[]; setCart: (f: (c: CartLine[]) => CartLine[]) => void; online: GOnline; onClose: () => void; onDone: () => void }) {
  const L = (k: Key) => t(lang, k);
  const [kind, setKind] = useState<"takeaway" | "delivery">(online.pickup ? "takeaway" : "delivery");
  const [form, setForm] = useState({ name: "", phone: "", address: "", note: "" });
  const [payNow, setPayNow] = useState(online.canPay);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem("sw-guest") || "{}"); setForm((f) => ({ ...f, name: v.name ?? "", phone: v.phone ?? "", address: v.address ?? "" })); } catch {} }, []);
  const items = cart.reduce((a, l) => a + l.unit * l.qty, 0);
  const fee = kind === "delivery" ? online.deliveryFee : 0;
  const short = items < online.minOrder;
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null);
    try { localStorage.setItem("sw-guest", JSON.stringify({ name: form.name, phone: form.phone, address: form.address })); } catch {}
    const res = await fetch("/api/o/order", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug: online.slug, kind, ...form, payNow, lines: cart.map((l) => ({ itemId: l.itemId, qty: l.qty, optionIds: l.optionIds, note: l.note })) }) }).catch(() => null);
    const j = res ? await res.json().catch(() => ({})) : { error: "No connection. Try again." };
    if (!res?.ok) { setBusy(false); return setErr(j.error ?? "Something went wrong."); }
    onDone();
    location.href = j.payUrl || j.track;
  }
  return (
    <Sheet onClose={onClose} label={L("checkout")}>
      <div className="flex items-center justify-between border-b border-border p-5"><h2 className="display-sm text-2xl">{L("checkout")}</h2><button type="button" onClick={onClose} aria-label={L("close")} className="grid size-9 place-items-center rounded-full bg-surface text-lg">×</button></div>
      <form onSubmit={send} className="overflow-y-auto p-5">
        <ul className="divide-y divide-border">
          {cart.map((l) => (
            <li key={l.key} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1"><p className="font-semibold">{pick(lang, l.name, l.nameAr)}</p>{l.mods.length > 0 && <p className="text-sm text-muted">{l.mods.join(" · ")}</p>}<p className="text-sm">{money(l.unit * l.qty)}</p></div>
              <div className="flex items-center rounded-full bg-surface">
                <button type="button" aria-label={`− ${l.name}`} className="size-9" onClick={() => setCart((c) => c.flatMap((x) => (x.key === l.key ? (x.qty > 1 ? [{ ...x, qty: x.qty - 1 }] : []) : [x])))}>−</button>
                <span className="w-6 text-center font-semibold">{l.qty}</span>
                <button type="button" aria-label={`+ ${l.name}`} className="size-9" onClick={() => setCart((c) => c.map((x) => (x.key === l.key ? { ...x, qty: Math.min(50, x.qty + 1) } : x)))}>+</button>
              </div>
            </li>
          ))}
        </ul>
        {online.pickup && online.delivery && (
          <div className="mt-4 grid grid-cols-2 gap-2">{(["takeaway", "delivery"] as const).map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={`h-11 rounded-full font-semibold ${kind === k ? "bg-ink text-white" : "bg-surface"}`}>{L(k === "takeaway" ? "pickup" : "delivery")}</button>)}</div>
        )}
        <div className="mt-4 space-y-3">
          <input className="input" required autoComplete="name" placeholder={L("yourName")} aria-label={L("yourName")} value={form.name} onChange={set("name")} />
          <input className="input" required type="tel" inputMode="tel" dir="ltr" autoComplete="tel" placeholder={L("phonePh")} aria-label={L("phonePh")} value={form.phone} onChange={set("phone")} />
          {kind === "delivery" && <textarea className="input" required autoComplete="street-address" placeholder={L("address")} aria-label={L("address")} value={form.address} onChange={set("address")} />}
          <input className="input" placeholder={L("orderNote")} aria-label={L("orderNote")} value={form.note} onChange={set("note")} maxLength={200} />
        </div>
        {online.canPay && (
          <div className="mt-4 grid grid-cols-2 gap-2 text-sm">{[true, false].map((v) => <button key={String(v)} type="button" aria-pressed={payNow === v} onClick={() => setPayNow(v)} className={`h-11 rounded-full font-semibold ${payNow === v ? "bg-ink text-white" : "bg-surface"}`}>{L(v ? "payNow" : "payLater")}</button>)}</div>
        )}
        <dl className="mt-5 space-y-1 text-sm">
          <div className="flex justify-between"><dt>{L("subtotal")}</dt><dd className="tabular-nums">{money(items)}</dd></div>
          {fee > 0 && <div className="flex justify-between"><dt>{L("deliveryFee")}</dt><dd className="tabular-nums">{money(fee)}</dd></div>}
        </dl>
        {short && <p className="mt-3 rounded-lg bg-[#fff6dd] p-3 text-sm text-warning">{L("minOrder")}: {money(online.minOrder)}</p>}
        {err && <p role="alert" className="mt-3 rounded-lg bg-[#fde8e8] p-3 text-sm text-danger">{err}</p>}
        <button disabled={busy || !cart.length || short} className="mt-4 flex h-14 w-full items-center justify-between rounded-full px-5 font-semibold disabled:opacity-50" style={{ background: "var(--brand)", color: "var(--on-brand)" }}>
          <span>{busy ? L("sending") : L("placeOrder")}</span><span>{money(items + fee)}</span>
        </button>
      </form>
    </Sheet>
  );
}

const STEPS = ["new", "preparing", "ready", "served"];

function OffersBox({ lang, money, tab, token, r, onTab }: { lang: Lang; money: (v: number) => string; tab: GTab; token: string; r: GRestaurant; onTab: (t: GTab) => void }) {
  const L = (k: Key) => t(lang, k);
  const [code, setCode] = useState("");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [points, setPoints] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function send(b: Record<string, string>) {
    setBusy(true); setErr(null);
    const res = await fetch("/api/m/offer", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, ...b }) }).catch(() => null);
    const j = res ? await res.json().catch(() => ({})) : { error: "No connection." };
    setBusy(false);
    if (!res?.ok) return setErr(j.error ?? "Something went wrong.");
    if (j.tab) onTab(j.tab);
    if (typeof j.points === "number") setPoints(j.points);
    setCode("");
  }
  const lo = r.loyalty;
  return (
    <div className="mt-6 rounded-xl border border-border p-4">
      <p className="font-semibold">{L("offers")}</p>
      {tab.offer ? <p className="mt-2 flex items-center gap-2 text-sm"><span className="chip bg-accent text-ink">{L("offerApplied")}</span>{tab.offer}</p> : (
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (code.trim()) send({ promo: code }); }}>
          <input className="input h-11" placeholder={L("promo")} aria-label={L("promo")} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} autoCapitalize="characters" />
          <button className="btn-secondary h-11 shrink-0" disabled={busy || !code.trim()}>{L("apply")}</button>
        </form>
      )}
      {lo?.enabled && (tab.loyalty ? (
        <p className="mt-3 text-sm text-muted">{L("earning")} <span dir="ltr" className="font-semibold text-ink">{tab.loyalty}</span>{points !== null && <> · {L("youHave")} <b className="text-ink">{points}</b> {L("points")}</>}</p>
      ) : (
        <form className="mt-4 space-y-2" onSubmit={(e) => { e.preventDefault(); if (phone.trim()) send({ phone, ...(name.trim() ? { name } : {}) }); }}>
          <p className="text-sm">{L("joinLoyalty")} <span className="text-muted">· {lo.rewardPoints} {L("points")} = {money(lo.rewardValue)}</span></p>
          <div className="flex gap-2">
            <input className="input h-11" type="tel" inputMode="tel" dir="ltr" placeholder={L("phonePh")} aria-label={L("phonePh")} value={phone} onChange={(e) => setPhone(e.target.value)} />
            <button className="btn-secondary h-11 shrink-0" disabled={busy || !phone.trim()}>{L("apply")}</button>
          </div>
          <input className="input h-11" placeholder={L("namePh")} aria-label={L("namePh")} value={name} onChange={(e) => setName(e.target.value)} />
        </form>
      ))}
      {err && <p role="alert" className="mt-3 rounded-lg bg-[#fde8e8] p-3 text-sm text-danger">{err}</p>}
    </div>
  );
}

function BillSheet({ lang, money, tab, canPay, token, r, onClose, onToast, onTab }: { lang: Lang; money: (v: number) => string; tab: GTab | null; canPay: boolean; token: string; r: GRestaurant; onClose: () => void; onToast: (s: string) => void; onTab: (t: GTab) => void }) {
  const L = (k: Key) => t(lang, k);
  const [mode, setMode] = useState<"full" | "split" | "custom">("full");
  const [people, setPeople] = useState(2);
  const [custom, setCustom] = useState("");
  const [tipPct, setTipPct] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const due = tab?.due ?? 0;
  const base = mode === "full" ? due : mode === "split" ? splitEven(due, people)[0] : Math.min(due, Math.round(parseFloat(custom.replace(",", ".") || "0") * 100) || 0);
  const tip = Math.round((base * tipPct) / 100);
  async function pay() {
    setBusy(true); setErr(null);
    const res = await fetch("/api/m/pay", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, amount: base, tip, label: mode === "split" ? `1 of ${people}` : mode === "custom" ? "Part payment" : "Whole bill" }) }).catch(() => null);
    const j = res ? await res.json().catch(() => ({})) : { error: "No connection." };
    if (!res?.ok) { setBusy(false); return setErr(j.error ?? "Couldn't start the payment."); }
    location.href = j.url;
  }
  return (
    <Sheet onClose={onClose} label={L("yourBill")}>
      <div className="flex items-center justify-between border-b border-border p-5"><h2 className="display-sm text-2xl">{L("yourBill")}</h2><button type="button" onClick={onClose} aria-label={L("close")} className="grid size-9 place-items-center rounded-full bg-surface text-lg">×</button></div>
      <div className="overflow-y-auto p-5">
        {!tab || tab.orders.length === 0 ? <p className="py-6 text-center text-muted">{L("noBill")}</p> : (
          <>
            <ol className="space-y-4">
              {tab.orders.map((o) => (
                <li key={o.id} className="rounded-xl bg-surface p-4">
                  <div className="flex items-center justify-between text-sm"><span className="font-semibold">{L("round")} #{o.number}</span><span className={o.status === "ready" ? "font-semibold text-success" : "text-muted"}>{L(`status_${o.status}` as Key)}</span></div>
                  {o.status !== "cancelled" && <div className="mt-2 flex gap-1" aria-hidden>{STEPS.map((s, i) => <span key={s} className={`h-1.5 flex-1 rounded-full ${STEPS.indexOf(o.status) >= i ? "bg-ink" : "bg-ink/10"}`} />)}</div>}
                  <ul className="mt-3 space-y-1 text-sm">
                    {o.items.map((i) => (
                      <li key={i.id} className={`flex justify-between gap-2 ${i.voided ? "text-muted line-through" : ""}`}>
                        <span>{i.qty} × {pick(lang, i.name, i.nameAr)}{i.mods.length > 0 && <span className="text-muted"> · {i.mods.map((m) => pick(lang, m.name, m.nameAr)).join(", ")}</span>}</span>
                        <span className="tabular-nums">{i.voided ? L("voided") : money(i.unitPrice * i.qty)}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
            <dl className="mt-5 space-y-1 text-sm">
              <div className="flex justify-between"><dt>{L("subtotal")}</dt><dd className="tabular-nums">{money(tab.totals.subtotal)}</dd></div>
              {tab.totals.discount > 0 && <div className="flex justify-between"><dt>{tab.offer || L("discount")}</dt><dd className="tabular-nums">−{money(tab.totals.discount)}</dd></div>}
              {tab.totals.service > 0 && <div className="flex justify-between"><dt>{L("service")} ({r.serviceBps / 100}%)</dt><dd className="tabular-nums">{money(tab.totals.service)}</dd></div>}
              {tab.totals.tax > 0 && <div className="flex justify-between"><dt>{L("tax")}</dt><dd className="tabular-nums">{money(tab.totals.tax)}</dd></div>}
              <div className="flex justify-between border-t border-border pt-2 text-base font-semibold"><dt>{L("total")}</dt><dd className="tabular-nums">{money(tab.totals.total)}</dd></div>
              {tab.paid > 0 && <div className="flex justify-between text-success"><dt>{L("paid")}</dt><dd className="tabular-nums">−{money(tab.paid)}</dd></div>}
              {tab.paid > 0 && <div className="flex justify-between font-semibold"><dt>{L("due")}</dt><dd className="tabular-nums">{money(due)}</dd></div>}
            </dl>

            {tab.status === "open" && <OffersBox lang={lang} money={money} tab={tab} token={token} r={r} onTab={onTab} />}
            {due > 0 && canPay && (
              <div className="mt-6 rounded-xl border border-border p-4">
                <p className="font-semibold">{L("payBill")}</p>
                <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
                  {(["full", "split", "custom"] as const).map((m) => <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className={`rounded-full px-2 py-2 font-medium ${mode === m ? "bg-ink text-white" : "bg-surface"}`}>{L(m === "full" ? "payFull" : m === "split" ? "paySplit" : "payCustom")}</button>)}
                </div>
                {mode === "split" && (
                  <div className="mt-3 flex items-center justify-between text-sm"><span>{L("myShare")} ({people} {L("people")})</span>
                    <div className="flex items-center rounded-full bg-surface"><button type="button" className="size-9" aria-label="−" onClick={() => setPeople(Math.max(2, people - 1))}>−</button><span className="w-6 text-center font-semibold">{people}</span><button type="button" className="size-9" aria-label="+" onClick={() => setPeople(Math.min(20, people + 1))}>+</button></div></div>
                )}
                {mode === "custom" && <input className="input mt-3" inputMode="decimal" placeholder="0.00" aria-label={L("payCustom")} value={custom} onChange={(e) => setCustom(e.target.value)} />}
                <p className="mb-2 mt-4 text-sm">{L("tip")}</p>
                <div className="grid grid-cols-4 gap-2 text-sm">{[0, 5, 10, 15].map((p) => <button key={p} type="button" aria-pressed={tipPct === p} onClick={() => setTipPct(p)} className={`rounded-full py-2 font-medium ${tipPct === p ? "bg-ink text-white" : "bg-surface"}`}>{p ? `${p}%` : L("noTip")}</button>)}</div>
                {err && <p role="alert" className="mt-3 rounded-lg bg-[#fde8e8] p-3 text-sm text-danger">{err}</p>}
                <button type="button" disabled={busy || base <= 0} onClick={pay} className="mt-4 flex h-14 w-full items-center justify-between rounded-full px-5 font-semibold disabled:opacity-50" style={{ background: "var(--brand)", color: "var(--on-brand)" }}>
                  <span>{L("pay")}</span><span>{money(base + tip)}</span>
                </button>
              </div>
            )}
            {due > 0 && !canPay && <p className="mt-5 rounded-lg bg-surface p-3 text-sm text-muted">{L("payWaiter")}</p>}
            {due > 0 && (
              <button type="button" className="btn-secondary mt-3 w-full" onClick={async () => { await fetch("/api/m/request", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, kind: "bill" }) }); onToast(L("waiterComing")); }}>{L("askBill")}</button>
            )}
            {tab.status !== "open" && <a href={`/receipt/${tab.id}?k=${tab.key}`} className="btn-secondary mt-3 w-full">{L("receipt")}</a>}
          </>
        )}
      </div>
    </Sheet>
  );
}
