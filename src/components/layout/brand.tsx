import Link from "next/link";

/** Wordmark: a single droplet and the name, set in the display face. */
export function Brand({ href = "/dashboard" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 rounded-lg">
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
        <path d="M12 2.5c-3.6 4.6-6.5 8.4-6.5 12a6.5 6.5 0 0 0 13 0c0-3.6-2.9-7.4-6.5-12Z" fill="var(--sage)" />
        <path d="M9.2 15.6a3 3 0 0 0 2.8 2.4" stroke="var(--surface)" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      </svg>
      <span className="font-display text-[1.15rem] font-bold tracking-tight">skincare</span>
    </Link>
  );
}
