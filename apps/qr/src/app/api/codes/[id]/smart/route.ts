import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db, codes, customDomains } from "@core/db";
import { checkDestination, getOwnedCode, planOf } from "@core/lib/codes";
import { normaliseUrl } from "@core/lib/qr/types";
import { currentWorkspace, can } from "@/lib/workspace";

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const stamp = z.string().regex(/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/);
const rule = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("device"), value: z.enum(["ios", "android", "desktop"]), url: z.string().max(2000) }),
  z.object({ kind: z.literal("country"), value: z.string().regex(/^[A-Za-z]{2}$/), url: z.string().max(2000) }),
  z.object({ kind: z.literal("time"), days: z.array(z.number().int().min(0).max(6)).min(1).max(7), from: time, to: time, url: z.string().max(2000) }),
  z.object({ kind: z.literal("date"), from: stamp, to: stamp.or(z.literal("")).optional(), url: z.string().max(2000) }),
]);
const body = z.object({
  rules: z.array(rule).max(10),
  ab: z.object({ enabled: z.boolean(), variants: z.array(z.object({ label: z.string().max(2), url: z.string().max(2000), weight: z.number().min(0).max(100) })).min(2).max(4) }).nullable(),
  domainId: z.string().uuid().nullable(),
  expiresAt: stamp.nullable().optional(),
  expiredUrl: z.string().max(2000).nullable().optional(),
});

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ws = await currentWorkspace();
  if (!ws) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!can.edit(ws.role)) return NextResponse.json({ error: "Your role in this workspace can't change codes." }, { status: 403 });
  const c = await getOwnedCode(ws.owner.id, (await params).id);
  if (!c || !c.dynamic || c.type === "menu") return NextResponse.json({ error: "These settings work on editable codes." }, { status: 404 });
  if (c.readOnly) return NextResponse.json({ error: "This code is read-only on your current plan." }, { status: 403 });
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Check the rules: every one needs a destination, and time rules need days and hours." }, { status: 400 });
  const plan = planOf(ws.owner);
  if (c.type !== "url" && (p.data.rules.length || p.data.ab?.enabled)) return NextResponse.json({ error: "Smart rules work on link codes." }, { status: 400 });
  if (p.data.rules.length && ws.owner.plan === "free") return NextResponse.json({ error: "Smart rules are on paid plans. Upgrade to use them." }, { status: 403 });
  if (p.data.ab?.enabled && !plan.ab) return NextResponse.json({ error: "A/B tests are on the Growth and Scale plans." }, { status: 403 });

  const fix = (u: string) => { const err = checkDestination(u); if (err) throw new Error(err); return normaliseUrl(u)!; };
  try {
    const rules = p.data.rules.map((r) => ({ ...r, url: fix(r.url), ...(r.kind === "country" ? { value: r.value.toUpperCase() } : {}), ...(r.kind === "date" && !r.to ? { to: undefined } : {}) }));
    if (rules.some((r) => r.kind === "date" && r.to && r.to <= r.from)) return NextResponse.json({ error: "A date rule ends before it starts." }, { status: 400 });
    // Qatar is UTC+3 all year (no daylight saving)
    const expiresAt = p.data.expiresAt ? new Date(`${p.data.expiresAt}:00+03:00`) : null;
    const expiredUrl = p.data.expiredUrl ? fix(p.data.expiredUrl) : null;
    const ab = p.data.ab ? { enabled: p.data.ab.enabled, variants: p.data.ab.variants.map((v, i) => ({ label: "ABCD"[i], weight: v.weight, url: p.data.ab!.enabled ? fix(v.url) : v.url })) } : null;
    if (ab?.enabled && ab.variants.reduce((a, v) => a + v.weight, 0) <= 0) return NextResponse.json({ error: "Give at least one page a share above 0%." }, { status: 400 });
    let domainId: string | null = null;
    if (p.data.domainId) {
      const [d] = await db.select().from(customDomains).where(and(eq(customDomains.id, p.data.domainId), eq(customDomains.ownerId, ws.owner.id), eq(customDomains.verified, true)));
      if (!d) return NextResponse.json({ error: "That domain isn't verified yet." }, { status: 400 });
      domainId = d.id;
    }
    await db.update(codes).set({ rules: rules as never, ab, domainId, expiresAt, expiredUrl, updatedAt: new Date() }).where(eq(codes.id, c.id));
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: `A destination isn't allowed: ${(e as Error).message}` }, { status: 400 });
  }
}
