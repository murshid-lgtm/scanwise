import "server-only";
import { randomBytes } from "crypto";
import { and, asc, count, eq, ne, desc } from "drizzle-orm";
import { z } from "zod";
import { db, codes, users, type Code } from "@core/db";
import { auth } from "@core/auth";
import { redirect } from "next/navigation";
import { QR_TYPES, TYPES, validate, normaliseUrl, bioLinks, type QrType, type QrData } from "@core/lib/qr/types";
import { PATTERNS, CORNERS, FRAMES, checkDesign, DEFAULT_DESIGN, type Design } from "@core/lib/qr/render";
import { PLANS, STATIC_CAP, type PlanId } from "@core/lib/plans";

export async function currentUser() {
  const s = await auth();
  if (!s?.user?.id) return null;
  const [u] = await db.select().from(users).where(eq(users.id, s.user.id));
  return u ?? null;
}
export async function requireUser() {
  const u = await currentUser();
  if (!u) redirect("/login");
  return u;
}

const B62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
/** 10 base62 chars ≈ 59 bits: unguessable, and slugs are never reused. */
export function newSlug() {
  const b = randomBytes(10);
  return Array.from(b, (x) => B62[x % 62]).join("");
}

export function appUrl() {
  return (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
}
/** Printed link for a code. A verified custom domain (go.brand.com/AbC123) wins over the default. */
export function shortUrl(slug: string, customHost?: string | null) {
  if (customHost) return `https://${customHost}/${slug}`;
  const host = process.env.NEXT_PUBLIC_SHORT_HOST;
  return host ? `https://${host}/${slug}` : `${appUrl()}/r/${slug}`;
}

const PRIVATE_HOST = [/^localhost$/i, /\.local$/i, /\.internal$/i, /^127\./, /^10\./, /^192\.168\./, /^172\.(1[6-9]|2\d|3[01])\./, /^169\.254\./, /^0\./, /^\[?::1\]?$/, /^\[?f[cd]/i, /^\[?fe80/i];

/** Destination rules: http(s) only, no private/local addresses, no links back to our own short links. */
export function checkDestination(url: string): string | null {
  const n = normaliseUrl(url);
  if (!n) return "Use a web address starting with http:// or https://.";
  const host = new URL(n).hostname.toLowerCase();
  if (PRIVATE_HOST.some((r) => r.test(host)) || !host.includes(".")) return "Local and private network addresses can't be used.";
  const own = [new URL(appUrl()).hostname, process.env.NEXT_PUBLIC_SHORT_HOST].filter(Boolean).map((h) => h!.toLowerCase());
  if (own.includes(host)) return "A code can't point at another short link from this service.";
  return null;
}

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);
export const designSchema = z.object({
  fg: hex, fg2: hex.optional().or(z.literal("")), gradientAngle: z.number().min(0).max(360).optional(),
  bg: hex, transparent: z.boolean().optional(),
  pattern: z.enum(PATTERNS), corner: z.enum(CORNERS), eyeColor: hex.optional().or(z.literal("")),
  frame: z.enum(FRAMES), frameText: z.string().max(24).optional(), frameColor: hex.optional().or(z.literal("")),
  logo: z.string().max(400_000).regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/).optional().or(z.literal("")),
  logoSize: z.number().min(0.12).max(0.24).optional(),
});

export const codeInput = z.object({
  name: z.string().trim().min(1, "Give the code a name.").max(80),
  type: z.enum(QR_TYPES),
  dynamic: z.boolean(),
  data: z.record(z.string(), z.union([z.string().max(2000), z.boolean()])),
  design: designSchema,
  /** PDF codes: the file as a data URL (checked and stored apart from the code) */
  file: z.object({ name: z.string().max(200), data: z.string().max(4_300_000) }).optional(),
});

export function cleanDesign(d: z.infer<typeof designSchema>): Design {
  const out: Design = { ...DEFAULT_DESIGN, ...d } as Design;
  for (const k of ["fg2", "eyeColor", "frameColor", "logo"] as const) if (!out[k]) delete out[k];
  return out;
}

/** Validates content + design + destination. Returns an error string or null. */
export function checkCode(type: QrType, dynamic: boolean, data: QrData, design: Design): string | null {
  const v = validate(type, data);
  if (v) return v;
  if (dynamic && !TYPES[type].canBeDynamic) return `${TYPES[type].label} codes can only be static.`;
  if (!dynamic && TYPES[type].page) return `${TYPES[type].label} codes are always editable: they open a page we host.`;
  const urls = type === "url" ? [String(data.url ?? "")] : type === "review" ? [String(data.googleUrl ?? "")]
    : type === "bio" ? bioLinks(data).map((l) => l.url ?? "") : type === "card" ? [data.website, data.linkedin].filter(Boolean).map(String) : [];
  for (const u of urls) {
    const d = checkDestination(u);
    if (d) return d;
  }
  const c = checkDesign(design);
  if (!c.ok) return c.message!;
  return null;
}

export async function usage(userId: string) {
  const rows = await db.select({ dynamic: codes.dynamic, n: count() }).from(codes)
    .where(and(eq(codes.userId, userId), ne(codes.status, "deleted"), ne(codes.type, "menu"))).groupBy(codes.dynamic);
  return { dynamic: rows.find((r) => r.dynamic)?.n ?? 0, static: rows.find((r) => !r.dynamic)?.n ?? 0 };
}

export function planOf(u: { plan: PlanId }) {
  return PLANS[u.plan] ?? PLANS.free;
}

export async function limitError(u: { id: string; plan: PlanId }, dynamic: boolean): Promise<string | null> {
  const used = await usage(u.id);
  if (dynamic && used.dynamic >= planOf(u).dynamic)
    return `Your ${planOf(u).name} plan includes ${planOf(u).dynamic} editable codes and you've used them all. Upgrade, or make this one static.`;
  if (!dynamic && used.static >= STATIC_CAP) return `You can keep up to ${STATIC_CAP} static codes. Delete some to add more.`;
  return null;
}

export async function getOwnedCode(userId: string, id: string): Promise<Code | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [c] = await db.select().from(codes).where(and(eq(codes.id, id), eq(codes.userId, userId), ne(codes.status, "deleted")));
  return c ?? null;
}

/** After a plan change: the oldest N dynamic codes stay editable, the rest become read-only (they keep redirecting). */
export async function applyPlanLimits(userId: string, plan: PlanId) {
  const limit = PLANS[plan].dynamic;
  const list = await db.select({ id: codes.id }).from(codes)
    .where(and(eq(codes.userId, userId), eq(codes.dynamic, true), ne(codes.status, "deleted"), ne(codes.type, "menu"))).orderBy(asc(codes.createdAt));
  for (let i = 0; i < list.length; i++) await db.update(codes).set({ readOnly: i >= limit }).where(eq(codes.id, list[i].id));
}

export async function listCodes(userId: string) {
  return db.select().from(codes).where(and(eq(codes.userId, userId), ne(codes.status, "deleted"))).orderBy(desc(codes.createdAt));
}
