export type PlanId = "free" | "pro" | "business" | "agency";
export const PLANS: Record<PlanId, { name: string; monthly: number; yearly: number; dynamic: number; restaurants: number; tables: number; blurb: string; features: string[] }> = {
  free: { name: "Free", monthly: 0, yearly: 0, dynamic: 3, restaurants: 1, tables: 6, blurb: "For trying it on one menu or flyer.", features: ["3 editable codes", "1 restaurant, 6 ordering tables", "Unlimited static codes", "All designs, logo and frames", "Scan analytics (30 days)", "PNG and SVG downloads"] },
  pro: { name: "Starter", monthly: 7, yearly: 60, dynamic: 25, restaurants: 1, tables: 30, blurb: "For a small business with a few campaigns.", features: ["25 editable codes", "1 restaurant, 30 tables, POS and accounting", "Full analytics history", "Everything in Free"] },
  business: { name: "Growth", monthly: 19, yearly: 180, dynamic: 100, restaurants: 3, tables: 100, blurb: "For shops and teams printing at scale.", features: ["100 editable codes", "3 restaurants, 100 tables each", "Priority email support", "Everything in Starter"] },
  agency: { name: "Scale", monthly: 49, yearly: 468, dynamic: 1000, restaurants: 20, tables: 1000, blurb: "For agencies running codes for clients.", features: ["1,000 editable codes", "20 restaurants", "Everything in Growth"] },
};
export const STATIC_CAP = 1000;
