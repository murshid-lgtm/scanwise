import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, users } from "@core/db";
import { currentWorkspace, can } from "@/lib/workspace";

const body = z.object({
  utm: z.boolean(),
  utmSource: z.string().trim().max(40).regex(/^[\w.-]*$/, "Use letters, numbers, dots or dashes for the source."),
  ga4Id: z.string().trim().max(20).regex(/^(G-[A-Z0-9]{4,16})?$/, "A GA4 measurement ID looks like G-ABC123XYZ."),
  ga4Secret: z.string().trim().max(80).optional(),
  metaPixelId: z.string().trim().max(20).regex(/^\d*$/, "A Meta pixel ID is only digits."),
  metaToken: z.string().trim().max(400).optional(),
});

/** Saves tracking settings. Secrets are write-only: an empty value keeps the stored one, "-" clears it. */
export async function POST(req: Request) {
  const ws = await currentWorkspace();
  if (!ws) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!can.manage(ws.role)) return NextResponse.json({ error: "Only workspace admins can change tracking." }, { status: 403 });
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message ?? "Check the fields." }, { status: 400 });
  const old = (ws.owner.tracking ?? {}) as Record<string, unknown>;
  const keep = (v: string | undefined, k: string) => (v === "-" ? "" : v ? v : (old[k] as string) ?? "");
  const t = { ...p.data, ga4Secret: keep(p.data.ga4Secret, "ga4Secret"), metaToken: keep(p.data.metaToken, "metaToken") };
  await db.update(users).set({ tracking: t }).where(eq(users.id, ws.owner.id));
  return NextResponse.json({ ok: true });
}
