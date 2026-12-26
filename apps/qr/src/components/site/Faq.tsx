"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BRAND } from "@core/lib/brand";
import { PLANS } from "@core/lib/plans";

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
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="space-y-3">
      {items.map(([q, a], i) => {
        const on = open === i;
        return (
          <div key={q} className={`rounded-lg transition-colors duration-300 ${on ? "bg-surface" : "bg-white ring-1 ring-border hover:ring-ink/20"}`}>
            <h3>
              <button type="button" aria-expanded={on} aria-controls={`faq-${q.length}-${i}`} onClick={() => setOpen(on ? null : i)}
                className="flex w-full items-center justify-between gap-6 px-6 py-5 text-left text-[17px] font-semibold">
                {q}
                <span aria-hidden className={`relative grid size-8 shrink-0 place-items-center rounded-full transition-colors duration-300 ${on ? "bg-ink text-white" : "bg-surface"}`}>
                  <span className="absolute h-[1.5px] w-3 bg-current" />
                  <span className={`absolute h-3 w-[1.5px] bg-current transition-transform duration-300 ${on ? "scale-y-0" : ""}`} />
                </span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {on && (
                <motion.div id={`faq-${q.length}-${i}`} key="a" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
                  <p className="max-w-[64ch] px-6 pb-6 text-muted">{a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
