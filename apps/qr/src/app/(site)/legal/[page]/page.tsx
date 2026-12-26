import { notFound } from "next/navigation";
import { BRAND } from "@core/lib/brand";

// Starter text only. Have a lawyer review before launch.
const PAGES: Record<string, { title: string; body: string[] }> = {
  privacy: { title: "Privacy policy", body: [
    `${BRAND.name} stores your account email and name (from Google sign-in), the codes you create and their designs, and anonymous scan records.`,
    "Scan records contain the time, device type, browser, operating system and, when the hosting network provides it, the country. We never store IP addresses.",
    "Processors: our host, our database provider, Google (sign-in) and our payment provider. We don't sell data or run ads.",
    `Delete your account from Settings at any time; your codes, logos and scan history are removed. Questions: ${BRAND.supportEmail}.`] },
  terms: { title: "Terms of service", body: [
    "You're responsible for what your codes point to. Phishing, scams, malware, illegal content, spam and harassment are not allowed and will be disabled.",
    "Destinations must be http or https addresses. Local or private network addresses and links to other short links on this service aren't allowed.",
    "Editable codes are limited by plan. Static codes are unlimited under fair use (up to 1,000 saved). Requests are rate limited.",
    "Paid plans renew automatically until cancelled. If you downgrade, editable codes above the new limit become read-only but keep working."] },
  report: { title: "Report a code", body: [
    `If a code made with ${BRAND.name} leads somewhere harmful, email ${BRAND.supportEmail} with the short link (it looks like …/r/AbC123xYz9) and what you saw. We review reports and disable codes that break our terms.`] },
};

export function generateStaticParams() { return Object.keys(PAGES).map((page) => ({ page })); }

export default async function Legal({ params }: { params: Promise<{ page: string }> }) {
  const p = PAGES[(await params).page];
  if (!p) notFound();
  return (
    <div className="mx-auto max-w-2xl px-5 pb-14 pt-32">
      <h1 className="display text-4xl">{p.title}</h1>
      <div className="mt-6 space-y-4 text-muted">{p.body.map((b) => <p key={b}>{b}</p>)}</div>
    </div>
  );
}
