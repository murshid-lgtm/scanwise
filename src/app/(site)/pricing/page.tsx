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
      <h1 className="display max-w-[16ch] text-5xl md:text-6xl">Pay for the codes you edit.</h1>
      <p className="mt-5 max-w-[50ch] text-lg text-muted">Scans are unlimited on every plan, static codes are always free, and nothing you&apos;ve printed stops working if you cancel.</p>
      <div className="mt-12"><PlanCards /></div>
      <div className="mt-20 max-w-3xl"><h2 className="display-sm text-2xl">Billing questions</h2><Faq items={BILLING_FAQ} /></div>
    </div>
  );
}
