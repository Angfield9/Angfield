import Link from "next/link";
import type { CSSProperties } from "react";
import { createClient } from "@/lib/supabase/server";
import { whatsappNumber } from "@/lib/phone";
import { isWebLink, parseAnnouncement, SOCIALS } from "@/lib/site-settings";

const DEFAULT_PRIMARY = "#10243a";
const isHex = (v: unknown): v is string => typeof v === "string" && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(v);

/** Turns the CMS colour settings into the CSS variables used by globals.css. */
function themeVars(primary: unknown, accent: unknown) {
  const vars: Record<string, string> = {};
  if (isHex(primary) && primary.toLowerCase() !== DEFAULT_PRIMARY) {
    vars["--primary"] = primary;
    vars["--hero-mid"] = `color-mix(in srgb, ${primary} 86%, white)`;
    vars["--hero-end"] = `color-mix(in srgb, ${primary} 74%, white)`;
  }
  if (isHex(accent)) vars["--accent"] = accent;
  return vars as CSSProperties;
}

export async function SiteShell({ children }: { children: React.ReactNode }) {
  const db = await createClient();
  const [{ data: pages }, { data: settings }] = await Promise.all([
    db.from("pages").select("title,slug,menu_order").eq("is_published", true),
    db.from("settings").select("key,value"),
  ]);
  const s = Object.fromEntries((settings || []).map(x => [x.key, x.value]));
  const phone = whatsappNumber(s.whatsapp);
  const announcement = parseAnnouncement(s.announcement);
  const socials = SOCIALS.filter(x => isWebLink(s.social_links?.[x.key]));

  // Built-in pages are added only when the CMS has no page record for them, so nothing is listed twice.
  const builtIn = [
    { slug: "", title: "Home", menu_order: 0, href: "/" },
    { slug: "projects", title: "Projects", menu_order: 3, href: "/#projects" },
    { slug: "products", title: "Products", menu_order: 4, href: "/products" },
    { slug: "contact", title: "Contact", menu_order: 5, href: "/contact" },
  ];
  const links = [
    ...(pages || []).map(p => ({ ...p, href: `/${p.slug}` })),
    ...builtIn.filter(b => !pages?.some(p => p.slug === b.slug)),
  ].sort((a, b) => a.menu_order - b.menu_order);
  const nav = links.map(l => <Link key={l.slug} href={l.href}>{l.title}</Link>);

  return (
    <div style={themeVars(s.primary_color, s.accent_color)}>
      {announcement.enabled && announcement.text && <div className="announcement">
        {announcement.text}{isWebLink(announcement.link) && <> <a href={announcement.link}>Learn more</a></>}
      </div>}
      <header className="nav"><div className="container navinner">
        <Link href="/" className="brand">
          {s.logo_url
            ? <img src={String(s.logo_url)} alt={String(s.company_name || "Company logo")} style={{ maxHeight: 48, maxWidth: 180, objectFit: "contain" }} />
            : String(s.company_name || "Company Name")}
        </Link>
        <nav className="navlinks">{nav}</nav>
      </div></header>
      {children}
      <footer className="footer"><div className="container">
        <nav className="footer-links">{nav}</nav>
        <strong>{s.company_name || "Company Name"}</strong>
        <p>{s.address || "Company address"}</p>
        <p>{s.email || ""} {s.phone || ""}</p>
        {s.business_hours && <p className="prose">{String(s.business_hours)}</p>}
        {!!socials.length && <p className="social-links">{socials.map(x => <a key={x.key} href={s.social_links[x.key]} target="_blank" rel="noreferrer">{x.label}</a>)}</p>}
        <small>{s.footer_text || ""}</small>
      </div></footer>
      {phone && <a className="wa" href={`https://wa.me/${phone}`} target="_blank" rel="noreferrer">WhatsApp</a>}
    </div>
  );
}
