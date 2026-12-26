import "server-only";
import { resolveCname, resolve4 } from "dns/promises";
import { and, eq } from "drizzle-orm";
import { db, customDomains } from "@core/db";

export const HOST_RE = /^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
export const cleanHost = (v: unknown) => String(v ?? "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/\.$/, "");

/** Our own hosts: anything else that reaches the app is a customer's short domain. */
export function ownHosts() {
  return [process.env.APP_URL, process.env.MENU_APP_URL, process.env.NEXT_PUBLIC_SHORT_HOST && `https://${process.env.NEXT_PUBLIC_SHORT_HOST}`]
    .filter(Boolean).map((u) => { try { return new URL(u!).host; } catch { return ""; } }).filter(Boolean);
}

export async function domainMap(ownerId: string) {
  const rows = await db.select().from(customDomains).where(and(eq(customDomains.ownerId, ownerId), eq(customDomains.verified, true)));
  return new Map(rows.map((d) => [d.id, d.hostname]));
}
export const verifiedDomains = (ownerId: string) => db.select().from(customDomains).where(and(eq(customDomains.ownerId, ownerId), eq(customDomains.verified, true)));

const VERCEL_IPS = ["76.76.21.21", "216.198.79.1", "64.29.17.1"];

/** True when the domain's DNS points at us (CNAME to Vercel, or Vercel's A records). */
export async function dnsPointsHere(host: string) {
  const cname = await resolveCname(host).catch(() => [] as string[]);
  if (cname.some((c) => /vercel-dns(-\d+)?\.com\.?$/i.test(c))) return true;
  const a = await resolve4(host).catch(() => [] as string[]);
  return a.length > 0 && a.every((ip) => VERCEL_IPS.includes(ip));
}

/**
 * Adds or removes the hostname on the ScanWise Vercel project so it gets an HTTPS certificate.
 * Needs VERCEL_TOKEN and VERCEL_PROJECT_ID (VERCEL_TEAM_ID for team projects); without them the
 * domain still works once it's added to the project by hand.
 */
export async function vercelDomain(host: string, action: "add" | "remove"): Promise<"ok" | "skipped" | string> {
  const token = process.env.VERCEL_TOKEN, project = process.env.VERCEL_PROJECT_ID;
  if (!token || !project) return "skipped";
  const team = process.env.VERCEL_TEAM_ID ? `?teamId=${process.env.VERCEL_TEAM_ID}` : "";
  const url = action === "add" ? `https://api.vercel.com/v10/projects/${project}/domains${team}` : `https://api.vercel.com/v9/projects/${project}/domains/${host}${team}`;
  const res = await fetch(url, { method: action === "add" ? "POST" : "DELETE", headers: { Authorization: `Bearer ${token}`, "content-type": "application/json" }, body: action === "add" ? JSON.stringify({ name: host }) : undefined }).catch(() => null);
  if (!res) return "Couldn't reach Vercel.";
  if (res.ok || res.status === 409 || (action === "remove" && res.status === 404)) return "ok";
  const j = await res.json().catch(() => ({}));
  return j?.error?.message ?? `Vercel said ${res.status}.`;
}
