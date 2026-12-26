import { NextResponse } from "next/server";
import { db, codes } from "@core/db";
import { currentUser, getOwnedCode, limitError, newSlug } from "@core/lib/codes";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const c = await getOwnedCode(u.id, (await params).id);
  if (!c) return NextResponse.json({ error: "Not found." }, { status: 404 });
  const err = await limitError(u, c.dynamic);
  if (err) return NextResponse.json({ error: err }, { status: 400 });
  const [n] = await db.insert(codes).values({
    userId: u.id, name: `${c.name} (copy)`.slice(0, 80), type: c.type, dynamic: c.dynamic, data: c.data, design: c.design,
    slug: c.dynamic ? newSlug() : null,
  }).returning();
  return NextResponse.json({ id: n.id });
}
