import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getOwnedCode, shortUrl } from "@core/lib/codes";
import { requireWorkspace } from "@/lib/workspace";
import { domainMap } from "@/lib/domains";
import { staticPayload, TYPES, type QrData } from "@core/lib/qr/types";
import type { Design } from "@core/lib/qr/render";
import { PrintSheet } from "@/components/dash/PrintSheet";

export const metadata: Metadata = { title: "Print templates", robots: { index: false } };

export default async function PrintPage({ params }: { params: Promise<{ id: string }> }) {
  const ws = await requireWorkspace();
  const c = await getOwnedCode(ws.owner.id, (await params).id);
  if (!c) notFound();
  const hosts = await domainMap(ws.owner.id);
  const text = c.slug ? shortUrl(c.slug, hosts.get(c.domainId ?? "")) : staticPayload(c.type, c.data as QrData);
  const d = c.data as QrData;
  const headline = String(d.title ?? d.business ?? d.name ?? "") || (c.type === "menu" ? "Scan for the menu" : c.type === "review" ? "Enjoyed your visit?" : "Scan me");
  return <PrintSheet id={c.id} text={text} design={c.design as Design} name={c.name} headline={headline} sub={c.type === "review" ? "Tap a star and tell us how we did" : TYPES[c.type].label === "Wi-Fi" ? "Join our Wi-Fi" : "Point your phone camera here"} />;
}
