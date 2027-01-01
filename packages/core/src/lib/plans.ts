/**
 * All plan prices are in Qatari riyals (QAR). Paying yearly gives at least 2 months free: the monthly price
 * of 10 months spread over 12, rounded down to a whole riyal (59 → 49 a month, 588 a year).
 */
export const CURRENCY = "QAR";
export const YEARLY_LABEL = "Yearly, 2 months free";
const yearly = (monthly: number) => Math.floor((monthly * 10) / 12) * 12;
/** "QAR 59" / "QAR 47.20" */
export const qar = (v: number) => `QAR ${v % 1 ? v.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : v.toLocaleString("en")}`;

export type PlanId = "free" | "pro" | "business" | "agency";
export const PLAN_IDS: PlanId[] = ["free", "pro", "business", "agency"];
export const PLANS: Record<PlanId, { name: string; monthly: number; yearly: number; dynamic: number; seats: number; domains: number; ab: boolean; blurb: string; features: string[] }> = {
  free: { name: "Free", monthly: 0, yearly: 0, dynamic: 3, seats: 1, domains: 0, ab: false, blurb: "For trying it on one menu or flyer.", features: ["3 editable codes", "Unlimited static codes", "All designs, logo and frames", "Scan analytics (30 days)", "PNG and SVG downloads"] },
  pro: { name: "Starter", monthly: 59, yearly: yearly(59), dynamic: 25, seats: 1, domains: 0, ab: false, blurb: "For a small business with a few campaigns.", features: ["25 editable codes", "Full analytics history", "Smart links: by device, country and time", "Bulk create from a spreadsheet"] },
  business: { name: "Growth", monthly: 129, yearly: yearly(129), dynamic: 100, seats: 5, domains: 1, ab: true, blurb: "For shops and teams printing at scale.", features: ["100 editable codes", "A/B tests on links", "Team of up to 5", "Your own short domain", "Everything in Starter"] },
  agency: { name: "Scale", monthly: 199, yearly: yearly(199), dynamic: 1000, seats: 1000, domains: 5, ab: true, blurb: "For agencies running codes for clients.", features: ["1,000 editable codes", "Unlimited team members", "Up to 5 short domains", "Priority support", "Everything in Growth"] },
};
export const STATIC_CAP = 1000;

/* Tablewise (restaurant menu) plans — billed separately from Scanwise. Every Tablewise account also has ScanWise Free. */
export type MenuPlanId = "free" | "starter" | "pro" | "group";
export const MENU_PLAN_IDS: MenuPlanId[] = ["free", "starter", "pro", "group"];
export const MENU_PLANS: Record<MenuPlanId, { name: string; monthly: number; yearly: number; restaurants: number; tables: number; blurb: string; features: string[] }> = {
  free: { name: "Free", monthly: 0, yearly: 0, restaurants: 1, tables: 6, blurb: "Try table ordering in one small place.", features: ["1 restaurant, 6 tables", "Arabic and English QR menu", "Guest ordering and kitchen screen", "POS, bills and day close", "ScanWise Free included"] },
  starter: { name: "Starter", monthly: 99, yearly: yearly(99), restaurants: 1, tables: 30, blurb: "For a café or a single restaurant.", features: ["1 restaurant, 30 tables", "Pay at the table and online ordering", "Loyalty points, promo codes, happy hour", "Stock, recipes and food cost", "ScanWise Free included"] },
  pro: { name: "Growth", monthly: 199, yearly: yearly(199), restaurants: 3, tables: 100, blurb: "For busy places and growing brands.", features: ["3 restaurants, 100 tables each", "Table reservations", "Smart insights and menu suggestions", "Shared menu across branches", "Everything in Starter"] },
  group: { name: "Scale", monthly: 299, yearly: yearly(299), restaurants: 20, tables: 1000, blurb: "For restaurant groups and franchises.", features: ["Up to 20 restaurants", "Group reports across every branch", "Xero / QuickBooks export", "Priority support and help setting up", "Everything in Growth"] },
};
export const menuPlanOf = (u: { menuPlan?: string | null }) => MENU_PLANS[(u.menuPlan as MenuPlanId) in MENU_PLANS ? (u.menuPlan as MenuPlanId) : "free"];
