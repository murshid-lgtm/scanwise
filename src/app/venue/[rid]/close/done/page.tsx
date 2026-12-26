import Link from "next/link";
export default async function Done({ params, searchParams }: { params: Promise<{ rid: string }>; searchParams: Promise<{ c?: string }> }) {
  const { rid } = await params;
  const { c } = await searchParams;
  return (
    <main className="mx-auto grid min-h-dvh max-w-md place-items-center p-6 text-center">
      <div><div className="mx-auto grid size-16 place-items-center rounded-full bg-accent text-3xl">✓</div><h1 className="display mt-4 text-3xl">Day closed</h1><p className="mt-2 text-muted">Z report {c ? `#${c} ` : ""}is saved. The owner can see it under Day close.</p><Link href={`/venue/${rid}`} className="btn-primary mt-6">Done</Link></div>
    </main>
  );
}
