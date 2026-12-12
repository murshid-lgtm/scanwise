// A compact, machine-readable invoice QR in the TLV + base64 layout GCC tax authorities use (seller, tax no., time, total, tax).
// Qatar adopted its e-invoicing law in May 2026 with no start date yet; this keeps receipts ready for it.
export function invoiceQr(o: { seller: string; taxNo?: string | null; at: Date; total: number; tax: number }) {
  const enc = new TextEncoder();
  const parts: [number, string][] = [[1, o.seller], [2, o.taxNo || "-"], [3, o.at.toISOString()], [4, (o.total / 100).toFixed(2)], [5, (o.tax / 100).toFixed(2)]];
  const bytes: number[] = [];
  for (const [tag, v] of parts) { const b = enc.encode(v); bytes.push(tag, b.length, ...b); }
  return btoa(String.fromCharCode(...bytes));
}
