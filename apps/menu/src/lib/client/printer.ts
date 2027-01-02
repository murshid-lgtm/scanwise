"use client";
/**
 * Receipt and kitchen printers over Web Serial (Chrome / Edge on computers and Android; not Safari).
 * Most USB thermal printers show up as a serial port; Bluetooth printers do once paired.
 * Prints plain ESC/POS text, so Arabic names are left out on these tickets (the browser print path keeps them).
 */
type Port = { open(o: { baudRate: number }): Promise<void>; writable: WritableStream<Uint8Array> | null; close(): Promise<void>; getInfo?(): unknown };
type Serial = { requestPort(): Promise<Port>; getPorts(): Promise<Port[]> };
const serial = () => (typeof navigator !== "undefined" ? (navigator as unknown as { serial?: Serial }).serial : undefined);

export const printerSupported = () => !!serial();
let port: Port | null = null;
let opening: Promise<Port | null> | null = null;

async function open(p: Port) {
  const baud = Number(localStorage.getItem("tw_printer_baud") || 9600);
  try { await p.open({ baudRate: baud }); } catch (e) { if (!String((e as Error).message).includes("already open")) throw e; }
  port = p;
  return p;
}
/** Asks the user to pick the printer once; the browser remembers it for this site. */
export async function connectPrinter() {
  const s = serial();
  if (!s) throw new Error("This browser can't talk to printers directly. Use Chrome or Edge, or print with the normal print dialog.");
  const p = await s.requestPort();
  localStorage.setItem("tw_printer", "1");
  return open(p);
}
/** The printer picked before, if it's still plugged in. */
export async function getPrinter() {
  if (port) return port;
  const s = serial();
  if (!s || !localStorage.getItem("tw_printer")) return null;
  opening ??= s.getPorts().then((ps) => (ps[0] ? open(ps[0]).catch(() => null) : null)).finally(() => { opening = null; });
  return opening;
}
export function forgetPrinter() { localStorage.removeItem("tw_printer"); port?.close().catch(() => {}); port = null; }

async function write(bytes: Uint8Array) {
  const p = await getPrinter();
  if (!p?.writable) throw new Error("No printer connected.");
  const w = p.writable.getWriter();
  try { await w.write(bytes); } finally { w.releaseLock(); }
}

const ESC = 0x1b, GS = 0x1d;
const ascii = (s: string) => s.normalize("NFKD").replace(/[^\x20-\x7e]/g, "").replace(/\s+/g, " ").trim();
class Doc {
  private b: number[] = [ESC, 0x40]; // reset
  constructor(public cols: number) {}
  raw(...n: number[]) { this.b.push(...n); return this; }
  text(s: string) { for (const ch of ascii(s)) this.b.push(ch.charCodeAt(0)); return this.raw(0x0a); }
  center(on = true) { return this.raw(ESC, 0x61, on ? 1 : 0); }
  bold(on = true) { return this.raw(ESC, 0x45, on ? 1 : 0); }
  big(on = true) { return this.raw(GS, 0x21, on ? 0x11 : 0); }
  line(ch = "-") { return this.text(ch.repeat(this.cols)); }
  row(l: string, r: string) { const a = ascii(l), b = ascii(r); const room = Math.max(1, this.cols - b.length - 1); return this.text(a.slice(0, room).padEnd(room) + " " + b); }
  wrap(s: string, indent = "") { const words = ascii(s).split(" "); let cur = indent; for (const w of words) { if ((cur + w).length > this.cols) { this.text(cur); cur = indent; } cur += (cur.trim() ? " " : "") + w; } if (cur.trim()) this.text(cur); return this; }
  cut() { return this.raw(0x0a, 0x0a, 0x0a, GS, 0x56, 0x42, 0x00); }
  bytes() { return new Uint8Array(this.b); }
}
export const colsFor = (paper: "80" | "58") => (paper === "58" ? 32 : 48);

export type TicketOrder = { number: number; where: string; createdAt: string; note: string | null; source: string; items: { name: string; qty: number; mods: string[]; note: string | null; voided: boolean }[] };
export async function printKitchenTicket(o: TicketOrder, paper: "80" | "58") {
  const d = new Doc(colsFor(paper)).center().big().bold().text(`#${o.number}`).big(false).text(o.where).bold(false)
    .text(new Date(o.createdAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })).center(false).line();
  for (const i of o.items.filter((x) => !x.voided)) {
    d.bold().big().text(`${i.qty} x ${i.name}`).big(false).bold(false);
    for (const m of i.mods) d.wrap(m, "   + ");
    if (i.note) d.bold().wrap(`!! ${i.note}`, "   ").bold(false);
  }
  if (o.note) d.line().bold().wrap(`NOTE: ${o.note}`).bold(false);
  await write(d.cut().bytes());
}

export type ReceiptData = { name: string; lines: string[]; items: { name: string; qty: number; total: number }[]; totals: [string, number][]; footer: string; invoice: string };
export async function printReceipt(r: ReceiptData, paper: "80" | "58", currency = "QAR") {
  const f = (n: number) => (n / 100).toFixed(2);
  const d = new Doc(colsFor(paper)).center().bold().big().text(r.name).big(false).bold(false);
  r.lines.forEach((l) => d.text(l));
  d.bold().text(r.invoice).bold(false).center(false).line();
  for (const i of r.items) d.row(`${i.qty} x ${i.name}`, f(i.total));
  d.line();
  r.totals.forEach(([l, v], idx) => { if (idx === r.totals.length - 1) d.bold(); d.row(l === "Total" ? `Total ${currency}` : l, f(v)); });
  d.bold(false).center().text("").text(r.footer);
  await write(d.cut().bytes());
}

/** Opens the cash drawer plugged into the printer (pin 2, then pin 5 for drawers wired the other way). */
export async function kickDrawer() {
  await write(new Uint8Array([ESC, 0x70, 0x00, 0x19, 0xfa, ESC, 0x70, 0x01, 0x19, 0xfa]));
}
