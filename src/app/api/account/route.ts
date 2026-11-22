import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, users } from "@/db";
import { currentUser } from "@/lib/codes";
import { cancelSubscriptionNow } from "@/lib/billing";

/** Deletes the user; codes, scans and logos (stored inside code designs) cascade. Short links then 404 as "deleted". */
export async function DELETE() {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  await cancelSubscriptionNow(u).catch(() => {});
  await db.delete(users).where(eq(users.id, u.id));
  return NextResponse.json({ ok: true });
}
