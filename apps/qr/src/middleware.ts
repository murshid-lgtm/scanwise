import { NextResponse, type NextRequest } from "next/server";

/** A customer's own short domain (go.brand.com/AbC123) is served by the same /r/[slug] route. */
const OWN = [process.env.APP_URL, process.env.MENU_APP_URL, process.env.NEXT_PUBLIC_SHORT_HOST && `https://${process.env.NEXT_PUBLIC_SHORT_HOST}`]
  .filter(Boolean).map((u) => { try { return new URL(u!).hostname; } catch { return ""; } });

export function middleware(req: NextRequest) {
  const host = (req.headers.get("host") ?? "").toLowerCase().split(":")[0];
  if (!host || OWN.includes(host) || host === "localhost" || host === "127.0.0.1" || host.endsWith(".vercel.app")) return NextResponse.next();
  const path = req.nextUrl.pathname;
  if (/^\/[0-9A-Za-z]{6,16}$/.test(path)) return NextResponse.rewrite(new URL(`/r${path}`, req.url));
  if (path.startsWith("/r/") || path.startsWith("/p/")) return NextResponse.next();
  // anything else on a short domain goes to ScanWise's home page
  return NextResponse.redirect(process.env.APP_URL || "https://qr.mellodeals.com", 302);
}

export const config = { matcher: ["/((?!_next/|api/|favicon.ico).*)"] };
