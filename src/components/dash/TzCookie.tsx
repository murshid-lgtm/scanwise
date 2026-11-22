"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
/** Stores the viewer's time zone so server-side charts bucket days correctly. */
export function TzCookie() {
  const router = useRouter();
  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!document.cookie.includes(`tz=${encodeURIComponent(tz)}`)) {
      document.cookie = `tz=${encodeURIComponent(tz)};path=/;max-age=31536000;samesite=lax`;
      router.refresh();
    }
  }, [router]);
  return null;
}
