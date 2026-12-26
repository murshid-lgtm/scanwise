import { NextResponse } from "next/server";
import { z } from "zod";
import { randomBytes } from "crypto";
import { db, codes } from "@core/db";
import { checkDestination, cleanDesign, designSchema, newSlug, planOf, usage } from "@core/lib/codes";
import { normaliseUrl } from "@core/lib/qr/types";
import { checkDesign, DEFAULT_DESIGN } from "@core/lib/qr/render";
import { currentWorkspace, can } from "@/lib/workspace";

const body = z.object({
  label: z.string().trim().max(60).optional(),
  design: designSchema.optional(),
  rows: z.array(z.object({ name: z.string().trim().min(1).max(80), url: z.string().trim().min(1).max(2000) })).min(1).max(500),
});

/** Makes one editable link code per row. All-or-nothing: if any row is bad, nothing is created. */
export async function POST(req: Request) {
  const ws = await currentWorkspace();
  if (!ws) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!can.edit(ws.role)) return NextResponse.json({ error: "Your role in this workspace can't make codes." }, { status: 403 });
  if (ws.owner.plan === "free") return NextResponse.json({ error: "Bulk create is on paid plans. Upgrade to Starter or above." }, { status: 403 });
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Every row needs a name and a link (up to 500 rows)." }, { status: 400 });
  const left = planOf(ws.owner).dynamic - (await usage(ws.owner.id)).dynamic;
  if (p.data.rows.length > left) return NextResponse.json({ error: `You have ${Math.max(0, left)} editable codes left on your plan and this file has ${p.data.rows.length}. Upgrade or use a shorter file.` }, { status: 400 });
  const design = cleanDesign(p.data.design ?? (DEFAULT_DESIGN as never));
  const dc = checkDesign(design);
  if (!dc.ok) return NextResponse.json({ error: dc.message }, { status: 400 });
  const bad: string[] = [];
  const rows = p.data.rows.map((r, i) => { const err = checkDestination(r.url); if (err) bad.push(`Row ${i + 1} (${r.name}): ${err}`); return { ...r, url: normaliseUrl(r.url) ?? r.url }; });
  if (bad.length) return NextResponse.json({ error: bad.slice(0, 5).join(" ") + (bad.length > 5 ? ` …and ${bad.length - 5} more.` : "") }, { status: 400 });
  const batch = `${(p.data.label || "Bulk").replace(/[^\w\s-]/g, "").slice(0, 40)}·${randomBytes(4).toString("hex")}`;
  await db.insert(codes).values(rows.map((r) => ({ userId: ws.owner.id, createdBy: ws.me.id, name: r.name, type: "url" as const, dynamic: true, data: { url: r.url }, design, slug: newSlug(), batch })));
  return NextResponse.json({ ok: true, batch, created: rows.length });
}
