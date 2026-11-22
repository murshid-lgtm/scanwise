import { PlanCards } from "@/components/site/PlanCards";
import { Faq } from "@/components/site/Faq";

export const metadata = { title: "Pricing" };

const BILLING_FAQ: [string, string][] = [
  ["If I stop paying, do my printed codes break?", "No. Every code keeps scanning. Editable codes above the free allowance are simply locked from edits until you upgrade again; we keep your oldest ones editable."],
  ["Is it per user or per code?", "Per editable code. There are no seat charges and static codes are always free."],
  ["Can I pay yearly?", "Yes, and it works out to more than two months free compared with paying monthly."],
  ["How do I cancel?", "From Plan & billing, in two clicks. You keep your plan until the end of the period you paid for."],
];

export default function Pricing() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-14">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-4xl font-extrabold tracking-tight">Pay for codes you edit. Scans are on us.</h1>
        <p className="mt-3 text-lg text-muted">Pay for the number of codes you want to keep editing. Everything else is included.</p>
      </div>
      <div className="mt-10"><PlanCards /></div>
      <div className="mx-auto mt-16 max-w-3xl"><h2 className="text-2xl font-extrabold">Billing questions</h2><Faq items={BILLING_FAQ} /></div>
    </div>
  );
}
