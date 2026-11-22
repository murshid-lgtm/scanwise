import Link from "next/link";
import { Logo } from "@/components/icons";
import { BRAND } from "@/lib/brand";
import { TYPES } from "@/lib/qr/types";
import { auth } from "@/auth";

export async function SiteHeader() {
  const s = await auth();
  return (
    <header className="sticky top-0 z-20 border-b border-border/70 bg-bg/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5">
        <Link href="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight"><Logo />{BRAND.name}</Link>
        <nav aria-label="Main" className="hidden items-center gap-5 text-sm font-semibold text-muted md:flex">
          <Link href="/#types" className="hover:text-ink">QR types</Link>
          <Link href="/#features" className="hover:text-ink">Features</Link>
          <Link href="/pricing" className="hover:text-ink">Pricing</Link>
          <Link href="/#faq" className="hover:text-ink">FAQ</Link>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {s?.user ? (
            <Link href="/dashboard" className="btn-primary">Dashboard</Link>
          ) : (
            <>
              <Link href="/login" className="btn-ghost hidden sm:inline-flex">Sign in</Link>
              <Link href="/login?next=/dashboard/new" className="btn-primary">Start free</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border bg-surface">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 text-sm sm:grid-cols-2 md:grid-cols-4">
        <div>
          <Link href="/" className="flex items-center gap-2 text-base font-extrabold"><Logo className="size-6" />{BRAND.name}</Link>
          <p className="mt-3 text-muted">{BRAND.tagline}</p>
        </div>
        <div>
          <p className="mb-3 font-bold">Generators</p>
          <ul className="space-y-2 text-muted">
            {Object.values(TYPES).map((t) => <li key={t.type}><Link href={`/qr/${t.slug}`} className="hover:text-ink">{t.label} QR code</Link></li>)}
          </ul>
        </div>
        <div>
          <p className="mb-3 font-bold">Product</p>
          <ul className="space-y-2 text-muted">
            <li><Link href="/pricing" className="hover:text-ink">Pricing</Link></li>
            <li><Link href="/login" className="hover:text-ink">Sign in</Link></li>
            <li><Link href="/#faq" className="hover:text-ink">FAQ</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 font-bold">Company</p>
          <ul className="space-y-2 text-muted">
            <li><Link href="/legal/privacy" className="hover:text-ink">Privacy</Link></li>
            <li><Link href="/legal/terms" className="hover:text-ink">Terms</Link></li>
            <li><Link href="/legal/report" className="hover:text-ink">Report a code</Link></li>
            <li><a href={`mailto:${BRAND.supportEmail}`} className="hover:text-ink">Contact</a></li>
          </ul>
        </div>
      </div>
      <p className="mx-auto max-w-6xl px-5 pb-8 text-xs text-muted">© {new Date().getFullYear()} {BRAND.name}. QR Code is a registered trademark of DENSO WAVE INCORPORATED.</p>
    </footer>
  );
}
