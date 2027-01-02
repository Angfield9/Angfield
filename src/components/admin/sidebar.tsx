"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  ["/admin", "Overview"], ["/admin/messages", "Messages"], ["/admin/homepage", "Homepage"], ["/admin/services", "Services"], ["/admin/projects", "Projects"], ["/admin/products", "Products"],
  ["/admin/categories", "Product categories"], ["/admin/testimonials", "Testimonials"], ["/admin/faqs", "FAQs"], ["/admin/quotes", "Quotations"], ["/admin/currencies", "Currencies"],
  ["/admin/pages", "Other pages"], ["/admin/settings", "Settings"], ["/admin/audit", "Audit log"], ["/admin/security", "Account security"],
];

/** The menu is left out of the sign-in pages, so they give nothing away. */
export function AdminFrame({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  if (path === "/admin/login") return <main className="admin-main">{children}</main>;
  return <div className="admin-shell"><aside className="sidebar"><h2>Owner CMS</h2><nav aria-label="Admin">{LINKS.map(([href, label]) =>
    <Link key={href} href={href} aria-current={path === href || (href !== "/admin" && path.startsWith(`${href}/`)) ? "page" : undefined}>{label}</Link>)}<Link href="/">View website</Link></nav></aside><main className="admin-main">{children}</main></div>;
}
