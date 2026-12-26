"use server";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, customDomains, codes } from "@core/db";
import { planOf } from "@core/lib/codes";
import { requireWorkspace, can } from "@/lib/workspace";
import { HOST_RE, cleanHost, dnsPointsHere, ownHosts, vercelDomain } from "@/lib/domains";

const back = (msg: { ok?: string; error?: string }): never => {
  revalidatePath("/dashboard/domains");
  redirect(`/dashboard/domains?${msg.error ? `error=${encodeURIComponent(msg.error)}` : `ok=${encodeURIComponent(msg.ok ?? "Saved.")}`}`);
};

export async function addDomainAction(fd: FormData) {
  const ws = await requireWorkspace();
  if (!can.manage(ws.role)) back({ error: "Only the owner or an admin can add domains." });
  const host = cleanHost(fd.get("hostname"));
  if (!HOST_RE.test(host) || host.split(".").length < 3) back({ error: "Use a subdomain you own, like go.yourbrand.com." });
  if (ownHosts().includes(host) || /(^|\.)(mellodeals\.com|vercel\.app)$/.test(host)) back({ error: "That domain can't be used." });
  const limit = planOf(ws.owner).domains;
  const mine = await db.select({ id: customDomains.id }).from(customDomains).where(eq(customDomains.ownerId, ws.owner.id));
  if (mine.length >= limit) back({ error: limit ? `Your plan includes ${limit} domain${limit > 1 ? "s" : ""}.` : "Custom domains are on the Growth and Scale plans." });
  const [taken] = await db.select({ id: customDomains.id }).from(customDomains).where(eq(customDomains.hostname, host));
  if (taken) back({ error: "That domain is already connected to an account." });
  await db.insert(customDomains).values({ ownerId: ws.owner.id, hostname: host });
  const v = await vercelDomain(host, "add");
  back(v === "ok" || v === "skipped" ? { ok: `${host} added. Now add the DNS record below, then press Check.` } : { error: `${host} added, but connecting it failed: ${v}` });
}

export async function checkDomainAction(id: string) {
  const ws = await requireWorkspace();
  const [d] = await db.select().from(customDomains).where(and(eq(customDomains.id, id), eq(customDomains.ownerId, ws.owner.id)));
  if (!d) back({ error: "Domain not found." });
  const ok = await dnsPointsHere(d.hostname);
  await db.update(customDomains).set({ verified: ok, checkedAt: new Date() }).where(eq(customDomains.id, d.id));
  back(ok ? { ok: `${d.hostname} is connected. Pick it on any link code's Smart link section.` } : { error: `${d.hostname} doesn't point to us yet. DNS changes can take up to an hour.` });
}

export async function removeDomainAction(id: string) {
  const ws = await requireWorkspace();
  if (!can.manage(ws.role)) back({ error: "Only the owner or an admin can remove domains." });
  const [d] = await db.select().from(customDomains).where(and(eq(customDomains.id, id), eq(customDomains.ownerId, ws.owner.id)));
  if (!d) back({ error: "Domain not found." });
  await db.update(codes).set({ domainId: null }).where(and(eq(codes.userId, ws.owner.id), eq(codes.domainId, d.id)));
  await db.delete(customDomains).where(eq(customDomains.id, d.id));
  await vercelDomain(d.hostname, "remove");
  back({ ok: `${d.hostname} removed. Its codes now use the default short link.` });
}
