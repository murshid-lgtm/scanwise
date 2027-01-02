import { notFound } from "next/navigation";
import type { Metadata, Viewport } from "next";
import { livePage } from "@/lib/pages";
import { bioLinks, normaliseUrl, type QrData } from "@core/lib/qr/types";
import { BRAND } from "@core/lib/brand";
import { ReviewStars } from "@/components/pages/ReviewStars";

type P = { params: Promise<{ slug: string }> };
const s = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const tel = (v: unknown) => s(v).replace(/[^\d+]/g, "");
const wa = (v: unknown) => `https://wa.me/${tel(v).replace(/^\+/, "")}`;
const onDark = (hex: string) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 < 150; };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const c = await livePage((await params).slug);
  if (!c) return { title: "Not found" };
  const d = c.data as QrData;
  const title = s(d.title) || s(d.name) || s(d.business) || c.name;
  return { title, description: s(d.about) || undefined, robots: { index: false } };
}
export const viewport: Viewport = { themeColor: "#f3f4f0", width: "device-width", initialScale: 1, viewportFit: "cover" };

function Shell({ children, color = "#c8f031" }: { children: React.ReactNode; color?: string }) {
  return (
    <main className="min-h-svh bg-surface px-4 pb-10 pt-[max(1.5rem,env(safe-area-inset-top))]" style={{ ["--page" as string]: color, ["--on-page" as string]: onDark(color) ? "#fff" : "#18181b" }}>
      <div className="mx-auto max-w-md">{children}
        <a href={process.env.APP_URL || "/"} className="mt-10 block text-center text-xs text-muted">Made with {BRAND.name}</a>
      </div>
    </main>
  );
}
const Btn = ({ href, children, primary, download }: { href: string; children: React.ReactNode; primary?: boolean; download?: boolean }) => (
  <a href={href} {...(download ? { download: true } : { target: href.startsWith("http") ? "_blank" : undefined, rel: "noopener" })}
    className={`press flex min-h-14 w-full items-center justify-center rounded-full px-5 text-center font-semibold ${primary ? "" : "bg-white ring-1 ring-border"}`}
    style={primary ? { background: "var(--page)", color: "var(--on-page)" } : undefined}>{children}</a>
);

export default async function HostedPage({ params }: P) {
  const { slug } = await params;
  const c = await livePage(slug);
  if (!c) notFound();
  const d = c.data as QrData;

  if (c.type === "bio") {
    const color = s(d.color) || "#c8f031";
    return (
      <Shell color={color}>
        <div className="text-center">
          <span className="mx-auto grid size-20 place-items-center rounded-3xl text-3xl font-bold" style={{ background: "var(--page)", color: "var(--on-page)" }}>{s(d.title).slice(0, 1).toUpperCase()}</span>
          <h1 className="display mt-4 text-4xl">{s(d.title)}</h1>
          {s(d.about) && <p className="mx-auto mt-2 max-w-[34ch] text-muted">{s(d.about)}</p>}
        </div>
        <ul className="mt-8 space-y-3">
          {bioLinks(d).filter((l) => l.url).map((l, i) => <li key={i}><Btn href={l.url!} primary={i === 0}>{l.label}</Btn></li>)}
        </ul>
        {(s(d.whatsapp) || s(d.instagram)) && (
          <div className="mt-6 flex justify-center gap-3">
            {s(d.whatsapp) && <a href={wa(d.whatsapp)} className="btn-secondary press">WhatsApp</a>}
            {s(d.instagram) && <a href={`https://instagram.com/${s(d.instagram).replace(/^@/, "")}`} className="btn-secondary press">Instagram</a>}
          </div>
        )}
      </Shell>
    );
  }

  if (c.type === "card") {
    const sub = [s(d.title), s(d.company)].filter(Boolean).join(" · ");
    return (
      <Shell color="#18181b">
        <div className="rounded-[28px] bg-white p-6 text-center shadow-card">
          <span className="mx-auto grid size-24 place-items-center rounded-full bg-accent text-4xl font-bold">{s(d.name).split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase()}</span>
          <h1 className="display mt-4 text-4xl">{s(d.name)}</h1>
          {sub && <p className="mt-1 text-muted">{sub}</p>}
          <div className="mt-6 grid grid-cols-2 gap-2 text-sm font-semibold">
            {s(d.mobile) && <a href={`tel:${tel(d.mobile)}`} className="press rounded-2xl bg-surface px-3 py-4">Call</a>}
            {s(d.whatsapp) && <a href={wa(d.whatsapp)} className="press rounded-2xl bg-surface px-3 py-4">WhatsApp</a>}
            {s(d.email) && <a href={`mailto:${s(d.email)}`} className="press rounded-2xl bg-surface px-3 py-4">Email</a>}
            {s(d.website) && <a href={normaliseUrl(s(d.website)) ?? "#"} target="_blank" rel="noopener" className="press rounded-2xl bg-surface px-3 py-4">Website</a>}
            {s(d.linkedin) && <a href={normaliseUrl(s(d.linkedin)) ?? "#"} target="_blank" rel="noopener" className="press rounded-2xl bg-surface px-3 py-4">LinkedIn</a>}
            {s(d.address) && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s(d.address))}`} target="_blank" rel="noopener" className="press rounded-2xl bg-surface px-3 py-4">Directions</a>}
          </div>
          {s(d.about) && <p className="mt-5 text-left text-[15px] text-muted">{s(d.about)}</p>}
        </div>
        <div className="mt-4"><Btn href={`/p/${slug}/vcf`} primary download>Save contact</Btn></div>
      </Shell>
    );
  }

  if (c.type === "pdf") {
    const mb = (Number(d.fileSize ?? 0) / 1024 / 1024).toFixed(1);
    return (
      <Shell>
        <div className="rounded-[28px] bg-white p-6 text-center shadow-card">
          <span className="mx-auto grid size-20 place-items-center rounded-3xl bg-accent text-lg font-bold">PDF</span>
          <h1 className="display mt-4 text-4xl">{s(d.title)}</h1>
          <p className="mt-1 text-sm text-muted">{s(d.fileName)} · {mb} MB</p>
          <div className="mt-6 space-y-2"><Btn href={`/p/${slug}/file`} primary>Open</Btn><Btn href={`/p/${slug}/file?download=1`} download>Download</Btn></div>
        </div>
      </Shell>
    );
  }

  // review
  return (
    <Shell>
      <div className="rounded-[28px] bg-white p-6 text-center shadow-card">
        <p className="text-sm text-muted">{s(d.business)}</p>
        <h1 className="display mt-1 text-4xl">{s(d.question) || "How was your visit?"}</h1>
        <ReviewStars slug={slug} business={s(d.business)} />
      </div>
    </Shell>
  );
}
