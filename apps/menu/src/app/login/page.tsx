import { redirect } from "next/navigation";
import { menuUrl, signInUrl } from "@core/lib/apps";

/** Tablewise has no sign-in page of its own: one account, signed in on Scanwise, works for both. */
export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const path = next && next.startsWith("/") && !next.startsWith("//") ? next : "/restaurants";
  redirect(signInUrl(`${menuUrl()}${path}`));
}
