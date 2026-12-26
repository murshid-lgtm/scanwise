/** Plans are bought by message for now: no online payment. Requests go to this WhatsApp number. */
export const SALES_WHATSAPP = (process.env.NEXT_PUBLIC_SALES_WHATSAPP || "97430629499").replace(/\D/g, "");
export const SALES_WHATSAPP_DISPLAY = `+${SALES_WHATSAPP.slice(0, 3)} ${SALES_WHATSAPP.slice(3, 7)} ${SALES_WHATSAPP.slice(7)}`;

export function waLink(text: string) {
  return `https://wa.me/${SALES_WHATSAPP}?text=${encodeURIComponent(text)}`;
}

/** "Hello! I'd like the Tablewise Growth plan, paid yearly (QAR 1,990 a year). My account: …" */
export function planRequestLink(o: { app: "ScanWise" | "Tablewise"; plan: string; yearly: boolean; price: number; email?: string | null }) {
  const amount = `QAR ${o.price.toLocaleString("en")}`;
  return waLink(
    `Hello! I'd like the ${o.app} ${o.plan} plan, paid ${o.yearly ? `yearly (${amount} a year, 2 months free)` : `monthly (${amount} a month)`}.` +
    (o.email ? `\nMy account: ${o.email}` : "\nI haven't made an account yet."),
  );
}
