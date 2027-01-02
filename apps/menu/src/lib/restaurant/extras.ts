import type { Restaurant, RestaurantExtras, DeliveryApp } from "@core/db";

export const DELIVERY_APPS: { id: DeliveryApp; name: string }[] = [
  { id: "talabat", name: "Talabat" }, { id: "snoonu", name: "Snoonu" }, { id: "keeta", name: "Keeta" }, { id: "other", name: "Other app" },
];
export const appName = (id: string | null | undefined) => DELIVERY_APPS.find((a) => a.id === id)?.name ?? (id || "");

export const EXTRAS_DEFAULTS: RestaurantExtras = {
  googleReviewUrl: "", feedback: true,
  waPhoneId: "", waToken: "", waBooking: true, waReady: true, waPoints: true,
  deliveryApps: {}, webhookSecret: "",
  paper: "80", autoPrintKitchen: false, printLogo: true,
  staffLocale: "en",
};
export const extrasOf = (r: Pick<Restaurant, "extras">): RestaurantExtras => ({ ...EXTRAS_DEFAULTS, ...(r.extras ?? {}) });
