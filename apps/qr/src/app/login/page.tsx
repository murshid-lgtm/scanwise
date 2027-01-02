import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { auth, signIn, providersAvailable } from "@core/auth";
import { Wordmark } from "@/components/site/SiteChrome";
import { BRAND, MENU_BRAND } from "@core/lib/brand";
import { isOurUrl, menuUrl } from "@core/lib/apps";
import { TablewiseWordmark } from "@core/components/Logos";

export const metadata = { title: "Sign in" };

// a path on Scanwise, or a full URL on Tablewise (one sign-in for both apps)
const safeNext = (n?: string) => (n && ((n.startsWith("/") && !n.startsWith("//")) || isOurUrl(n)) ? n : "/dashboard");

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; error?: string; reset?: string }> }) {
  const { next, error, reset } = await searchParams;
  const to = safeNext(next);
  if ((await auth())?.user) redirect(to);
  // a sign-in cookie is there but it can't be read: clear it once, so signing in works again
  const stale = (await cookies()).getAll().some((c) => /authjs\.session-token/.test(c.name));
  if (stale && !reset) redirect(`/api/session-reset?next=${encodeURIComponent(to)}`);
  const forMenu = to.startsWith(menuUrl());
  return (
    <main className="grid min-h-dvh place-items-center bg-accent p-5">
      <div className="w-full max-w-sm rounded-xl bg-white p-8 text-center shadow-pop ring-1 ring-ink/5">
        {forMenu ? <span className="inline-block"><TablewiseWordmark /></span> : <Link href="/" aria-label={`${BRAND.name} home`} className="inline-block"><Wordmark /></Link>}
        <h1 className="display-sm mt-8 text-2xl">{forMenu ? `Sign in to ${MENU_BRAND.name}` : "Sign in to your codes"}</h1>
        <p className="mt-2 text-sm text-muted">No password to remember. One account works for {BRAND.name} and {MENU_BRAND.name}. New here? This creates your free account.</p>
        {error && <p className="mt-4 rounded-md bg-[#fdecee] p-3 text-sm text-danger" role="alert">Sign-in didn&apos;t work. Please try again.</p>}
        <div className="mt-6 space-y-3">
          {providersAvailable.google && (
            <form action={async () => { "use server"; await signIn("google", { redirectTo: to }); }}>
              <button className="btn-secondary h-12 w-full">
                <svg viewBox="0 0 24 24" className="size-5" aria-hidden><path fill="#4285F4" d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.5z"/><path fill="#34A853" d="M12 23.5c3.1 0 5.7-1 7.6-2.8l-3.7-2.9c-1 .7-2.4 1.1-3.9 1.1-3 0-5.5-2-6.4-4.7H1.8v3A11.5 11.5 0 0 0 12 23.5z"/><path fill="#FBBC05" d="M5.6 14.2a6.9 6.9 0 0 1 0-4.4v-3H1.8a11.5 11.5 0 0 0 0 10.4z"/><path fill="#EA4335" d="M12 4.6c1.7 0 3.2.6 4.4 1.7l3.3-3.3A11.5 11.5 0 0 0 1.8 6.8l3.8 3C6.5 6.6 9 4.6 12 4.6z"/></svg>
                Continue with Google
              </button>
            </form>
          )}
          {providersAvailable.dev && (
            <form action={async (fd: FormData) => { "use server"; await signIn("dev", { email: fd.get("email"), redirectTo: to }); }} className="space-y-2 rounded-md border border-dashed border-warning/50 p-3 text-left">
              <p className="text-xs font-semibold text-warning">Development sign-in (disabled in production)</p>
              <label htmlFor="dev-email" className="sr-only">Email</label>
              <input id="dev-email" name="email" type="email" required placeholder="you@example.com" className="input" />
              <button className="btn-primary w-full">Sign in</button>
            </form>
          )}
          {!providersAvailable.google && !providersAvailable.dev && <p className="text-sm text-danger">No sign-in method is configured. Set AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET.</p>}
        </div>
        <p className="mt-6 text-xs text-muted">By continuing you agree to the <Link href="/legal/terms" className="underline">terms</Link> and <Link href="/legal/privacy" className="underline">privacy policy</Link>.</p>
      </div>
    </main>
  );
}
