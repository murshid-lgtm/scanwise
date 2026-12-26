import "server-only";
import { createHmac, randomBytes, scrypt, timingSafeEqual } from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(scrypt) as (pw: string, salt: string, len: number) => Promise<Buffer>;
import { cookies } from "next/headers";

/** PINs are 4–6 digits, hashed with scrypt and a per-PIN salt. */
export async function hashPin(pin: string) {
  const salt = randomBytes(12).toString("base64url");
  return `${salt}:${(await scryptAsync(pin, salt, 32)).toString("base64url")}`;
}
export async function checkPin(pin: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const a = await scryptAsync(pin, salt, 32);
  const b = Buffer.from(hash, "base64url");
  return a.length === b.length && timingSafeEqual(a, b);
}
export const validPin = (pin: string) => /^\d{4,6}$/.test(pin);

const COOKIE = "sw_staff";
const TTL = 14 * 3600; // one long shift
type StaffToken = { sid: string; rid: string; exp: number };

const key = () => {
  const k = process.env.AUTH_SECRET;
  if (!k) throw new Error("AUTH_SECRET is not set");
  return k;
};
const sign = (body: string) => createHmac("sha256", key()).update("staff:" + body).digest("base64url");

export async function setStaffCookie(sid: string, rid: string) {
  const body = Buffer.from(JSON.stringify({ sid, rid, exp: Math.floor(Date.now() / 1000) + TTL } satisfies StaffToken)).toString("base64url");
  (await cookies()).set(COOKIE, `${body}.${sign(body)}`, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: TTL });
}
export async function clearStaffCookie() {
  (await cookies()).delete(COOKIE);
}
export async function readStaffCookie(): Promise<StaffToken | null> {
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return null;
  const [body, sig] = v.split(".");
  if (!body || !sig) return null;
  const want = Buffer.from(sign(body));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try {
    const t = JSON.parse(Buffer.from(body, "base64url").toString()) as StaffToken;
    return t.exp > Date.now() / 1000 ? t : null;
  } catch {
    return null;
  }
}
