import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { currentUser } from "@core/lib/codes";
import { myTeams, WS_COOKIE } from "@/lib/workspace";

/** Switch which workspace the dashboard shows (your own, or one you were invited to). */
export async function POST(req: Request) {
  const me = await currentUser();
  if (!me) return NextResponse.redirect(new URL("/login", req.url), 303);
  const fd = await req.formData();
  const id = String(fd.get("ownerId") ?? "");
  const ok = id === me.id || (await myTeams(me)).some((t) => t.ownerId === id);
  const jar = await cookies();
  if (ok && id !== me.id) jar.set(WS_COOKIE, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
  else jar.delete(WS_COOKIE);
  return NextResponse.redirect(new URL("/dashboard", req.url), 303);
}
