// Client-safe money helpers. Amounts are integer minor units (1 QAR = 100 dirhams).

export function fmt(minor: number, currency = "QAR", locale: "en" | "ar" = "en") {
  const v = (minor / 100).toFixed(2);
  return locale === "ar" ? `${v} ${currency === "QAR" ? "ر.ق" : currency}` : `${currency} ${Number(v).toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
export const amount = (minor: number) => (minor / 100).toFixed(2);

/** "12.5" / "12,50" / "QAR 12.50" → 1250. Returns null if not a valid non-negative amount. */
export function parseMoney(input: string | number | null | undefined): number | null {
  if (input === null || input === undefined) return null;
  const s = String(input).replace(/[^\d.,-]/g, "").replace(",", ".");
  if (!s || !/^\d+(\.\d{0,2})?$/.test(s)) return null;
  return Math.round(parseFloat(s) * 100);
}

export type Totals = { subtotal: number; discount: number; net: number; service: number; tax: number; total: number };

/** Service charge is on the amount after discount; tax (if any) on net + service. */
export function computeTotals(lines: { unitPrice: number; qty: number; voided?: boolean }[], o: { discount?: number; serviceBps: number; taxBps: number; serviceWaived?: boolean }): Totals {
  const subtotal = lines.filter((l) => !l.voided).reduce((a, l) => a + l.unitPrice * l.qty, 0);
  const discount = Math.min(subtotal, Math.max(0, o.discount ?? 0));
  const net = subtotal - discount;
  const service = o.serviceWaived ? 0 : Math.round((net * o.serviceBps) / 10000);
  const tax = Math.round(((net + service) * o.taxBps) / 10000);
  return { subtotal, discount, net, service, tax, total: net + service + tax };
}

/** Splits a total into n near-equal parts that add up exactly. */
export function splitEven(total: number, n: number): number[] {
  const base = Math.floor(total / n);
  const rest = total - base * n;
  return Array.from({ length: n }, (_, i) => base + (i < rest ? 1 : 0));
}

export const bpsToPct = (bps: number) => (bps / 100).toString();
export const pctToBps = (pct: string | number) => Math.round(parseFloat(String(pct || 0)) * 100);
