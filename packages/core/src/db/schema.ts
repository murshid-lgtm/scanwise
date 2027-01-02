import {
  pgTable, text, timestamp, integer, boolean, jsonb, uuid, bigserial, pgEnum, primaryKey, index, uniqueIndex, doublePrecision, date,
} from "drizzle-orm/pg-core";
import type { AdapterAccountType } from "next-auth/adapters";

export const planEnum = pgEnum("plan", ["free", "pro", "business", "agency"]);
export const qrTypeEnum = pgEnum("qr_type", ["url", "text", "wifi", "whatsapp", "email", "phone", "sms", "maps", "vcard", "menu", "bio", "card", "pdf", "review"]);
export const statusEnum = pgEnum("code_status", ["active", "paused", "deleted"]);

export const users = pgTable("user", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: timestamp("emailVerified", { mode: "date" }),
  image: text("image"),
  plan: planEnum("plan").notNull().default("free"),
  planInterval: text("plan_interval"),
  planPeriodEnd: timestamp("plan_period_end", { withTimezone: true }),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
  stripeCustomerId: text("stripe_customer_id").unique(),
  // Tablewise has its own plan and subscription
  menuPlan: text("menu_plan").notNull().default("free"),
  menuPlanInterval: text("menu_plan_interval"),
  menuPlanPeriodEnd: timestamp("menu_plan_period_end", { withTimezone: true }),
  menuCancelAtPeriodEnd: boolean("menu_cancel_at_period_end").notNull().default(false),
  /** shown to people invited to this account's ScanWise workspace */
  workspaceName: text("workspace_name"),
  /** interface language for both apps: "en" or "ar" */
  locale: text("locale").notNull().default("en"),
  /** saved look applied to every new code */
  brandKit: jsonb("brand_kit").$type<Record<string, unknown> | null>(),
  /** GA4 / Meta server-side events and automatic UTM tags for this workspace */
  tracking: jsonb("tracking").$type<Partial<TrackingSettings>>().notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const accounts = pgTable("account", {
  userId: text("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: text("type").$type<AdapterAccountType>().notNull(),
  provider: text("provider").notNull(),
  providerAccountId: text("providerAccountId").notNull(),
  refresh_token: text("refresh_token"),
  access_token: text("access_token"),
  expires_at: integer("expires_at"),
  token_type: text("token_type"),
  scope: text("scope"),
  id_token: text("id_token"),
  session_state: text("session_state"),
}, (t) => [primaryKey({ columns: [t.provider, t.providerAccountId] })]);

export const sessions = pgTable("session", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: text("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

export const verificationTokens = pgTable("verificationToken", {
  identifier: text("identifier").notNull(),
  token: text("token").notNull(),
  expires: timestamp("expires", { mode: "date" }).notNull(),
}, (t) => [primaryKey({ columns: [t.identifier, t.token] })]);

export type TrackingSettings = { utm: boolean; utmSource: string; ga4Id: string; ga4Secret: string; metaPixelId: string; metaToken: string };

export type LinkRule =
  | { kind: "device"; value: "ios" | "android" | "desktop"; url: string }
  | { kind: "country"; value: string; url: string }
  | { kind: "time"; days: number[]; from: string; to: string; url: string }
  /** from a date and time (Qatar time, ISO) until another, optional */
  | { kind: "date"; from: string; to?: string; url: string };
export type AbTest = { enabled: boolean; variants: { label: string; url: string; weight: number }[] };

export const codes = pgTable("qr_code", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  type: qrTypeEnum("type").notNull(),
  dynamic: boolean("dynamic").notNull().default(true),
  slug: text("slug").unique(),
  data: jsonb("data").notNull().$type<Record<string, unknown>>(),
  design: jsonb("design").notNull().$type<Record<string, unknown>>(),
  status: statusEnum("status").notNull().default("active"),
  readOnly: boolean("read_only").notNull().default(false),
  /** set when the code was made in a bulk upload */
  batch: text("batch"),
  /** custom short domain the printed link uses (null = the default) */
  domainId: uuid("domain_id"),
  /** smart redirects for link codes: first matching rule wins, else A/B split, else data.url */
  rules: jsonb("rules").$type<LinkRule[]>().notNull().default([]),
  ab: jsonb("ab").$type<AbTest | null>(),
  createdBy: text("created_by"),
  /** after this moment the code stops working and shows expiredUrl (or a "campaign ended" page) */
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  expiredUrl: text("expired_url"),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("code_user_created").on(t.userId, t.createdAt), index("code_user_status").on(t.userId, t.status)]);

/** One row per scan. Deliberately no IP address column. */
export const scans = pgTable("scan", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  codeId: uuid("code_id").notNull().references(() => codes.id, { onDelete: "cascade" }),
  at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  device: text("device").notNull(),
  browser: text("browser"),
  os: text("os"),
  country: text("country"),
  isBot: boolean("is_bot").notNull().default(false),
  /** which rule or A/B variant sent this scan, e.g. "rule:ios", "ab:B" */
  variant: text("variant"),
}, (t) => [index("scan_code_at").on(t.codeId, t.at)]);

/** The file behind a PDF code, kept apart so code lists stay small. Base64, up to 3 MB. */
export const codeFiles = pgTable("code_file", {
  codeId: uuid("code_id").primaryKey().references(() => codes.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  mime: text("mime").notNull(),
  size: integer("size").notNull(),
  data: text("data").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Ratings left on a ScanWise review page (the unhappy ones stay private). */
export const pageFeedback = pgTable("page_feedback", {
  id: uuid("id").primaryKey().defaultRandom(),
  codeId: uuid("code_id").notNull().references(() => codes.id, { onDelete: "cascade" }),
  rating: integer("rating").notNull(),
  comment: text("comment"),
  contact: text("contact"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("pagefeedback_code").on(t.codeId, t.createdAt)]);

/** People invited to work in someone's ScanWise account. The account owner is the workspace. */
export const teamMembers = pgTable("team_member", {
  id: uuid("id").primaryKey().defaultRandom(),
  ownerId: text("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  email: text("email").notNull(),
  userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
  role: text("role").notNull().default("editor"),
  invitedAt: timestamp("invited_at", { withTimezone: true }).notNull().defaultNow(),
  joinedAt: timestamp("joined_at", { withTimezone: true }),
}, (t) => [uniqueIndex("team_owner_email").on(t.ownerId, t.email), index("team_user").on(t.userId)]);

/** A customer's own short domain, e.g. go.brand.com. */
export const customDomains = pgTable("custom_domain", {
  id: uuid("id").primaryKey().defaultRandom(),
  ownerId: text("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  hostname: text("hostname").notNull().unique(),
  verified: boolean("verified").notNull().default(false),
  checkedAt: timestamp("checked_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("domain_owner").on(t.ownerId)]);

export const webhookEvents = pgTable("webhook_event", {
  id: text("id").primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Code = typeof codes.$inferSelect;
export type User = typeof users.$inferSelect;


/* ───────────────────────── Restaurant: menu, ordering, billing, accounting ─────────────────────────
   Money is stored as integer minor units (dirhams: 1 QAR = 100). Quantities of stock are doubles. */

export const staffRoleEnum = pgEnum("staff_role", ["manager", "cashier", "waiter", "kitchen"]);
export const tabStatusEnum = pgEnum("tab_status", ["open", "closed", "void"]);
export const tabKindEnum = pgEnum("tab_kind", ["dine_in", "takeaway", "delivery"]);
export const orderStatusEnum = pgEnum("order_status", ["new", "preparing", "ready", "served", "cancelled"]);
export const payMethodEnum = pgEnum("pay_method", ["cash", "card", "online", "other"]);
export const payStatusEnum = pgEnum("pay_status", ["pending", "succeeded", "failed", "refunded"]);
export const stockReasonEnum = pgEnum("stock_reason", ["purchase", "sale", "void", "waste", "count", "adjust"]);

export type AccountCodes = { sales: string; service: string; tax: string; tips: string; discounts: string; cash: string; bank: string; card: string; online: string; receivable: string; expenses: Record<string, string> };

/** 1 point per QAR spent (pointsPerQar), rewardPoints buys rewardValue (minor units) off a bill. */
export type LoyaltySettings = { enabled: boolean; pointsPerQar: number; rewardPoints: number; rewardValue: number };
export type OnlineSettings = {
  ordering: boolean; pickup: boolean; delivery: boolean; deliveryFee: number; minOrder: number; prepMinutes: number;
  reservations: boolean; maxParty: number; openFrom: string; openTo: string;
};

export type DeliveryApp = "talabat" | "snoonu" | "keeta" | "other";
export type RestaurantExtras = {
  googleReviewUrl: string;
  feedback: boolean;
  /** WhatsApp Cloud API (automatic messages); without it staff send one-tap messages */
  waPhoneId: string; waToken: string;
  waBooking: boolean; waReady: boolean; waPoints: boolean;
  deliveryApps: Partial<Record<DeliveryApp, { on: boolean; commissionPct: number }>>;
  webhookSecret: string;
  paper: "80" | "58"; autoPrintKitchen: boolean; printLogo: boolean;
  staffLocale: "en" | "ar";
};

export const restaurants = pgTable("restaurant", {
  id: uuid("id").primaryKey().defaultRandom(),
  ownerId: text("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  nameAr: text("name_ar"),
  tagline: text("tagline"),
  taglineAr: text("tagline_ar"),
  logo: text("logo"),
  brandColor: text("brand_color").notNull().default("#c8f031"),
  address: text("address"),
  phone: text("phone"),
  crNumber: text("cr_number"),
  taxNumber: text("tax_number"),
  currency: text("currency").notNull().default("QAR"),
  timezone: text("timezone").notNull().default("Asia/Qatar"),
  /** basis points: 1000 = 10% */
  serviceBps: integer("service_bps").notNull().default(0),
  taxBps: integer("tax_bps").notNull().default(0),
  acceptingOrders: boolean("accepting_orders").notNull().default(true),
  guestPay: boolean("guest_pay").notNull().default(true),
  payProvider: text("pay_provider").notNull().default("none"),
  invoiceSeq: integer("invoice_seq").notNull().default(0),
  orderSeq: integer("order_seq").notNull().default(0),
  orderSeqDate: text("order_seq_date"),
  accountCodes: jsonb("account_codes").$type<Partial<AccountCodes>>().notNull().default({}),
  loyalty: jsonb("loyalty").$type<Partial<LoyaltySettings>>().notNull().default({}),
  online: jsonb("online").$type<Partial<OnlineSettings>>().notNull().default({}),
  /** branch that follows another restaurant's menu */
  menuSourceId: uuid("menu_source_id"),
  extras: jsonb("extras").$type<Partial<RestaurantExtras>>().notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("restaurant_owner").on(t.ownerId)]);

export const staff = pgTable("staff", {
  id: uuid("id").primaryKey().defaultRandom(),
  restaurantId: uuid("restaurant_id").notNull().references(() => restaurants.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  role: staffRoleEnum("role").notNull(),
  pinHash: text("pin_hash").notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("staff_restaurant").on(t.restaurantId)]);

export const diningTables = pgTable("dining_table", {
  id: uuid("id").primaryKey().defaultRandom(),
  restaurantId: uuid("restaurant_id").notNull().references(() => restaurants.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  area: text("area").notNull().default("Main"),
  seats: integer("seats").notNull().default(4),
  token: text("token").notNull().unique(),
  codeId: uuid("code_id").references(() => codes.id, { onDelete: "set null" }),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
}, (t) => [index("table_restaurant").on(t.restaurantId)]);

export const menuCategories = pgTable("menu_category", {
  id: uuid("id").primaryKey().defaultRandom(),
  restaurantId: uuid("restaurant_id").notNull().references(() => restaurants.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  nameAr: text("name_ar"),
  /** "HH:MM" local time; both empty = all day */
  availableFrom: text("available_from"),
  availableTo: text("available_to"),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
}, (t) => [index("category_restaurant").on(t.restaurantId)]);

export const menuItems = pgTable("menu_item", {
  id: uuid("id").primaryKey().defaultRandom(),
  restaurantId: uuid("restaurant_id").notNull().references(() => restaurants.id, { onDelete: "cascade" }),
  categoryId: uuid("category_id").notNull().references(() => menuCategories.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  nameAr: text("name_ar"),
  description: text("description"),
  descriptionAr: text("description_ar"),
  price: integer("price").notNull(),
  image: text("image"),
  tags: text("tags").array().notNull().default([]),
  calories: integer("calories"),
  soldOut: boolean("sold_out").notNull().default(false),
  featured: boolean("featured").notNull().default(false),
  active: boolean("active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  /** for branches: the item in the main restaurant this one copies */
  sourceItemId: uuid("source_item_id"),
}, (t) => [index("item_restaurant").on(t.restaurantId), index("item_category").on(t.categoryId)]);

export const modifierGroups = pgTable("modifier_group", {
  id: uuid("id").primaryKey().defaultRandom(),
  itemId: uuid("item_id").notNull().references(() => menuItems.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  nameAr: text("name_ar"),
  minSelect: integer("min_select").notNull().default(0),
  maxSelect: integer("max_select").notNull().default(1),
  sortOrder: integer("sort_order").notNull().default(0),
}, (t) => [index("modgroup_item").on(t.itemId)]);

export const modifierOptions = pgTable("modifier_option", {
  id: uuid("id").primaryKey().defaultRandom(),
  groupId: uuid("group_id").notNull().references(() => modifierGroups.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  nameAr: text("name_ar"),
  price: integer("price").notNull().default(0),
  sortOrder: integer("sort_order").notNull().default(0),
}, (t) => [index("modoption_group").on(t.groupId)]);

/** A tab: everything one table (or one takeaway customer) orders until it is paid and closed. */
export const tabs = pgTable("tab", {
  id: uuid("id").primaryKey().defaultRandom(),
  restaurantId: uuid("restaurant_id").notNull().references(() => restaurants.id, { onDelete: "cascade" }),
  tableId: uuid("table_id").references(() => diningTables.id, { onDelete: "set null" }),
  kind: tabKindEnum("kind").notNull().default("dine_in"),
  channel: text("channel").notNull().default("qr"),
  status: tabStatusEnum("status").notNull().default("open"),
  /** secret for the guest's own view of this tab (receipt link) */
  guestKey: text("guest_key").notNull(),
  customerName: text("customer_name"),
  customerPhone: text("customer_phone"),
  covers: integer("covers"),
  discount: integer("discount").notNull().default(0),
  discountReason: text("discount_reason"),
  serviceWaived: boolean("service_waived").notNull().default(false),
  // frozen at close
  subtotal: integer("subtotal"),
  serviceCharge: integer("service_charge"),
  tax: integer("tax"),
  total: integer("total"),
  invoiceNo: integer("invoice_no"),
  openedBy: uuid("opened_by").references(() => staff.id, { onDelete: "set null" }),
  closedBy: uuid("closed_by").references(() => staff.id, { onDelete: "set null" }),
  openedAt: timestamp("opened_at", { withTimezone: true }).notNull().defaultNow(),
  closedAt: timestamp("closed_at", { withTimezone: true }),
  closeId: uuid("close_id"),
  loyaltyPhone: text("loyalty_phone"),
  /** points being spent on this bill (taken when it closes) */
  rewardPoints: integer("reward_points").notNull().default(0),
  pointsEarned: integer("points_earned").notNull().default(0),
  promoId: uuid("promo_id"),
  deliveryAddress: text("delivery_address"),
  pickupAt: timestamp("pickup_at", { withTimezone: true }),
  deliveryApp: text("delivery_app"),
  externalRef: text("external_ref"),
}, (t) => [index("tab_restaurant_status").on(t.restaurantId, t.status), index("tab_table").on(t.tableId, t.status), index("tab_closed").on(t.restaurantId, t.closedAt)]);

/** One round sent to the kitchen. */
export const orders = pgTable("order", {
  id: uuid("id").primaryKey().defaultRandom(),
  restaurantId: uuid("restaurant_id").notNull().references(() => restaurants.id, { onDelete: "cascade" }),
  tabId: uuid("tab_id").notNull().references(() => tabs.id, { onDelete: "cascade" }),
  number: integer("number").notNull(),
  status: orderStatusEnum("status").notNull().default("new"),
  source: text("source").notNull().default("guest"),
  note: text("note"),
  staffId: uuid("staff_id").references(() => staff.id, { onDelete: "set null" }),
  /** set by an offline POS so a replayed order is only created once */
  clientKey: text("client_key").unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("order_restaurant_status").on(t.restaurantId, t.status), index("order_tab").on(t.tabId)]);

export type OrderMod = { group: string; name: string; nameAr?: string | null; price: number };
export const orderItems = pgTable("order_item", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  tabId: uuid("tab_id").notNull().references(() => tabs.id, { onDelete: "cascade" }),
  menuItemId: uuid("menu_item_id").references(() => menuItems.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  nameAr: text("name_ar"),
  /** price of one, modifiers included */
  unitPrice: integer("unit_price").notNull(),
  qty: integer("qty").notNull(),
  mods: jsonb("mods").$type<OrderMod[]>().notNull().default([]),
  note: text("note"),
  /** recipe cost of one at the time it was sold (minor units) */
  unitCost: integer("unit_cost").notNull().default(0),
  voided: boolean("voided").notNull().default(false),
  voidReason: text("void_reason"),
}, (t) => [index("orderitem_order").on(t.orderId), index("orderitem_tab").on(t.tabId)]);

export const payments = pgTable("payment", {
  id: uuid("id").primaryKey().defaultRandom(),
  restaurantId: uuid("restaurant_id").notNull().references(() => restaurants.id, { onDelete: "cascade" }),
  tabId: uuid("tab_id").notNull().references(() => tabs.id, { onDelete: "cascade" }),
  method: payMethodEnum("method").notNull(),
  provider: text("provider"),
  providerRef: text("provider_ref"),
  status: payStatusEnum("status").notNull().default("pending"),
  amount: integer("amount").notNull(),
  tip: integer("tip").notNull().default(0),
  label: text("label"),
  staffId: uuid("staff_id").references(() => staff.id, { onDelete: "set null" }),
  clientKey: text("client_key").unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  paidAt: timestamp("paid_at", { withTimezone: true }),
}, (t) => [index("payment_tab").on(t.tabId), index("payment_restaurant_paid").on(t.restaurantId, t.paidAt), uniqueIndex("payment_provider_ref").on(t.provider, t.providerRef)]);

export const serviceRequests = pgTable("service_request", {
  id: uuid("id").primaryKey().defaultRandom(),
  restaurantId: uuid("restaurant_id").notNull().references(() => restaurants.id, { onDelete: "cascade" }),
  tableId: uuid("table_id").references(() => diningTables.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  done: boolean("done").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("request_restaurant").on(t.restaurantId, t.done)]);

export const expenses = pgTable("expense", {
  id: uuid("id").primaryKey().defaultRandom(),
  restaurantId: uuid("restaurant_id").notNull().references(() => restaurants.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  category: text("category").notNull(),
  supplier: text("supplier"),
  description: text("description"),
  amount: integer("amount").notNull(),
  method: text("method").notNull().default("cash"),
  receipt: text("receipt"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("expense_restaurant_date").on(t.restaurantId, t.date)]);

export const inventoryItems = pgTable("inventory_item", {
  id: uuid("id").primaryKey().defaultRandom(),
  restaurantId: uuid("restaurant_id").notNull().references(() => restaurants.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  unit: text("unit").notNull(),
  /** cost of one unit, in QAR (fractional: e.g. 0.012 per gram) */
  unitCost: doublePrecision("unit_cost").notNull().default(0),
  onHand: doublePrecision("on_hand").notNull().default(0),
  reorderLevel: doublePrecision("reorder_level").notNull().default(0),
  active: boolean("active").notNull().default(true),
}, (t) => [index("inventory_restaurant").on(t.restaurantId)]);

export const recipeLines = pgTable("recipe_line", {
  id: uuid("id").primaryKey().defaultRandom(),
  menuItemId: uuid("menu_item_id").notNull().references(() => menuItems.id, { onDelete: "cascade" }),
  inventoryItemId: uuid("inventory_item_id").notNull().references(() => inventoryItems.id, { onDelete: "cascade" }),
  qty: doublePrecision("qty").notNull(),
}, (t) => [uniqueIndex("recipe_item_ingredient").on(t.menuItemId, t.inventoryItemId)]);

export const stockMoves = pgTable("stock_move", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  restaurantId: uuid("restaurant_id").notNull().references(() => restaurants.id, { onDelete: "cascade" }),
  inventoryItemId: uuid("inventory_item_id").notNull().references(() => inventoryItems.id, { onDelete: "cascade" }),
  qty: doublePrecision("qty").notNull(),
  reason: stockReasonEnum("reason").notNull(),
  /** value of the move in minor units (purchases: what was paid) */
  value: integer("value").notNull().default(0),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("stock_item_at").on(t.inventoryItemId, t.createdAt), index("stock_restaurant_at").on(t.restaurantId, t.createdAt)]);

export const loyaltyMembers = pgTable("loyalty_member", {
  id: uuid("id").primaryKey().defaultRandom(),
  restaurantId: uuid("restaurant_id").notNull().references(() => restaurants.id, { onDelete: "cascade" }),
  phone: text("phone").notNull(),
  name: text("name"),
  points: integer("points").notNull().default(0),
  visits: integer("visits").notNull().default(0),
  spent: integer("spent").notNull().default(0),
  lastVisit: timestamp("last_visit", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("loyalty_restaurant_phone").on(t.restaurantId, t.phone)]);

export const loyaltyTxns = pgTable("loyalty_txn", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  memberId: uuid("member_id").notNull().references(() => loyaltyMembers.id, { onDelete: "cascade" }),
  tabId: uuid("tab_id").references(() => tabs.id, { onDelete: "set null" }),
  points: integer("points").notNull(),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("loyaltytxn_member").on(t.memberId, t.createdAt)]);

export const promos = pgTable("promo", {
  id: uuid("id").primaryKey().defaultRandom(),
  restaurantId: uuid("restaurant_id").notNull().references(() => restaurants.id, { onDelete: "cascade" }),
  code: text("code").notNull(),
  kind: text("kind").notNull().default("pct"),
  /** pct: whole percent; amount: minor units */
  value: integer("value").notNull(),
  minSpend: integer("min_spend").notNull().default(0),
  maxUses: integer("max_uses"),
  uses: integer("uses").notNull().default(0),
  startsOn: date("starts_on"),
  endsOn: date("ends_on"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("promo_restaurant_code").on(t.restaurantId, t.code)]);

/** Happy hour: a percentage off chosen categories (or everything) on chosen days and hours. */
export const priceRules = pgTable("price_rule", {
  id: uuid("id").primaryKey().defaultRandom(),
  restaurantId: uuid("restaurant_id").notNull().references(() => restaurants.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  pctOff: integer("pct_off").notNull(),
  days: integer("days").array().notNull().default([0, 1, 2, 3, 4, 5, 6]),
  fromTime: text("from_time").notNull(),
  toTime: text("to_time").notNull(),
  categoryIds: uuid("category_ids").array().notNull().default([]),
  active: boolean("active").notNull().default(true),
}, (t) => [index("pricerule_restaurant").on(t.restaurantId)]);

export const reservations = pgTable("reservation", {
  id: uuid("id").primaryKey().defaultRandom(),
  restaurantId: uuid("restaurant_id").notNull().references(() => restaurants.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  partySize: integer("party_size").notNull(),
  at: timestamp("at", { withTimezone: true }).notNull(),
  note: text("note"),
  status: text("status").notNull().default("requested"),
  tableId: uuid("table_id").references(() => diningTables.id, { onDelete: "set null" }),
  guestKey: text("guest_key").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("reservation_restaurant_at").on(t.restaurantId, t.at)]);

/** After-meal rating from a guest. 4–5 stars are invited to review on Google. */
export const feedback = pgTable("feedback", {
  id: uuid("id").primaryKey().defaultRandom(),
  restaurantId: uuid("restaurant_id").notNull().references(() => restaurants.id, { onDelete: "cascade" }),
  tabId: uuid("tab_id").references(() => tabs.id, { onDelete: "set null" }),
  rating: integer("rating").notNull(),
  comment: text("comment"),
  name: text("name"),
  phone: text("phone"),
  toGoogle: boolean("to_google").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("feedback_restaurant_at").on(t.restaurantId, t.createdAt), uniqueIndex("feedback_tab").on(t.tabId)]);

/** Every WhatsApp message Tablewise sent or offered, for the owner's log. */
export const waMessages = pgTable("wa_message", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  restaurantId: uuid("restaurant_id").notNull().references(() => restaurants.id, { onDelete: "cascade" }),
  to: text("to").notNull(),
  kind: text("kind").notNull(),
  body: text("body").notNull(),
  status: text("status").notNull(),
  error: text("error"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("wamsg_restaurant_at").on(t.restaurantId, t.createdAt)]);

export type CloseTotals = {
  tabs: number; covers: number; gross: number; discounts: number; net: number; service: number; tax: number; total: number; tips: number;
  byMethod: Record<string, number>; voids: number; voidValue: number; cost: number; expenses: number;
};
/** End of day (Z report). Every tab closed since the previous one is stamped with this close. */
export const dailyCloses = pgTable("daily_close", {
  id: uuid("id").primaryKey().defaultRandom(),
  restaurantId: uuid("restaurant_id").notNull().references(() => restaurants.id, { onDelete: "cascade" }),
  number: integer("number").notNull(),
  businessDate: date("business_date").notNull(),
  fromAt: timestamp("from_at", { withTimezone: true }),
  toAt: timestamp("to_at", { withTimezone: true }).notNull().defaultNow(),
  totals: jsonb("totals").$type<CloseTotals>().notNull(),
  cashExpected: integer("cash_expected").notNull(),
  cashCounted: integer("cash_counted").notNull(),
  floatAmount: integer("float_amount").notNull().default(0),
  note: text("note"),
  closedBy: text("closed_by"),
}, (t) => [uniqueIndex("close_restaurant_number").on(t.restaurantId, t.number)]);

export type Restaurant = typeof restaurants.$inferSelect;
export type Staff = typeof staff.$inferSelect;
export type DiningTable = typeof diningTables.$inferSelect;
export type MenuCategory = typeof menuCategories.$inferSelect;
export type MenuItem = typeof menuItems.$inferSelect;
export type ModifierGroup = typeof modifierGroups.$inferSelect;
export type ModifierOption = typeof modifierOptions.$inferSelect;
export type Tab = typeof tabs.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type Expense = typeof expenses.$inferSelect;
export type InventoryItem = typeof inventoryItems.$inferSelect;
export type DailyClose = typeof dailyCloses.$inferSelect;
export type LoyaltyMember = typeof loyaltyMembers.$inferSelect;
export type Promo = typeof promos.$inferSelect;
export type PriceRule = typeof priceRules.$inferSelect;
export type Reservation = typeof reservations.$inferSelect;
export type TeamMember = typeof teamMembers.$inferSelect;
export type Feedback = typeof feedback.$inferSelect;
export type WaMessage = typeof waMessages.$inferSelect;
export type CustomDomain = typeof customDomains.$inferSelect;
