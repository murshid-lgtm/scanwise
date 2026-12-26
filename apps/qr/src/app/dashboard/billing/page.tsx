import { usage, planOf } from "@core/lib/codes";
import { requireWorkspace, can, workspaceLabel } from "@/lib/workspace";
import { billingEnabled } from "@core/lib/billing";
import { BillingClient } from "@/components/dash/BillingClient";
import { PageHeader } from "@core/components/PageHeader";
import { QrField } from "@/components/site/QrField";

export default async function Billing({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  const ws = await requireWorkspace();
  const u = ws.owner;
  const used = await usage(u.id);
  const plan = planOf(u);
  const { done } = await searchParams;
  const pct = Math.min(100, (used.dynamic / plan.dynamic) * 100);
  return (
    <div className="space-y-6">
      <PageHeader title="Plan & billing" subtitle="What you're on, what you've used, and what's next." />
      {done && <p role="status" className="rounded-lg bg-accent-soft p-4 text-sm">Thanks! Your plan updates as soon as the payment is confirmed, usually within a few seconds.</p>}
      <div className="grid gap-3 md:grid-cols-[1.3fr_1fr_1fr]">
        <div className="ink-sheen relative overflow-hidden rounded-xl p-6 text-white">
          <QrField corner="tr" seed={12} className="w-1/2 text-white/[.07]" />
          <p className="relative text-sm text-white/60">Current plan</p>
          <p className="display relative mt-1 text-5xl">{plan.name}</p>
          <p className="relative mt-2 text-sm text-white/60">{u.planPeriodEnd ? `${u.cancelAtPeriodEnd ? "Ends" : "Renews"} on ${u.planPeriodEnd.toLocaleDateString("en", { dateStyle: "medium" })}` : plan.monthly ? "" : "Free forever"}</p>
        </div>
        <div className="rounded-xl bg-white p-6 ring-1 ring-border">
          <p className="text-sm text-muted">Editable codes</p>
          <p className="display mt-1 text-4xl">{used.dynamic}<span className="text-muted/60"> / {plan.dynamic}</span></p>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface"><div className="h-full rounded-full bg-accent" style={{ width: `${Math.max(pct, 3)}%` }} /></div>
        </div>
        <div className="rounded-xl bg-white p-6 ring-1 ring-border">
          <p className="text-sm text-muted">Static codes</p>
          <p className="display mt-1 text-4xl">{used.static}</p>
          <p className="mt-3 text-sm text-muted">Unlimited on every plan</p>
        </div>
      </div>
      {!can.billing(ws.role) ? <p className="rounded-lg bg-surface p-4 text-sm text-muted">You&apos;re working in {workspaceLabel(u)}. Only its owner ({u.email}) can change the plan.</p> : <BillingClient current={u.plan} enabled={billingEnabled} hasCustomer={!!u.stripeCustomerId} email={u.email}
        devSwitch={!billingEnabled && process.env.ALLOW_DEV_LOGIN === "true" && process.env.NODE_ENV !== "production"} />}
    </div>
  );
}
