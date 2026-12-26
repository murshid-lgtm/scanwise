import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { db, webhookEvents } from "@core/db";
import { constructEvent, syncSubscription, billingEnabled } from "@core/lib/billing";

export async function POST(req: Request) {
  if (!billingEnabled) return NextResponse.json({ error: "disabled" }, { status: 503 });
  let event: Stripe.Event;
  try { event = constructEvent(await req.text(), req.headers.get("stripe-signature") ?? ""); }
  catch { return NextResponse.json({ error: "bad signature" }, { status: 400 }); }
  const fresh = await db.insert(webhookEvents).values({ id: event.id }).onConflictDoNothing().returning();
  if (!fresh.length) return NextResponse.json({ ok: true, duplicate: true });
  if (event.type.startsWith("customer.subscription.")) await syncSubscription(event.data.object as Stripe.Subscription);
  return NextResponse.json({ ok: true });
}
