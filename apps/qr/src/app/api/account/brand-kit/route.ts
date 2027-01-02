import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, users } from "@core/db";
import { cleanDesign, designSchema } from "@core/lib/codes";
import { checkDesign } from "@core/lib/qr/render";
import { currentWorkspace, can } from "@/lib/workspace";

/** Saves a code style as the workspace's brand kit; DELETE clears it. */
export async function POST(req: Request) {
  const ws = await currentWorkspace();
  if (!ws) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!can.edit(ws.role)) return NextResponse.json({ error: "Your role can't change the brand kit." }, { status: 403 });
  const p = designSchema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "That style isn't valid." }, { status: 400 });
  const d = cleanDesign(p.data);
  const chk = checkDesign(d);
  if (!chk.ok) return NextResponse.json({ error: chk.message }, { status: 400 });
  await db.update(users).set({ brandKit: d }).where(eq(users.id, ws.owner.id));
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  const ws = await currentWorkspace();
  if (!ws) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!can.edit(ws.role)) return NextResponse.json({ error: "Your role can't change the brand kit." }, { status: 403 });
  await db.update(users).set({ brandKit: null }).where(eq(users.id, ws.owner.id));
  return NextResponse.json({ ok: true });
}
