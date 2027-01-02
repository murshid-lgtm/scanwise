import { NextResponse } from "next/server";
import { db, codes } from "@core/db";
import { codeInput, checkCode, cleanDesign, limitError, newSlug } from "@core/lib/codes";
import { currentWorkspace, can } from "@/lib/workspace";
import { readPdf, saveCodeFile } from "@/lib/files";

export async function POST(req: Request) {
  const ws = await currentWorkspace();
  if (!ws) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!can.edit(ws.role)) return NextResponse.json({ error: "Your role in this workspace can't make codes." }, { status: 403 });
  const u = ws.owner;
  const parsed = codeInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input." }, { status: 400 });
  const { name, type, dynamic } = parsed.data;
  const data = { ...parsed.data.data };
  const design = cleanDesign(parsed.data.design);
  let pdf: { name: string; b64: string; size: number } | null = null;
  if (type === "pdf") {
    const f = readPdf(parsed.data.file);
    if (!f.ok) return NextResponse.json({ error: f.error }, { status: 400 });
    pdf = f; data.fileName = f.name; data.fileSize = String(f.size);
  }
  delete data.file;
  const err = checkCode(type, dynamic, data, design) ?? (await limitError(u, dynamic));
  if (err) return NextResponse.json({ error: err }, { status: 400 });
  const [c] = await db.insert(codes).values({ userId: u.id, createdBy: ws.me.id, name, type, dynamic, data, design, slug: dynamic ? newSlug() : null }).returning();
  if (pdf) await saveCodeFile(c.id, pdf);
  return NextResponse.json({ id: c.id });
}
