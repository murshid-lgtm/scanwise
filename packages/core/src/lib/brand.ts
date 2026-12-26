// The two products. Change a name or tagline here and it changes everywhere.
export const BRAND = {
  name: "Scanwise",
  tagline: "QR codes you can change after you print them.",
  shortHost: process.env.NEXT_PUBLIC_SHORT_HOST || "", // e.g. "go.scanwise.app"; empty = APP_URL
  supportEmail: "support@example.com",
};

export const MENU_BRAND = {
  name: "Tablewise",
  tagline: "Scan, order and pay at the table. Run the restaurant from one place.",
  supportEmail: BRAND.supportEmail,
};
