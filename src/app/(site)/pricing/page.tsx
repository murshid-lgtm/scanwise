import { PlanCards } from "@/components/site/PlanCards";
import { Faq } from "@/components/site/Faq";

export const metadata = { title: "Pricing" };

const BILLING_FAQ: [string, string][] = [
  ["What counts as an editable code?", "Any code whose destination you can change later. Static codes are free and unlimited on every plan."],
  ["What happens to my codes if I cancel?", "They all keep working. Your plan runs to the end of the period you paid for, then your oldest editable codes up to the free limit stay editable and the rest become read-only — still scanning, just locked."],
  ["Can I switch plans?", "Yes. Upgrades start straight away and you're charged the difference for the rest of the period. Downgrades start at your next renewal."],
  ["Do scans cost extra?", "No. Scans are unlimited on every plan and nobody who scans ever sees an ad."],
  ["Refunds?", "Cancel any time and you won't be charged again. Accidental or duplicate charges are refunded in full."],
];

export default function Pricing() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-14">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-4xl font-extrabold tracking-tight">Simple pricing. Unlimited scans.</h1>
        <p className="mt-3 text-lg text-muted">Pay for the number of codes you want to keep editing. Everything else is included.</p>
      </div>
      <div className="mt-10"><PlanCards /></div>
      <div className="mx-auto mt-16 max-w-3xl"><h2 className="text-2xl font-extrabold">Billing questions</h2><Faq items={BILLING_FAQ} /></div>
    </div>
  );
}
