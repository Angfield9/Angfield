import type { Metadata, Viewport } from "next";
import "./globals.css";
import { PwaRegister } from "@/components/pwa-register";
import { getSite } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const { company, home } = await getSite();
  return { title: { default: company, template: `%s | ${company}` }, description: home.hero_text, manifest: "/manifest.webmanifest", icons: { icon: "/icons/icon-192.svg" } };
}
export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" data-scroll-behavior="smooth"><body>{children}<PwaRegister /></body></html>;
}
