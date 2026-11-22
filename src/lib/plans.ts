export type PlanId = "free" | "pro" | "business" | "agency";
export const PLANS: Record<PlanId, { name: string; monthly: number; yearly: number; dynamic: number; blurb: string; features: string[] }> = {
  free: { name: "Free", monthly: 0, yearly: 0, dynamic: 3, blurb: "For trying it on one menu or flyer.", features: ["3 editable codes", "Unlimited static codes", "All designs, logo and frames", "Scan analytics (30 days)", "PNG and SVG downloads"] },
  pro: { name: "Starter", monthly: 7, yearly: 60, dynamic: 25, blurb: "For a small business with a few campaigns.", features: ["25 editable codes", "Full analytics history", "Everything in Free"] },
  business: { name: "Growth", monthly: 19, yearly: 180, dynamic: 100, blurb: "For shops and teams printing at scale.", features: ["100 editable codes", "Priority email support", "Everything in Starter"] },
  agency: { name: "Scale", monthly: 49, yearly: 468, dynamic: 1000, blurb: "For agencies running codes for clients.", features: ["1,000 editable codes", "Everything in Growth"] },
};
export const STATIC_CAP = 1000;
