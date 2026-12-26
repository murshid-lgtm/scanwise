import { NextResponse } from "next/server";
import { currentUser } from "@core/lib/codes";
import { billingEnabled, portalUrl } from "@core/lib/billing";

export async function POST() {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!billingEnabled) return NextResponse.json({ error: "Payments aren't connected yet." }, { status: 503 });
  try { return NextResponse.json({ url: await portalUrl(u, "menu") }); }
  catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 400 }); }
}
