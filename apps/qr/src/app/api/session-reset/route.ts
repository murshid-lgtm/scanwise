import { isOurUrl } from "@core/lib/apps";

/**
 * Clears a sign-in cookie this site can't read (made with an old secret, or a leftover copy set only
 * on qr.mellodeals.com from before sign-in was shared with Tablewise). Without this, the stale copy
 * shadows the good one and the visitor is sent back to the sign-in page forever.
 */
const NAMES = ["__Secure-authjs.session-token", "authjs.session-token"].flatMap((n) => [n, `${n}.0`, `${n}.1`, `${n}.2`]);

export function GET(req: Request) {
  const u = new URL(req.url);
  const n = u.searchParams.get("next") ?? "/dashboard";
  const next = (n.startsWith("/") && !n.startsWith("//")) || isOurUrl(n) ? n : "/dashboard";
  const domain = process.env.AUTH_COOKIE_DOMAIN;
  const headers = new Headers({ location: `/login?reset=1&next=${encodeURIComponent(next)}`, "cache-control": "no-store" });
  for (const name of NAMES) {
    const sec = name.startsWith("__Secure-") ? "; Secure" : "";
    headers.append("set-cookie", `${name}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${sec}`); // copy on this host only
    if (domain) headers.append("set-cookie", `${name}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax; Domain=${domain}${sec}`); // shared copy
  }
  return new Response(null, { status: 303, headers });
}
