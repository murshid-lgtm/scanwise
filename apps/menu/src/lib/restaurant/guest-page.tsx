import "server-only";
import { headers } from "next/headers";
import type { Restaurant } from "@core/db";
import { loadMenu } from "./menu";
import { activeRules, offerPct, discounted, loyaltyOf } from "./offers";
import type { GCategory, GRestaurant } from "@/components/guest/GuestApp";
import type { Lang } from "./i18n";

export async function guestProps(r: Restaurant) {
  const menu = await loadMenu(r.id, r.timezone);
  const rules = await activeRules(r.id);
  const cats: GCategory[] = menu.map((c) => ({
    id: c.id, name: c.name, nameAr: c.nameAr, availableFrom: c.availableFrom, availableTo: c.availableTo, availableNow: c.availableNow,
    items: c.items.map((i) => { const pct = offerPct(rules, c.id, r.timezone); return {
      id: i.id, name: i.name, nameAr: i.nameAr, description: i.description, descriptionAr: i.descriptionAr, price: discounted(i.price, pct), wasPrice: pct ? i.price : null, offerPct: pct, image: i.image, tags: i.tags, calories: i.calories, soldOut: i.soldOut, featured: i.featured,
      groups: i.groups.map((g) => ({ id: g.id, name: g.name, nameAr: g.nameAr, minSelect: g.minSelect, maxSelect: g.maxSelect, options: g.options.map((o) => ({ id: o.id, name: o.name, nameAr: o.nameAr, price: o.price })) })),
    }; }),
  }));
  const rest: GRestaurant = { name: r.name, nameAr: r.nameAr, tagline: r.tagline, taglineAr: r.taglineAr, logo: r.logo, brandColor: r.brandColor, currency: r.currency, serviceBps: r.serviceBps, taxBps: r.taxBps, acceptingOrders: r.acceptingOrders, loyalty: (({ enabled, rewardPoints, rewardValue, pointsPerQar }) => ({ enabled, rewardPoints, rewardValue, pointsPerQar }))(loyaltyOf(r)) };
  const al = (await headers()).get("accept-language") ?? "";
  const lang: Lang = /^ar\b/i.test(al.trim()) ? "ar" : "en";
  return { menu: cats, restaurant: rest, lang };
}
