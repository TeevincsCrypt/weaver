import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WEAVER: every memory deserves to be heard",
  description: "Say or write a memory. WEAVER turns it into a short story, narrated in your language, with a film to share with your family.",
};
export const viewport: Viewport = { themeColor: "#f4ead9" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
