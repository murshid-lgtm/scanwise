import { requireUser, usage, planOf } from "@/lib/codes";
import { billingEnabled } from "@/lib/billing";
import { BillingClient } from "@/components/dash/BillingClient";

export default async function Billing({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  const u = await requireUser();
  const used = await usage(u.id);
  const plan = planOf(u);
  const { done } = await searchParams;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Plan & billing</h1>
      {done && <p role="status" className="rounded-md bg-[#e8f6ee] p-3 text-sm text-success">Thanks! Your plan updates as soon as the payment is confirmed (usually a few seconds).</p>}
      <div className="card flex flex-wrap items-center gap-6 p-5">
        <div><p className="text-xs font-semibold text-muted">Current plan</p><p className="text-xl font-extrabold">{plan.name}</p></div>
        <div><p className="text-xs font-semibold text-muted">Editable codes</p><p className="text-xl font-extrabold">{used.dynamic} / {plan.dynamic}</p></div>
        <div><p className="text-xs font-semibold text-muted">Static codes</p><p className="text-xl font-extrabold">{used.static}</p></div>
        {u.planPeriodEnd && <div><p className="text-xs font-semibold text-muted">{u.cancelAtPeriodEnd ? "Ends on" : "Renews on"}</p><p className="text-xl font-extrabold">{u.planPeriodEnd.toLocaleDateString("en", { dateStyle: "medium" })}</p></div>}
      </div>
      <BillingClient current={u.plan} enabled={billingEnabled} hasCustomer={!!u.stripeCustomerId}
        devSwitch={!billingEnabled && process.env.ALLOW_DEV_LOGIN === "true" && process.env.NODE_ENV !== "production"} />
    </div>
  );
}
