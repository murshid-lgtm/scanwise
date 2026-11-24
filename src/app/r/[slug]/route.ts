import { eq } from "drizzle-orm";
import { after } from "next/server";
import { db, codes, scans } from "@/db";
import { redirectTarget, TYPES, mailtoLink, smsLink, type QrData } from "@/lib/qr/types";
import { scanFromRequest } from "@/lib/scan";
import { BRAND } from "@/lib/brand";

const esc = (v: unknown) => String(v ?? "").replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&#39;" })[c]!);
const NO_STORE = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer" };

function page(title: string, inner: string, status = 200) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title>
<style>*{box-sizing:border-box}body{margin:0;min-height:100dvh;display:grid;place-items:center;background:#f3efe6;color:#151310;font:16px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;padding:24px}
.c{background:#fbf9f4;border-top:4px solid #151310;border-radius:4px;padding:28px;max-width:420px;width:100%;box-shadow:0 14px 28px -14px rgba(21,19,16,.4);text-align:center}
h1{font-size:22px;margin:0 0 6px}p{color:#575146;margin:0 0 20px;white-space:pre-wrap;word-break:break-word}.t{color:#151310;text-align:left;background:#f3efe6;border-radius:3px;padding:14px}
a.b,button.b{display:block;width:100%;background:#b8320d;color:#fff;border:0;border-radius:4px;padding:14px;font-weight:600;font-size:16px;text-decoration:none;cursor:pointer}
small{display:block;margin-top:18px;color:#575146;font-size:12px}</style></head><body><main class="c">${inner}<small>Made with ${esc(BRAND.name)}</small></main></body></html>`;
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", ...NO_STORE } });
}

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [c] = /^[0-9A-Za-z]{6,16}$/.test(slug) ? await db.select().from(codes).where(eq(codes.slug, slug)) : [];
  if (!c || c.status === "deleted")
    return page("Code removed", `<h1>This code has been removed</h1><p>The owner deleted this QR code, so it doesn't lead anywhere any more.</p>`, 410);
  if (c.status === "paused")
    return page("Code inactive", `<h1>This code is switched off</h1><p>The owner has paused this QR code for now. Try again later.</p>`);

  const scan = scanFromRequest(req);
  after(() => db.insert(scans).values({ codeId: c.id, ...scan }).catch(() => {}));

  const d = c.data as QrData;
  const target = redirectTarget(c.type, d);
  if (target) return new Response(null, { status: 302, headers: { Location: target, ...NO_STORE } });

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
