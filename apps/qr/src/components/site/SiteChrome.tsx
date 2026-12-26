import Link from "next/link";
import { Logo } from "@core/components/TypeIcon";
import { BRAND } from "@core/lib/brand";
import { PUBLIC_TYPES } from "@core/lib/qr/types";
import { auth } from "@core/auth";
import { FloatingHeader } from "@/components/motion/FloatingHeader";
import { QrField } from "@/components/site/QrField";
import { BackToTop } from "@/components/site/BackToTop";
import { DotWordmark } from "@/components/site/DotWordmark";
import { renderSvg } from "@core/lib/qr/render";
import { siteLink } from "@/lib/site";

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2 ${className}`}>
      <Logo className="size-7" />
      <span className="display-sm text-xl">{BRAND.name}</span>
    </span>
  );
}

export async function SiteHeader() {
  const s = await auth();
  return (
    <FloatingHeader>
      <div className="flex h-14 items-center gap-6 pl-5 pr-2">
        <Link href="/" aria-label={`${BRAND.name} home`}><Wordmark /></Link>
        <nav aria-label="Main" className="hidden items-center gap-1 text-[15px] md:flex">
          {[["/#types", "Code types"], ["/#styles", "Designs"], ["/#smart", "Smart links"], ["/#teams", "Teams"], ["/pricing", "Pricing"], ["/#faq", "FAQ"]].map(([h, l]) => (
            <Link key={h} href={h} className="rounded-full px-3 py-1.5 text-muted transition-colors hover:bg-surface hover:text-ink">{l}</Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          {s?.user ? (
            <Link href="/dashboard" className="btn-dark btn-sm">Your codes</Link>
          ) : (
            <>
              <Link href="/login" className="btn-ghost btn-sm hidden sm:inline-flex">Sign in</Link>
              <Link href="/login?next=/dashboard/new" className="btn-primary btn-sm">Start free</Link>
            </>
          )}
        </div>
      </div>
    </FloatingHeader>
  );
}

export function SiteFooter() {
  const qr = renderSvg(siteLink("/"), { pattern: "soft", corner: "round", fg: "#18181b" }, { size: 140 }).svg.replace(/width="[^"]+" height="[^"]+"/, 'width="100%" height="100%"');
  const col = "space-y-2.5 text-[15px] text-white/60";
  const link = "transition-colors hover:text-accent";
  return (
    <footer className="ink-sheen relative mx-3 mb-3 mt-24 overflow-hidden rounded-stage text-white sm:mx-4">
      <div aria-hidden className="pointer-events-none absolute -bottom-40 left-1/3 size-[520px] rounded-full bg-accent/20 blur-[120px]" />

      <div className="wrap relative pt-16 sm:pt-20">
        <div className="grid gap-10 border-b border-white/10 pb-14 lg:grid-cols-[1.2fr_1fr] lg:items-end">
          <div>
            <span className="flex items-center gap-2.5"><Logo className="size-9" /><span className="display-sm text-3xl">{BRAND.name}</span></span>
            <p className="display mt-6 max-w-[18ch] text-[clamp(30px,3.6vw,46px)] text-white">Every printed code, still yours to change.</p>
          </div>
          <div className="flex items-center gap-5 lg:justify-end">
            <div className="w-28 shrink-0 rotate-[-4deg] rounded-2xl bg-white p-2.5 shadow-[0_30px_60px_-20px_rgba(0,0,0,.7)] transition-transform duration-500 hover:rotate-0 [&>svg]:block [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />
            <p className="max-w-[22ch] text-white/60"><span className="font-semibold text-white">On your phone?</span> Point the camera here to open {BRAND.name} there.</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-10 py-14 lg:grid-cols-[2fr_1fr_1fr_1.2fr]">
          <div className="col-span-2 lg:col-span-1">
            <p className="mb-4 font-semibold">Generators</p>
            <ul className={`${col} grid grid-cols-2 gap-x-6 space-y-0 [&>li]:mb-2.5`}>
              {PUBLIC_TYPES.map((t) => <li key={t.type}><Link href={`/qr/${t.slug}`} className={link}>{t.label}</Link></li>)}
            </ul>
          </div>
          <div>
            <p className="mb-4 font-semibold">Product</p>
            <ul className={col}>
              <li><Link href="/#how" className={link}>How it works</Link></li>
              <li><Link href="/#styles" className={link}>Designs</Link></li>
              <li><Link href="/pricing" className={link}>Pricing</Link></li>
              <li><Link href="/login" className={link}>Sign in</Link></li>
            </ul>
          </div>
          <div>
            <p className="mb-4 font-semibold">Help</p>
            <ul className={col}>
              <li><Link href="/#faq" className={link}>FAQ</Link></li>
              <li><a href={`mailto:${BRAND.supportEmail}`} className={link}>Contact</a></li>
              <li><Link href="/legal/report" className={link}>Report a code</Link></li>
            </ul>
          </div>
          <div className="col-span-2 lg:col-span-1">
            <p className="mb-4 font-semibold">Start free</p>
            <p className="text-[15px] text-white/60">Three editable codes and unlimited static ones, no card.</p>
            <Link href="/login?next=/dashboard/new" className="btn-primary btn-sm mt-5">Make a code</Link>
          </div>
        </div>
      </div>

      <div className="wrap relative pb-2">
        <DotWordmark text={BRAND.name} />
      </div>

      <div className="relative border-t border-white/10">
        <div className="wrap flex flex-wrap items-center justify-between gap-4 py-6 text-sm text-white/45">
          <p>© {new Date().getFullYear()} {BRAND.name}. QR Code is a registered trademark of DENSO WAVE INCORPORATED.</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/legal/privacy" className="hover:text-white">Privacy</Link>
            <Link href="/legal/terms" className="hover:text-white">Terms</Link>
            <BackToTop />
          </div>
        </div>
      </div>
    </footer>
  );
}
