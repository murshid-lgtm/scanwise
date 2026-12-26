export type PlanId = "free" | "pro" | "business" | "agency";
export const PLANS: Record<PlanId, { name: string; monthly: number; yearly: number; dynamic: number; blurb: string; features: string[] }> = {
  free: { name: "Free", monthly: 0, yearly: 0, dynamic: 3, blurb: "For trying it on one menu or flyer.", features: ["3 editable codes", "Unlimited static codes", "All designs, logo and frames", "Scan analytics (30 days)", "PNG and SVG downloads"] },
  pro: { name: "Starter", monthly: 7, yearly: 60, dynamic: 25, blurb: "For a small business with a few campaigns.", features: ["25 editable codes", "Full analytics history", "Everything in Free"] },
  business: { name: "Growth", monthly: 19, yearly: 180, dynamic: 100, blurb: "For shops and teams printing at scale.", features: ["100 editable codes", "Priority email support", "Everything in Starter"] },
  agency: { name: "Scale", monthly: 49, yearly: 468, dynamic: 1000, blurb: "For agencies running codes for clients.", features: ["1,000 editable codes", "Everything in Growth"] },
};
export const STATIC_CAP = 1000;

/* Tablewise (restaurant menu) plans — billed separately from Scanwise. Prices in USD, per month. */
export type MenuPlanId = "free" | "starter" | "pro" | "group";
export const MENU_PLAN_IDS: MenuPlanId[] = ["free", "starter", "pro", "group"];
export const MENU_PLANS: Record<MenuPlanId, { name: string; monthly: number; yearly: number; restaurants: number; tables: number; blurb: string; features: string[] }> = {
  free: { name: "Free", monthly: 0, yearly: 0, restaurants: 1, tables: 6, blurb: "Try table ordering in one small place.", features: ["1 restaurant, 6 tables", "Arabic and English QR menu", "Guest ordering and kitchen screen", "POS, bills and day close"] },
  starter: { name: "Starter", monthly: 29, yearly: 290, restaurants: 1, tables: 30, blurb: "For a café or restaurant.", features: ["1 restaurant, 30 tables", "Pay at the table", "Stock, recipes and food cost", "Reports and Xero / QuickBooks export"] },
  pro: { name: "Pro", monthly: 59, yearly: 590, restaurants: 3, tables: 100, blurb: "For busy places and small groups.", features: ["3 restaurants, 100 tables each", "Everything in Starter", "Priority support"] },
  group: { name: "Group", monthly: 149, yearly: 1490, restaurants: 20, tables: 1000, blurb: "For restaurant groups.", features: ["20 restaurants", "Everything in Pro", "Help setting up"] },
};
export const menuPlanOf = (u: { menuPlan?: string | null }) => MENU_PLANS[(u.menuPlan as MenuPlanId) in MENU_PLANS ? (u.menuPlan as MenuPlanId) : "free"];
