import "server-only";
import { eq } from "drizzle-orm";
import { db, users } from "@core/db";
import { currentUser } from "@core/lib/codes";
import { LANG_COOKIE } from "./ui-lang";

/** POST { locale: "en" | "ar" }: saves the owner's dashboard language and sets the cookie both apps read. */
export async function setLocale(req: Request) {
  const u = await currentUser();
  if (!u) return Response.json({ error: "Sign in first." }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as { locale?: string };
  const locale = b.locale === "ar" ? "ar" : "en";
  await db.update(users).set({ locale }).where(eq(users.id, u.id));
  const domain = process.env.AUTH_COOKIE_DOMAIN ? `; domain=${process.env.AUTH_COOKIE_DOMAIN}` : "";
  const secure = process.env.NODE_ENV === "production" ? "; secure" : "";
  return new Response(JSON.stringify({ ok: true }), { headers: { "content-type": "application/json", "set-cookie": `${LANG_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax${domain}${secure}` } });
}
