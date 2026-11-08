import Link from "next/link";

/** Plain 404 — also served for hidden admin URLs so they are indistinguishable. */
export default function NotFound() {
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-6 text-center">
      <div className="hairline-grid pointer-events-none absolute inset-0" aria-hidden />
      <div className="relative">
        <p className="font-mono text-sm text-faint">404</p>
        <h1 className="mt-4 font-display text-[clamp(2.5rem,10vw,6rem)] font-bold uppercase leading-[0.9] tracking-[-0.04em]">
          Lost
          <br />
          <span className="text-gradient">in the lobby</span>
        </h1>
        <p className="mx-auto mt-6 max-w-sm text-muted">This page doesn&apos;t exist. Let&apos;s get you back to the games.</p>
        <Link href="/" className="clip-corner mt-10 inline-flex h-12 items-center bg-fg px-6 text-sm font-semibold text-ink">
          Back to store
        </Link>
      </div>
    </main>
  );
}
