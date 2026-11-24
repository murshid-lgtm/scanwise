import Link from "next/link";
import { Logo } from "@/components/icons";
import { BRAND } from "@/lib/brand";
import { TYPES } from "@/lib/qr/types";
import { auth } from "@/auth";
import { FloatingHeader } from "@/components/motion/FloatingHeader";

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2 ${className}`}>
      <Logo />
      <span className="display-sm text-lg">{BRAND.name}</span>
    </span>
  );
}

export async function SiteHeader() {
  const s = await auth();
  return (
    <FloatingHeader>
      <div className="flex h-14 items-center gap-8 px-4">
        <Link href="/" aria-label={`${BRAND.name} home`}><Wordmark /></Link>
        <nav aria-label="Main" className="hidden items-center gap-6 text-sm text-muted md:flex">
          <Link href="/#types" className="hover:text-ink">Code types</Link>
          <Link href="/#styles" className="hover:text-ink">Styles</Link>
          <Link href="/pricing" className="hover:text-ink">Pricing</Link>
          <Link href="/#faq" className="hover:text-ink">FAQ</Link>
        </nav>
        <div className="ml-auto flex items-center gap-1">
          {s?.user ? (
            <Link href="/dashboard" className="btn-secondary btn-sm">Your codes</Link>
          ) : (
            <>
              <Link href="/login" className="btn-ghost btn-sm hidden sm:inline-flex">Sign in</Link>
              <Link href="/login?next=/dashboard/new" className="btn-primary btn-sm">Create an account</Link>
            </>
          )}
        </div>
      </div>
    </FloatingHeader>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-28 bg-ink text-bg">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 text-sm md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Wordmark className="text-bg" />
          <p className="mt-3 max-w-[30ch] text-bg/65">{BRAND.tagline}</p>
        </div>
        <div>
          <p className="spec mb-3 !text-bg/50">Generators</p>
          <ul className="space-y-1.5 text-bg/80">
            {Object.values(TYPES).map((t) => <li key={t.type}><Link href={`/qr/${t.slug}`} className="hover:text-bg">{t.label}</Link></li>)}
          </ul>
        </div>
        <div>
          <p className="spec mb-3 !text-bg/50">Product</p>
          <ul className="space-y-1.5 text-bg/80">
            <li><Link href="/pricing" className="hover:text-bg">Pricing</Link></li>
            <li><Link href="/login" className="hover:text-bg">Sign in</Link></li>
            <li><Link href="/#faq" className="hover:text-bg">FAQ</Link></li>
          </ul>
        </div>
        <div>
          <p className="spec mb-3 !text-bg/50">Company</p>
          <ul className="space-y-1.5 text-bg/80">
            <li><Link href="/legal/privacy" className="hover:text-bg">Privacy</Link></li>
            <li><Link href="/legal/terms" className="hover:text-bg">Terms</Link></li>
            <li><Link href="/legal/report" className="hover:text-bg">Report a code</Link></li>
            <li><a href={`mailto:${BRAND.supportEmail}`} className="hover:text-bg">Contact</a></li>
          </ul>
        </div>
      </div>
      <div aria-hidden className="mx-auto max-w-6xl overflow-hidden px-5">
        <p className="display translate-y-[18%] select-none whitespace-nowrap text-[clamp(52px,14.5vw,186px)] leading-none text-bg/[.07]">{BRAND.name}</p>
      </div>
      <div className="border-t border-bg/15">
        <p className="mx-auto max-w-6xl px-5 py-5 font-mono text-[11px] text-bg/50">© {new Date().getFullYear()} {BRAND.name} · QR Code is a registered trademark of DENSO WAVE INCORPORATED.</p>
      </div>
    </footer>
  );
}
