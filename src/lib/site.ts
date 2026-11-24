/** Public address of the site. Decorative QR codes encode real links here, so scanning them works. */
export const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://scanwise-preview.vercel.app").replace(/\/$/, "");
export const siteLink = (path = "/") => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
