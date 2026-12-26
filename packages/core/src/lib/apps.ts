// Where each app lives. Both apps read these, so links between them always point the right way.
const trim = (u: string) => u.replace(/\/+$/, "");

/** Scanwise (QR codes) — also hosts sign-in for both apps. */
export const qrUrl = () => trim(process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000");
/** Tablewise (restaurant menu, POS, accounting). */
export const menuUrl = () => trim(process.env.MENU_APP_URL || process.env.NEXT_PUBLIC_MENU_APP_URL || "http://localhost:3001");

/** Absolute URLs we may send people back to after signing in. */
export function isOurUrl(u: string) {
  try {
    const o = new URL(u).origin;
    return o === new URL(qrUrl()).origin || o === new URL(menuUrl()).origin;
  } catch {
    return false;
  }
}

/** Sign-in happens on Scanwise; `next` may be a path on Scanwise or a full Tablewise URL. */
export const signInUrl = (next: string) => `${qrUrl()}/login?next=${encodeURIComponent(next)}`;
