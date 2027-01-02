import { z } from "zod";
import { db, pageFeedback } from "@core/db";
import { livePage } from "@/lib/pages";
import { normaliseUrl, type QrData } from "@core/lib/qr/types";

const body = z.object({ rating: z.number().int().min(1).max(5), comment: z.string().trim().max(1000).optional(), contact: z.string().trim().max(120).optional() });

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const c = await livePage((await params).slug);
  if (!c || c.type !== "review") return Response.json({ error: "Not found" }, { status: 404 });
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: "Pick a rating." }, { status: 400 });
  await db.insert(pageFeedback).values({ codeId: c.id, rating: p.data.rating, comment: p.data.comment || null, contact: p.data.contact || null });
  const google = p.data.rating >= 4 ? normaliseUrl(String((c.data as QrData).googleUrl ?? "")) : null;
  return Response.json({ ok: true, google });
}
