import "server-only";
import { and, eq } from "drizzle-orm";
import { db, payments, type Payment, type Restaurant, type Tab } from "@core/db";
import { menuUrl } from "@core/lib/apps";
import { settleIfPaid } from "../ordering";
import { devProvider } from "./dev";
import { skipcashProvider } from "./skipcash";

export type Checkout = { url: string; ref: string };
export type WebhookResult = { ref: string; paid: boolean; failed: boolean } | null;
export interface PayProvider {
  id: string;
  label: string;
  /** true when the server has the keys it needs */
  configured(): boolean;
  createCheckout(o: { payment: Payment; tab: Tab; restaurant: Restaurant; returnUrl: string; customer?: { name?: string | null; phone?: string | null } }): Promise<Checkout>;
  parseWebhook(req: Request, raw: string): Promise<WebhookResult>;
}

export const PROVIDERS: PayProvider[] = [skipcashProvider, devProvider];
/** Shown in settings; not wired yet. */
export const PLANNED_PROVIDERS = [{ id: "sadad", label: "SADAD", note: "Needs SADAD merchant API credentials and docs; add it as another adapter in src/lib/restaurant/pay." }];

export function provider(id: string): PayProvider | null {
  const p = PROVIDERS.find((x) => x.id === id);
  return p && p.configured() ? p : null;
}
export const availableProviders = () => PROVIDERS.filter((p) => p.configured()).map((p) => ({ id: p.id, label: p.label }));

export const returnUrlFor = (paymentId: string) => `${menuUrl()}/pay/return/${paymentId}`;

/** Idempotent: marks a pending payment paid and closes the bill when nothing is left to pay. */
export async function markPaid(paymentId: string, ref?: string) {
  const [p] = await db.update(payments).set({ status: "succeeded", paidAt: new Date(), ...(ref ? { providerRef: ref } : {}) })
    .where(and(eq(payments.id, paymentId), eq(payments.status, "pending"))).returning();
  if (p) await settleIfPaid(p.tabId);
  return p ?? null;
}
export async function markFailed(paymentId: string) {
  await db.update(payments).set({ status: "failed" }).where(and(eq(payments.id, paymentId), eq(payments.status, "pending")));
}
