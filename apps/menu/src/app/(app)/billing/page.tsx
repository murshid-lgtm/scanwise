import { count, eq } from "drizzle-orm";
import { db, restaurants } from "@core/db";
import { requireUser } from "@core/lib/codes";
import { billingEnabled } from "@core/lib/billing";
import { menuPlanOf, type MenuPlanId } from "@core/lib/plans";
import { MENU_BRAND, BRAND } from "@core/lib/brand";
import { qrUrl } from "@core/lib/apps";
import { PageHeader } from "@core/components/PageHeader";
import { MenuBilling } from "@/components/shell/MenuBilling";

export const metadata = { title: "Plan & billing" };

export default async function Billing({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  const u = await requireUser();
  const plan = menuPlanOf(u);
  const { done } = await searchParams;
  const [{ n }] = await db.select({ n: count() }).from(restaurants).where(eq(restaurants.ownerId, u.id));
  return (
    <div className="space-y-6">
      <PageHeader title="Plan & billing" subtitle={`Your ${MENU_BRAND.name} plan. ${BRAND.name} QR codes are billed separately.`} />
      {done && <p role="status" className="rounded-lg bg-accent-soft p-4 text-sm">Thanks! Your plan updates as soon as the payment is confirmed.</p>}
      <div className="grid gap-3 md:grid-cols-[1.3fr_1fr_1fr]">
        <div className="ink-sheen rounded-xl p-6 text-white">
          <p className="text-sm text-white/60">Current plan</p>
          <p className="display mt-1 text-5xl">{plan.name}</p>
          <p className="mt-2 text-sm text-white/60">{u.menuPlanPeriodEnd ? `${u.menuCancelAtPeriodEnd ? "Ends" : "Renews"} on ${u.menuPlanPeriodEnd.toLocaleDateString("en", { dateStyle: "medium" })}` : plan.monthly ? "" : "Free forever"}</p>
        </div>
        <div className="rounded-xl bg-white p-6 ring-1 ring-border"><p className="text-sm text-muted">Restaurants</p><p className="display mt-1 text-4xl">{n}<span className="text-muted/60"> / {plan.restaurants}</span></p></div>
        <div className="rounded-xl bg-white p-6 ring-1 ring-border"><p className="text-sm text-muted">Tables per restaurant</p><p className="display mt-1 text-4xl">{plan.tables}</p><p className="mt-2 text-sm text-muted">Table QR codes don&apos;t use your <a className="underline" href={`${qrUrl()}/dashboard/billing`}>{BRAND.name} code limit</a>.</p></div>
      </div>
      <MenuBilling current={(u.menuPlan as MenuPlanId) ?? "free"} enabled={billingEnabled} hasCustomer={!!u.stripeCustomerId} email={u.email}
        devSwitch={!billingEnabled && process.env.ALLOW_DEV_LOGIN === "true" && process.env.NODE_ENV !== "production"} />
    </div>
  );
}
