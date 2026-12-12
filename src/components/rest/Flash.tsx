export function Flash({ ok, error }: { ok?: string; error?: string }) {
  if (error) return <p role="alert" className="mb-4 rounded-lg bg-[#fde8e8] p-4 text-sm text-danger">{error}</p>;
  if (ok) return <p role="status" className="mb-4 rounded-lg bg-accent-soft p-4 text-sm">{ok}</p>;
  return null;
}
export type Flashy = Promise<{ ok?: string; error?: string }>;
