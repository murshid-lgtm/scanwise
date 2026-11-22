import { BRAND } from "@/lib/brand";
import { PLANS } from "@/lib/plans";

export const FAQ: [string, string][] = [
  ["Will the code still scan with my logo in it?", "Yes. Adding a logo switches the code to its highest error correction, which lets roughly a quarter of it be covered and still read. Test with your own phone before printing anyway."],
  ["I printed 500 flyers and the link changed. Now what?", `If it's an editable code, open it in ${BRAND.name}, paste the new link and save. The flyers start pointing to the new page on the next scan. Static codes can't be changed, which is why we offer both.`],
  ["How small can I print a code?", "About 2 × 2 cm for short links, read from close up. For posters read from a distance, a rough rule is one tenth of the scanning distance. Use the SVG file so it stays sharp at any size."],
  ["Does someone need an app to scan it?", "No. The built-in camera on iPhones and on almost all Android phones reads QR codes."],
  ["What can I see about scans?", "When scans happen, what kind of device and browser, and the country when the network shares it. Link previews and crawlers are kept out of your totals. We don't record IP addresses."],
  ["What does a scanner see when they open my code?", `Your page, directly. ${BRAND.name} adds no ads or waiting screens. Phone numbers, contact cards, texts and emails open a small page with one button.`],
  ["Can I switch a code off without deleting it?", "Yes, pause it. Scanners see a short notice until you switch it back on. Deleting is permanent, and the short link is never reused."],
  ["How many codes can I make for free?", `${PLANS.free.dynamic} editable codes and as many static codes as you like (we keep up to 1,000 in your list). Scans are never limited.`],
  ["How do I close my account?", "Settings → Delete account. Your codes, logos and scan history are erased."],
];

export function Faq({ items = FAQ }: { items?: [string, string][] }) {
  return (
    <div className="mt-6 divide-y divide-border rounded-lg border border-border">
      {items.map(([q, a]) => (
        <details key={q} className="group p-5 [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold">
            {q}<span className="text-xl text-muted transition group-open:rotate-45" aria-hidden>+</span>
          </summary>
          <p className="mt-3 text-muted">{a}</p>
        </details>
      ))}
    </div>
  );
}
