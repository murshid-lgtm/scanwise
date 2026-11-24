import Link from "next/link";
import { Logo } from "@/components/icons";
import { BRAND } from "@/lib/brand";
import { TYPES } from "@/lib/qr/types";
import { auth } from "@/auth";
import { FloatingHeader } from "@/components/motion/FloatingHeader";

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
          {[["/#types", "Code types"], ["/#styles", "Designs"], ["/#how", "How it works"], ["/pricing", "Pricing"], ["/#faq", "FAQ"]].map(([h, l]) => (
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
  return (
    <footer className="mx-3 mb-3 mt-24 rounded-stage bg-ink text-white sm:mx-4">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-16 text-[15px] md:grid-cols-[1.5fr_1fr_1fr_1fr] md:px-10">
        <div>
          <span className="flex items-center gap-2"><Logo className="size-7" /><span className="display-sm text-xl">{BRAND.name}</span></span>
          <p className="mt-4 max-w-[30ch] text-white/60">{BRAND.tagline}</p>
          <Link href="/login?next=/dashboard/new" className="btn-primary btn-sm mt-6">Make your first code</Link>
        </div>
        <div>
          <p className="mb-4 font-semibold">Generators</p>
          <ul className="space-y-2 text-white/65">
            {Object.values(TYPES).map((t) => <li key={t.type}><Link href={`/qr/${t.slug}`} className="transition-colors hover:text-accent">{t.label}</Link></li>)}
          </ul>
        </div>
        <div>
          <p className="mb-4 font-semibold">Product</p>
          <ul className="space-y-2 text-white/65">
            <li><Link href="/pricing" className="transition-colors hover:text-accent">Pricing</Link></li>
            <li><Link href="/login" className="transition-colors hover:text-accent">Sign in</Link></li>
            <li><Link href="/#faq" className="transition-colors hover:text-accent">FAQ</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-4 font-semibold">Company</p>
          <ul className="space-y-2 text-white/65">
            <li><Link href="/legal/privacy" className="transition-colors hover:text-accent">Privacy</Link></li>
            <li><Link href="/legal/terms" className="transition-colors hover:text-accent">Terms</Link></li>
            <li><Link href="/legal/report" className="transition-colors hover:text-accent">Report a code</Link></li>
            <li><a href={`mailto:${BRAND.supportEmail}`} className="transition-colors hover:text-accent">Contact</a></li>
          </ul>
        </div>
      </div>
      <div className="mx-auto max-w-6xl border-t border-white/10 px-6 py-6 text-xs text-white/45 md:px-10">
        © {new Date().getFullYear()} {BRAND.name}. QR Code is a registered trademark of DENSO WAVE INCORPORATED.
      </div>
    </footer>
  );
}
