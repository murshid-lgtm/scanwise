import { and, asc, eq, inArray } from "drizzle-orm";
import { db, diningTables, codes } from "@/db";
import { requireOwnedRestaurant } from "@/lib/restaurant/access";
import { shortUrl } from "@/lib/codes";
import { renderSvg, type Design } from "@/lib/qr/render";
import { PrintButton } from "@/components/rest/ui";

export const metadata = { title: "Table cards" };

export default async function PrintTables({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { restaurant: r } = await requireOwnedRestaurant(rid);
  const list = await db.select().from(diningTables).where(and(eq(diningTables.restaurantId, rid), eq(diningTables.active, true))).orderBy(asc(diningTables.sortOrder));
  const cs = list.length ? await db.select().from(codes).where(inArray(codes.id, list.map((t) => t.codeId).filter(Boolean) as string[])) : [];
  return (
    <main className="mx-auto max-w-[210mm] p-6 print:p-0">
      <div className="mb-6 flex items-center justify-between print:hidden">
        <p className="text-sm text-muted">A4, 6 cards per page. Cut along the lines and fold, or stick on the table.</p>
        <PrintButton label="Print cards" />
      </div>
      <div className="grid grid-cols-2 gap-0 print:gap-0">
        {list.map((t) => {
          const c = cs.find((x) => x.id === t.codeId);
          if (!c?.slug) return null;
          const svg = renderSvg(shortUrl(c.slug), { ...(c.design as Design), frame: "none" }, { size: 220 }).svg;
          return (
            <div key={t.id} className="flex h-[95mm] break-inside-avoid flex-col items-center justify-center border border-dashed border-ink/25 p-4 text-center">
              <p className="text-lg font-semibold">{r.name}</p>
              {r.nameAr && <p dir="rtl" className="text-sm text-muted">{r.nameAr}</p>}
              <div className="my-3 [&>svg]:h-[48mm] [&>svg]:w-[48mm]" dangerouslySetInnerHTML={{ __html: svg }} />
              <p className="text-base font-semibold">Scan to see the menu, order and pay</p>
              <p dir="rtl" className="text-base font-semibold">امسح الرمز لعرض القائمة والطلب والدفع</p>
              <p className="mt-2 rounded-full bg-ink px-4 py-1 text-sm font-semibold text-white">{t.label}</p>
            </div>
          );
        })}
      </div>
    </main>
  );
}
