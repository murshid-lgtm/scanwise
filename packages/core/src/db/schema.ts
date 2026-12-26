import {
  pgTable, text, timestamp, integer, boolean, jsonb, uuid, bigserial, pgEnum, primaryKey, index, uniqueIndex, doublePrecision, date,
} from "drizzle-orm/pg-core";
import type { AdapterAccountType } from "next-auth/adapters";

export const planEnum = pgEnum("plan", ["free", "pro", "business", "agency"]);
export const qrTypeEnum = pgEnum("qr_type", ["url", "text", "wifi", "whatsapp", "email", "phone", "sms", "maps", "vcard", "menu"]);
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
}, (t) => [index("scan_code_at").on(t.codeId, t.at)]);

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
