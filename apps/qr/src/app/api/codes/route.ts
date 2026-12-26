import { NextResponse } from "next/server";
import { db, codes } from "@core/db";
import { codeInput, checkCode, cleanDesign, currentUser, limitError, newSlug } from "@core/lib/codes";

export async function POST(req: Request) {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const parsed = codeInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input." }, { status: 400 });
  const { name, type, dynamic, data } = parsed.data;
  const design = cleanDesign(parsed.data.design);
  const err = checkCode(type, dynamic, data, design) ?? (await limitError(u, dynamic));
  if (err) return NextResponse.json({ error: err }, { status: 400 });
  const [c] = await db.insert(codes).values({ userId: u.id, name, type, dynamic, data, design, slug: dynamic ? newSlug() : null }).returning();
  return NextResponse.json({ id: c.id });
}
