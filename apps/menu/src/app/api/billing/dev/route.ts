import { NextResponse } from "next/server";
import { z } from "zod";
import { currentUser } from "@core/lib/codes";
import { setMenuPlan, billingEnabled } from "@core/lib/billing";

/** Dev-only Tablewise plan switcher, for testing limits without a payment provider. */
export async function POST(req: Request) {
  if (process.env.ALLOW_DEV_LOGIN !== "true" || process.env.NODE_ENV === "production" || billingEnabled)
    return NextResponse.json({ error: "Not available." }, { status: 404 });
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const p = z.object({ plan: z.enum(["free", "starter", "pro", "group"]) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Pick a plan." }, { status: 400 });
  await setMenuPlan(u.id, p.data.plan);
  return NextResponse.json({ ok: true });
}
