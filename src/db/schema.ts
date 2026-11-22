import {
  pgTable, text, timestamp, integer, boolean, jsonb, uuid, bigserial, pgEnum, primaryKey, index,
} from "drizzle-orm/pg-core";
import type { AdapterAccountType } from "next-auth/adapters";

export const planEnum = pgEnum("plan", ["free", "pro", "business", "agency"]);
export const qrTypeEnum = pgEnum("qr_type", ["url", "text", "wifi", "whatsapp", "email", "phone", "sms", "maps", "vcard"]);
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
