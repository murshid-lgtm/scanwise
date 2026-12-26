import { PROVIDERS, markPaid, markFailed } from "@/lib/restaurant/pay";

/** Payment providers call this when a payment finishes. The signature is checked by each adapter. */
export async function POST(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { provider: id } = await params;
  const prov = PROVIDERS.find((p) => p.id === id && p.configured());
  if (!prov) return new Response("unknown provider", { status: 404 });
  const raw = await req.text();
  const r = await prov.parseWebhook(req, raw).catch(() => null);
  if (!r) return new Response("bad signature", { status: 400 });
  const pid = r.ref.split(":")[0];
  if (!/^[0-9a-f-]{36}$/i.test(pid)) return new Response("ok");
  if (r.paid) await markPaid(pid);
  else if (r.failed) await markFailed(pid);
  return new Response("ok");
}
