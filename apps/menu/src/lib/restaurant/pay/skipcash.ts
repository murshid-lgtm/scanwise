import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import type { PayProvider } from "./index";

/**
 * SkipCash (Qatar, QCB-regulated). Hosted payment page + webhook.
 * Env: SKIPCASH_CLIENT_ID, SKIPCASH_KEY_ID, SKIPCASH_KEY_SECRET, SKIPCASH_WEBHOOK_KEY, SKIPCASH_ENV=sandbox|live.
 * The signing scheme below follows SkipCash's merchant API (comma-joined "Field=value" pairs, HMAC-SHA256, base64).
 * Check it against the SkipCash sandbox before switching SKIPCASH_ENV to live.
 */
const base = () => (process.env.SKIPCASH_ENV === "live" ? "https://api.skipcash.app" : "https://skipcashtest.azurewebsites.net");
const hmac = (key: string, data: string) => createHmac("sha256", key).update(data).digest("base64");

const SIGNED = ["Uid", "KeyId", "Amount", "FirstName", "LastName", "Phone", "Email", "Street", "City", "State", "Country", "PostalCode", "TransactionId", "Custom1"] as const;
const WEBHOOK_SIGNED = ["PaymentId", "Amount", "StatusId", "TransactionId", "Custom1", "VisaId"] as const;
const join = (keys: readonly string[], o: Record<string, unknown>) => keys.filter((k) => o[k] !== undefined && o[k] !== null && o[k] !== "").map((k) => `${k}=${o[k]}`).join(",");

export const skipcashProvider: PayProvider = {
  id: "skipcash",
  label: "SkipCash",
  configured: () => !!(process.env.SKIPCASH_CLIENT_ID && process.env.SKIPCASH_KEY_ID && process.env.SKIPCASH_KEY_SECRET),
  async createCheckout({ payment, restaurant, returnUrl, customer }) {
    const [first, ...rest] = (customer?.name || "Guest").split(" ");
    const body: Record<string, string> = {
      Uid: payment.id,
      KeyId: process.env.SKIPCASH_KEY_ID!,
      Amount: ((payment.amount + payment.tip) / 100).toFixed(2),
      FirstName: first || "Guest",
      LastName: rest.join(" ") || restaurant.name.slice(0, 40),
      Phone: (customer?.phone || restaurant.phone || "").replace(/[^\d+]/g, "") || "+97400000000",
      Email: "guest@example.com",
      TransactionId: payment.id,
      Custom1: restaurant.id,
    };
    const res = await fetch(`${base()}/api/v1/payments`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: hmac(process.env.SKIPCASH_KEY_SECRET!, join(SIGNED, body)), "x-client-id": process.env.SKIPCASH_CLIENT_ID! },
      body: JSON.stringify({ ...body, ReturnUrl: returnUrl }),
    });
    const j = (await res.json().catch(() => null)) as { resultObj?: { id?: string; payUrl?: string } } | null;
    if (!res.ok || !j?.resultObj?.payUrl) throw new Error(`SkipCash didn't start the payment (HTTP ${res.status}).`);
    return { url: j.resultObj.payUrl, ref: j.resultObj.id ?? payment.id };
  },
  async parseWebhook(req, raw) {
    const key = process.env.SKIPCASH_WEBHOOK_KEY;
    if (!key) return null;
    const o = JSON.parse(raw) as Record<string, unknown>;
    const want = Buffer.from(hmac(key, join(WEBHOOK_SIGNED, o)));
    const got = Buffer.from(req.headers.get("authorization") ?? "");
    if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
    const status = Number(o.StatusId);
    // 2 = paid; 3 = cancelled, 4 = failed, 5 = rejected, 6 = refunded
    return { ref: String(o.TransactionId ?? ""), paid: status === 2, failed: [3, 4, 5].includes(status) };
  },
};
