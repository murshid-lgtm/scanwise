import { livePage } from "@/lib/pages";
import { vcardText, type QrData } from "@core/lib/qr/types";

/** "Save contact" on a business card page. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const c = await livePage((await params).slug);
  if (!c || c.type !== "card") return new Response("Not found", { status: 404 });
  const d = c.data as QrData;
  const [first, ...rest] = String(d.name ?? "").trim().split(/\s+/);
  const vcf = vcardText({ firstName: first, lastName: rest.join(" "), org: d.company, title: d.title, mobile: d.mobile || d.whatsapp, email: d.email, website: d.website, street: d.address, note: d.about });
  return new Response(vcf, { headers: { "Content-Type": "text/vcard; charset=utf-8", "Content-Disposition": `attachment; filename="${(String(d.name) || "contact").replace(/[^\w -]/g, "")}.vcf"` } });
}
