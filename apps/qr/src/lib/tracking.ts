import "server-only";
import { createHash } from "crypto";
import type { TrackingSettings } from "@core/db";

export const TRACKING_DEFAULTS: TrackingSettings = { utm: false, utmSource: "qr", ga4Id: "", ga4Secret: "", metaPixelId: "", metaToken: "" };
export const trackingOf = (t: Partial<TrackingSettings> | null | undefined): TrackingSettings => ({ ...TRACKING_DEFAULTS, ...(t ?? {}) });

const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").slice(0, 60) || "qr";

/** Adds utm_source / utm_medium / utm_campaign to web links, without overwriting tags already there. */
export function withUtm(url: string, codeName: string, t: TrackingSettings) {
  if (!t.utm || !/^https?:\/\//i.test(url)) return url;
  try {
    const u = new URL(url);
    if (!u.searchParams.has("utm_source")) u.searchParams.set("utm_source", t.utmSource || "qr");
    if (!u.searchParams.has("utm_medium")) u.searchParams.set("utm_medium", "qr");
    if (!u.searchParams.has("utm_campaign")) u.searchParams.set("utm_campaign", slugify(codeName));
    return u.toString();
  } catch { return url; }
}

type Scan = { device: string; os: string | null; country: string | null; isBot: boolean };

/**
 * Tells Google Analytics 4 (Measurement Protocol) and Meta (Conversions API) about a scan, from the server,
 * so the redirect isn't slowed down by tracking scripts. Fails quietly: a scan must never break on tracking.
 */
export async function sendScanEvents(t: TrackingSettings, code: { id: string; name: string }, scan: Scan, ua: string, variant: string | null) {
  if (scan.isBot) return;
  const client = createHash("sha256").update(`${ua}|${code.id}|${new Date().toISOString().slice(0, 13)}`).digest("hex").slice(0, 32);
  const jobs: Promise<unknown>[] = [];
  if (t.ga4Id && t.ga4Secret)
    jobs.push(fetch(`https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(t.ga4Id)}&api_secret=${encodeURIComponent(t.ga4Secret)}`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ client_id: `${parseInt(client.slice(0, 8), 16)}.${parseInt(client.slice(8, 16), 16)}`, events: [{ name: "qr_scan", params: { code_name: code.name, code_id: code.id, device: scan.device, os: scan.os ?? "", country: scan.country ?? "", variant: variant ?? "main" } }] }),
    }));
  if (t.metaPixelId && t.metaToken)
    jobs.push(fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(t.metaPixelId)}/events?access_token=${encodeURIComponent(t.metaToken)}`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ data: [{ event_name: "QRScan", event_time: Math.floor(Date.now() / 1000), action_source: "physical_store", user_data: { client_user_agent: ua, external_id: [client] }, custom_data: { content_name: code.name, content_ids: [code.id] } }] }),
    }));
  await Promise.allSettled(jobs.map((j) => Promise.race([j, new Promise((r) => setTimeout(r, 2500))])));
}
