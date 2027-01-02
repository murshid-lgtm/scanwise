import { menuUrl } from "@core/lib/apps";
import { eq } from "drizzle-orm";
import { after } from "next/server";
import { db, codes, scans, customDomains, users } from "@core/db";
import { trackingOf, withUtm, sendScanEvents } from "@/lib/tracking";
import { isPageType } from "@core/lib/qr/types";
import { pickDestination } from "@/lib/smart";
import { ownHosts } from "@/lib/domains";
import { redirectTarget, TYPES, mailtoLink, smsLink, type QrData } from "@core/lib/qr/types";
import { scanFromRequest } from "@/lib/scan";
import { BRAND } from "@core/lib/brand";

const esc = (v: unknown) => String(v ?? "").replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&#39;" })[c]!);
const NO_STORE = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer" };

function page(title: string, inner: string, status = 200) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title>
<style>*{box-sizing:border-box}body{margin:0;min-height:100dvh;display:grid;place-items:center;background:#f3f4f0;color:#18181b;font:16px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;padding:20px}
.c{background:#fff;border-radius:28px;padding:32px 28px;max-width:420px;width:100%;box-shadow:0 24px 60px -24px rgba(24,24,27,.3);text-align:center}
h1{font-size:24px;line-height:1.15;margin:0 0 8px;letter-spacing:-.01em}p{color:#5b5e57;margin:0 0 22px;white-space:pre-wrap;word-break:break-word}.t{color:#18181b;text-align:left;background:#f3f4f0;border-radius:16px;padding:16px}
a.b,button.b{display:block;width:100%;background:#c8f031;color:#18181b;border:0;border-radius:999px;padding:15px;font-weight:600;font-size:16px;text-decoration:none;cursor:pointer}
a.b:active,button.b:active{transform:scale(.98)}small{display:block;margin-top:20px;color:#5b5e57;font-size:12px}</style></head><body><main class="c">${inner}<small>Made with ${esc(BRAND.name)}</small></main></body></html>`;
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", ...NO_STORE } });
}

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [c] = /^[0-9A-Za-z]{6,16}$/.test(slug) ? await db.select().from(codes).where(eq(codes.slug, slug)) : [];
  if (!c || c.status === "deleted")
    return page("Code removed", `<h1>This code has been removed</h1><p>The owner deleted this QR code, so it doesn't lead anywhere any more.</p>`, 410);
  if (c.status === "paused")
    return page("Code inactive", `<h1>This code is switched off</h1><p>The owner has paused this QR code for now. Try again later.</p>`);

  // on a customer's own domain, only that customer's codes answer
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").toLowerCase().split(":")[0];
  if (host && !ownHosts().some((h) => h.split(":")[0] === host) && !/^(localhost|127\.0\.0\.1)$|\.vercel\.app$/.test(host)) {
    const [dom] = await db.select().from(customDomains).where(eq(customDomains.hostname, host));
    if (!dom || !dom.verified || dom.ownerId !== c.userId) return page("Not found", `<h1>Nothing here</h1><p>This link doesn't exist.</p>`, 404);
  }

  const scan = scanFromRequest(req);
  const ua = req.headers.get("user-agent") ?? "";
  const d = c.data as QrData;
  const [owner] = await db.select({ tracking: users.tracking }).from(users).where(eq(users.id, c.userId));
  const t = trackingOf(owner?.tracking);
  const log = (variant: string | null) => after(async () => {
    await db.insert(scans).values({ codeId: c.id, ...scan, variant }).catch(() => {});
    await sendScanEvents(t, c, scan, ua, variant).catch(() => {});
  });
  const go = (url: string) => new Response(null, { status: 302, headers: { Location: withUtm(url, c.name, t), ...NO_STORE } });

  // the campaign is over: the fallback page, or a short note
  if (c.expiresAt && c.expiresAt.getTime() <= Date.now()) {
    log("expired");
    if (c.expiredUrl) return go(c.expiredUrl);
    return page("Offer ended", `<h1>This offer has ended</h1><p>Thanks for scanning. This QR code was for a campaign that's now over.</p>`);
  }

  // pages we host (link in bio, business card, PDF, Google review)
  if (isPageType(c.type)) { log(null); return new Response(null, { status: 302, headers: { Location: `/p/${slug}`, ...NO_STORE } }); }

  let smart: { url: string; variant: string | null } | null = null;
  if (c.type === "url" && (c.rules.length || c.ab?.enabled)) smart = pickDestination(String(redirectTarget(c.type, d) ?? ""), c.rules, c.ab ?? null, scan);
  log(smart?.variant ?? null);
  if (smart?.url) return go(smart.url);

  if (c.type === "menu" && typeof d.path === "string" && d.path.startsWith("/m/"))
    // table codes belong to Tablewise: send the guest to that table's menu there
    return new Response(null, { status: 302, headers: { Location: `${menuUrl()}${d.path}`, ...NO_STORE } });
  const target = redirectTarget(c.type, d);
  if (target) return c.type === "url" ? go(target) : new Response(null, { status: 302, headers: { Location: target, ...NO_STORE } });

  switch (c.type) {
    case "text":
      return page(c.name, `<h1>${esc(c.name)}</h1><p class="t" id="t">${esc(d.text)}</p><button class="b" onclick="navigator.clipboard.writeText(document.getElementById('t').innerText).then(()=>this.textContent='Copied')">Copy text</button>`);
    case "phone":
      return page(c.name, `<h1>${esc(c.name)}</h1><p>${esc(d.phone)}</p><a class="b" href="tel:${esc(String(d.phone ?? "").replace(/[^\d+]/g, ""))}">Call now</a>`);
    case "sms":
      return page(c.name, `<h1>${esc(c.name)}</h1><p>${esc(d.message || d.phone)}</p><a class="b" href="${esc(smsLink(d))}">Send text message</a>`);
    case "email":
      return page(c.name, `<h1>${esc(c.name)}</h1><p>${esc(d.subject || d.to)}</p><a class="b" href="${esc(mailtoLink(d))}">Write email</a>`);
    case "vcard": {
      const who = [d.firstName, d.lastName].filter(Boolean).join(" ") || d.org;
      const sub = [d.title, d.firstName || d.lastName ? d.org : ""].filter(Boolean).join(" · ");
      return page(String(who), `<h1>${esc(who)}</h1><p>${esc(sub)}</p><a class="b" href="/r/${esc(slug)}/vcf">Save contact</a>`);
    }
    default:
      return page(TYPES[c.type].label, `<h1>${esc(c.name)}</h1>`);
  }
}
