"use client";
export function SignOut({ rid, className = "btn-secondary btn-sm" }: { rid: string; className?: string }) {
  return <button type="button" className={className} onClick={async () => { await fetch(`/api/venue/${rid}/logout`, { method: "POST" }); location.href = `/venue/${rid}/login`; }}>Sign out</button>;
}
