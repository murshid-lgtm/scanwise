import { NextResponse } from "next/server";
import { z } from "zod";
import { currentUser } from "@core/lib/codes";
import { billingEnabled, checkoutUrl } from "@core/lib/billing";

export async function POST(req: Request) {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!billingEnabled) return NextResponse.json({ error: "Payments aren't connected yet." }, { status: 503 });
  const p = z.object({ plan: z.enum(["starter", "pro", "group"]), interval: z.enum(["monthly", "yearly"]) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Pick a plan." }, { status: 400 });
  try { return NextResponse.json({ url: await checkoutUrl(u, p.data.plan, p.data.interval, "menu") }); }
  catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 400 }); }
}
