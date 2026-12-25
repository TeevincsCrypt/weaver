import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { SavedMemory } from "@/components/SavedMemory";

export const metadata: Metadata = { title: "A saved memory | WEAVER" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <div className="mx-auto max-w-5xl px-5 pb-20 sm:px-8"><Header here="memories" /><main><SavedMemory id={(await params).id} /></main></div>;
}
