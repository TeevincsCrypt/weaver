import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="inline-flex min-h-11 items-center gap-2.5" aria-label="WEAVER home">
      <svg viewBox="8 16 48 34" className="h-6 w-8" aria-hidden><path d="M12 22 L22 44 L32 24 L42 44 L52 22" fill="none" stroke="#a94b30" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="9 6.5" /></svg>
      <span className="font-serif text-2xl leading-none">WEAVER</span>
    </Link>
  );
}
