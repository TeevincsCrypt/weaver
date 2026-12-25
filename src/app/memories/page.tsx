import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Library } from "@/components/Library";

export const metadata: Metadata = { title: "My memories | WEAVER" };

export default function Memories() {
  return <div className="mx-auto max-w-6xl px-5 pb-20 sm:px-8"><Header here="memories" /><main><Library /></main></div>;
}
