import { NextResponse } from "next/server";
import { db, codes } from "@core/db";
import { getOwnedCode, limitError, newSlug } from "@core/lib/codes";
import { currentWorkspace, can } from "@/lib/workspace";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ws = await currentWorkspace();
  if (!ws) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!can.edit(ws.role)) return NextResponse.json({ error: "Your role in this workspace can't make codes." }, { status: 403 });
  const u = ws.owner;
  const c = await getOwnedCode(u.id, (await params).id);
  if (!c) return NextResponse.json({ error: "Not found." }, { status: 404 });
  const err = await limitError(u, c.dynamic);
  if (err) return NextResponse.json({ error: err }, { status: 400 });
  const [n] = await db.insert(codes).values({
    userId: u.id, createdBy: ws.me.id, rules: c.rules, ab: c.ab, domainId: c.domainId, name: `${c.name} (copy)`.slice(0, 80), type: c.type, dynamic: c.dynamic, data: c.data, design: c.design,
    slug: c.dynamic ? newSlug() : null,
  }).returning();
  return NextResponse.json({ id: n.id });
}
