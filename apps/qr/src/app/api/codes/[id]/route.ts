import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, codes } from "@core/db";
import { checkCode, cleanDesign, designSchema, getOwnedCode } from "@core/lib/codes";
import { currentWorkspace, can } from "@/lib/workspace";
import { readPdf, saveCodeFile } from "@/lib/files";
import type { QrData } from "@core/lib/qr/types";

const patch = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  data: z.record(z.string(), z.union([z.string().max(2000), z.boolean()])).optional(),
  design: designSchema.optional(),
  status: z.enum(["active", "paused"]).optional(),
  file: z.object({ name: z.string().max(200), data: z.string().max(4_300_000) }).optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const ws = await currentWorkspace();
  if (!ws) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!can.edit(ws.role)) return NextResponse.json({ error: "Your role in this workspace can't change codes." }, { status: 403 });
  const c = await getOwnedCode(ws.owner.id, (await params).id);
  if (!c) return NextResponse.json({ error: "Not found." }, { status: 404 });
  const p = patch.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message ?? "Invalid input." }, { status: 400 });
  const { name, design, status } = p.data;
  let data = p.data.data ? { ...p.data.data } : undefined;
  let pdf: { name: string; b64: string; size: number } | null = null;
  if (c.type === "pdf" && p.data.file) {
    const f = readPdf(p.data.file);
    if (!f.ok) return NextResponse.json({ error: f.error }, { status: 400 });
    pdf = f;
    data = { ...((data ?? c.data) as QrData), fileName: f.name, fileSize: String(f.size) };
  }
  if (data) {
    delete data.file;
    // keep the stored file's name when the form didn't send a new one
    if (c.type === "pdf" && !data.fileName) { const old = c.data as QrData; data.fileName = String(old.fileName ?? ""); data.fileSize = String(old.fileSize ?? ""); }
  }
  if ((data || design) && c.readOnly)
    return NextResponse.json({ error: "This code is read-only on your current plan. Upgrade to edit it — it keeps working either way." }, { status: 403 });
  if (data && c.type === "menu") return NextResponse.json({ error: "This is a Tablewise table code: it always opens its table's menu. Change the table in Tablewise." }, { status: 400 });
  if (data && !c.dynamic) return NextResponse.json({ error: "Static codes can't change their content: it's printed in the image." }, { status: 400 });
  const nextData = (data ?? c.data) as QrData;
  const nextDesign = design ? cleanDesign(design) : (c.design as never);
  if (data || design) {
    const err = checkCode(c.type, c.dynamic, nextData, nextDesign);
    if (err) return NextResponse.json({ error: err }, { status: 400 });
  }
  await db.update(codes).set({
    ...(name ? { name } : {}), ...(data ? { data } : {}), ...(design ? { design: nextDesign } : {}), ...(status ? { status } : {}),
    updatedAt: new Date(),
  }).where(eq(codes.id, c.id));
  if (pdf) await saveCodeFile(c.id, pdf);
  return NextResponse.json({ ok: true });
}

/** Soft delete: keeps the row so the slug is never reissued and scanners see a "deleted" page. Content and design are wiped. */
export async function DELETE(_req: Request, { params }: Ctx) {
  const ws = await currentWorkspace();
  if (!ws) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!can.edit(ws.role)) return NextResponse.json({ error: "Your role in this workspace can't change codes." }, { status: 403 });
  const c = await getOwnedCode(ws.owner.id, (await params).id);
  if (!c) return NextResponse.json({ error: "Not found." }, { status: 404 });
  await db.update(codes).set({ status: "deleted", deletedAt: new Date(), data: {}, design: {}, name: "deleted", updatedAt: new Date() }).where(eq(codes.id, c.id));
  return NextResponse.json({ ok: true });
}
