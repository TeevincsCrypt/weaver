import type { Metadata } from "next";
import { Logo } from "@/components/Logo";
import { Studio } from "@/components/Studio";

export const metadata: Metadata = { title: "Create a story | WEAVER" };

export default function Create() {
  return <div className="mx-auto max-w-3xl px-5 pb-20 sm:px-8"><header className="py-5"><Logo /></header><main><Studio /></main></div>;
}
