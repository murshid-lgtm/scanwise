import "server-only";
import Stripe from "stripe";
import { eq } from "drizzle-orm";
import { db, users, type User } from "@/db";
import { applyPlanLimits, appUrl } from "@/lib/codes";
import type { PlanId } from "@/lib/plans";

export const billingEnabled = !!process.env.STRIPE_SECRET_KEY;
const stripe = () => new Stripe(process.env.STRIPE_SECRET_KEY!);

const priceEnv = (plan: PlanId, interval: "monthly" | "yearly") => process.env[`STRIPE_PRICE_${plan.toUpperCase()}_${interval.toUpperCase()}`];
function planFromPrice(priceId: string): { plan: PlanId; interval: string } | null {
  for (const plan of ["pro", "business", "agency"] as PlanId[])
    for (const interval of ["monthly", "yearly"] as const) if (priceEnv(plan, interval) === priceId) return { plan, interval };
  return null;
}

export async function checkoutUrl(u: User, plan: PlanId, interval: "monthly" | "yearly") {
  const price = priceEnv(plan, interval);
  if (!price) throw new Error("That plan isn't set up for payment yet.");
  const s = stripe();
  let customer = u.stripeCustomerId;
  if (!customer) {
    customer = (await s.customers.create({ email: u.email ?? undefined, metadata: { userId: u.id } })).id;
    await db.update(users).set({ stripeCustomerId: customer }).where(eq(users.id, u.id));
  }
  const session = await s.checkout.sessions.create({
    mode: "subscription", customer, line_items: [{ price, quantity: 1 }],
    success_url: `${appUrl()}/dashboard/billing?done=1`, cancel_url: `${appUrl()}/dashboard/billing`,
    allow_promotion_codes: true, client_reference_id: u.id,
  });
  return session.url!;
}

export async function portalUrl(u: User) {
  if (!u.stripeCustomerId) throw new Error("No billing account yet.");
  return (await stripe().billingPortal.sessions.create({ customer: u.stripeCustomerId, return_url: `${appUrl()}/dashboard/billing` })).url;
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

export function constructEvent(body: string, sig: string) {
  return stripe().webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
}

export async function syncSubscription(sub: Stripe.Subscription) {
  const customer = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  const [u] = await db.select().from(users).where(eq(users.stripeCustomerId, customer));
  if (!u) return;
  const item = sub.items.data[0];
  const live = ["active", "trialing", "past_due"].includes(sub.status);
  const mapped = item ? planFromPrice(item.price.id) : null;
  const end = item?.current_period_end ? new Date(item.current_period_end * 1000) : null;
  if (live && mapped) await setPlan(u.id, mapped.plan, { planInterval: mapped.interval, planPeriodEnd: end, cancelAtPeriodEnd: sub.cancel_at_period_end });
  else await setPlan(u.id, "free", { planInterval: null, planPeriodEnd: null, cancelAtPeriodEnd: false });
}
