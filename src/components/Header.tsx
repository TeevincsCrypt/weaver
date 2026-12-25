import Link from "next/link";
import { Logo } from "./Logo";

export function Header({ here }: { here?: "memories" }) {
  return (
    <header className="flex items-center justify-between gap-4 py-5">
      <Logo />
      <Link href="/memories" aria-current={here ? "page" : undefined} className="inline-flex min-h-11 items-center font-medium text-brown decoration-terracotta decoration-2 underline-offset-8 hover:underline aria-[current]:text-ink aria-[current]:underline">My memories</Link>
    </header>
  );
}
