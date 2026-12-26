import "server-only";
import { UAParser } from "ua-parser-js";

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|slack|discord|skype|curl|wget|python|httpclient|go-http|java\/|headless|lighthouse|monitor|uptime|pingdom|scan(ner)?\b/i;

/** Parses a request into scan fields. Never reads or stores the IP address. */
export function scanFromRequest(req: Request) {
  const ua = req.headers.get("user-agent") ?? "";
  const r = new UAParser(ua).getResult();
  const type = r.device.type;
  const device = type === "mobile" || type === "wearable" ? "mobile" : type === "tablet" ? "tablet" : "desktop";
  const country = (req.headers.get("x-vercel-ip-country") || req.headers.get("cf-ipcountry") || "").toUpperCase();
  return {
    device,
    browser: r.browser.name ?? null,
    os: r.os.name ?? null,
    country: /^[A-Z]{2}$/.test(country) && country !== "XX" ? country : null,
    isBot: !ua || BOT.test(ua),
  };
}
