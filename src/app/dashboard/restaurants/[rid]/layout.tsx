import Link from "next/link";
import { requireOwnedRestaurant } from "@/lib/restaurant/access";
import { Icon } from "@/components/dash/icons";
import { RestNav } from "@/components/rest/RestNav";

export default async function RestaurantLayout({ children, params }: { children: React.ReactNode; params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { restaurant: r } = await requireOwnedRestaurant(rid);
  return (
    <div>
      <Link href="/dashboard/restaurants" className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink print:hidden"><Icon name="arrow" className="size-4 rotate-180" />Restaurants</Link>
      <div className="mb-4 flex flex-wrap items-center gap-4 print:hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {r.logo ? <img src={r.logo} alt="" className="size-14 rounded-lg object-cover" /> : <span className="grid size-14 place-items-center rounded-lg text-xl font-semibold" style={{ background: r.brandColor }}>{r.name.slice(0, 1)}</span>}
        <div className="min-w-0 flex-1">
          <h1 className="display truncate text-[clamp(28px,3.2vw,40px)]">{r.name}</h1>
          <p className="text-sm text-muted">{r.acceptingOrders ? "Taking orders" : "Orders paused"} · Service {r.serviceBps / 100}%{r.taxBps ? ` · Tax ${r.taxBps / 100}%` : ""}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`/venue/${r.id}/pos`} target="_blank" className="btn-dark btn-sm"><Icon name="wallet" className="size-4" />POS</a>
          <a href={`/venue/${r.id}/kitchen`} target="_blank" className="btn-secondary btn-sm"><Icon name="fire" className="size-4" />Kitchen</a>
          <a href={`/m/${r.slug}`} target="_blank" className="btn-secondary btn-sm"><Icon name="eye" className="size-4" />Guest menu</a>
        </div>
      </div>
      <RestNav rid={r.id} />
      <div className="mt-5">{children}</div>
    </div>
  );
}
