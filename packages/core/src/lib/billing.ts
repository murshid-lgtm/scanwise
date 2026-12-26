import "server-only";
import Stripe from "stripe";
import { eq } from "drizzle-orm";
import { db, users, type User } from "@core/db";
import { applyPlanLimits } from "@core/lib/codes";
import { qrUrl, menuUrl } from "@core/lib/apps";
import type { PlanId, MenuPlanId } from "@core/lib/plans";

/** Scanwise and Tablewise are separate subscriptions on the same Stripe customer. */
export type Product = "qr" | "menu";

export const billingEnabled = !!process.env.STRIPE_SECRET_KEY;
const stripe = () => new Stripe(process.env.STRIPE_SECRET_KEY!);

const PAID: Record<Product, string[]> = { qr: ["pro", "business", "agency"], menu: ["starter", "pro", "group"] };
// STRIPE_PRICE_PRO_MONTHLY (Scanwise) · STRIPE_PRICE_MENU_STARTER_MONTHLY (Tablewise)
const priceEnv = (product: Product, plan: string, interval: "monthly" | "yearly") =>
  process.env[`STRIPE_PRICE_${product === "menu" ? "MENU_" : ""}${plan.toUpperCase()}_${interval.toUpperCase()}`];

function planFromPrice(priceId: string): { product: Product; plan: string; interval: string } | null {
  for (const product of ["qr", "menu"] as Product[])
    for (const plan of PAID[product])
      for (const interval of ["monthly", "yearly"] as const) if (priceEnv(product, plan, interval) === priceId) return { product, plan, interval };
  return null;
}

const returnTo = (product: Product) => (product === "menu" ? `${menuUrl()}/billing` : `${qrUrl()}/dashboard/billing`);

async function customerFor(u: User) {
  if (u.stripeCustomerId) return u.stripeCustomerId;
  const id = (await stripe().customers.create({ email: u.email ?? undefined, metadata: { userId: u.id } })).id;
  await db.update(users).set({ stripeCustomerId: id }).where(eq(users.id, u.id));
  return id;
}

export async function checkoutUrl(u: User, plan: string, interval: "monthly" | "yearly", product: Product = "qr") {
  const price = PAID[product].includes(plan) ? priceEnv(product, plan, interval) : undefined;
  if (!price) throw new Error("That plan isn't set up for payment yet.");
  const session = await stripe().checkout.sessions.create({
    mode: "subscription", customer: await customerFor(u), line_items: [{ price, quantity: 1 }],
    success_url: `${returnTo(product)}?done=1`, cancel_url: returnTo(product),
    allow_promotion_codes: true, client_reference_id: u.id, subscription_data: { metadata: { product } },
  });
  return session.url!;
}

export async function portalUrl(u: User, product: Product = "qr") {
  if (!u.stripeCustomerId) throw new Error("No billing account yet.");
  return (await stripe().billingPortal.sessions.create({ customer: u.stripeCustomerId, return_url: returnTo(product) })).url;
}

export async function cancelSubscriptionNow(u: User) {
  if (!billingEnabled || !u.stripeCustomerId) return;
  const subs = await stripe().subscriptions.list({ customer: u.stripeCustomerId, status: "active" });
  for (const sub of subs.data) await stripe().subscriptions.cancel(sub.id);
}

export async function setPlan(userId: string, plan: PlanId, extra: Partial<User> = {}) {
  await db.update(users).set({ plan, ...extra }).where(eq(users.id, userId));
  await applyPlanLimits(userId, plan);
}

/** Tablewise limits apply when adding restaurants or tables; nothing existing is removed on a downgrade. */
export async function setMenuPlan(userId: string, plan: MenuPlanId, extra: Partial<User> = {}) {
  await db.update(users).set({ menuPlan: plan, ...extra }).where(eq(users.id, userId));
}

export function constructEvent(body: string, sig: string) {
  return stripe().webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
}

/** One webhook (on Scanwise) keeps both products' plans in step with Stripe. */
export async function syncSubscription(sub: Stripe.Subscription) {
  const customer = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  const [u] = await db.select().from(users).where(eq(users.stripeCustomerId, customer));
  if (!u) return;
  const item = sub.items.data[0];
  const live = ["active", "trialing", "past_due"].includes(sub.status);
  const mapped = item ? planFromPrice(item.price.id) : null;
  const product: Product = mapped?.product ?? (sub.metadata?.product === "menu" ? "menu" : "qr");
  const end = item?.current_period_end ? new Date(item.current_period_end * 1000) : null;
  if (product === "menu") {
    if (live && mapped) await setMenuPlan(u.id, mapped.plan as MenuPlanId, { menuPlanInterval: mapped.interval, menuPlanPeriodEnd: end, menuCancelAtPeriodEnd: sub.cancel_at_period_end });
    else await setMenuPlan(u.id, "free", { menuPlanInterval: null, menuPlanPeriodEnd: null, menuCancelAtPeriodEnd: false });
    return;
  }
  if (live && mapped) await setPlan(u.id, mapped.plan as PlanId, { planInterval: mapped.interval, planPeriodEnd: end, cancelAtPeriodEnd: sub.cancel_at_period_end });
  else await setPlan(u.id, "free", { planInterval: null, planPeriodEnd: null, cancelAtPeriodEnd: false });
}
