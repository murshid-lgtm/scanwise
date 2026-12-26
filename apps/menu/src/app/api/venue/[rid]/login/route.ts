import { and, eq } from "drizzle-orm";
import { db, staff } from "@core/db";
import { checkPin, setStaffCookie } from "@/lib/restaurant/staff-auth";

const tries = new Map<string, { n: number; until: number }>();

export async function POST(req: Request, { params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const b = (await req.json().catch(() => null)) as { staffId?: string; pin?: string } | null;
  const sid = String(b?.staffId ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(rid) || !/^[0-9a-f-]{36}$/i.test(sid)) return Response.json({ error: "Pick your name." }, { status: 400 });
  const t = tries.get(sid);
  if (t && t.n >= 5 && t.until > Date.now()) return Response.json({ error: "Too many wrong PINs. Wait 5 minutes or ask a manager to reset yours." }, { status: 429 });
  const [s] = await db.select().from(staff).where(and(eq(staff.id, sid), eq(staff.restaurantId, rid), eq(staff.active, true)));
  if (!s || !(await checkPin(String(b?.pin ?? ""), s.pinHash))) {
    const n = t && t.until > Date.now() ? t.n + 1 : 1;
    tries.set(sid, { n, until: Date.now() + 5 * 60_000 });
    await new Promise((r) => setTimeout(r, 400));
    return Response.json({ error: "Wrong PIN." }, { status: 401 });
  }
  tries.delete(sid);
  await setStaffCookie(s.id, rid);
  return Response.json({ ok: true, role: s.role });
}
