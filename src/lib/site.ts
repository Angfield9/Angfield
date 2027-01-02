import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { parseHome } from "@/lib/home";
import { whatsappNumber } from "@/lib/phone";
import { isWebLink, parseAnnouncement, SOCIALS } from "@/lib/site-settings";

export type Service = { id: string; title: string; description: string | null; icon: string; image_url: string | null };
export type Testimonial = { id: string; name: string; role: string | null; quote: string };
export type Faq = { id: string; question: string; answer: string };
export type Project = {
  id: string; title: string; slug: string; category: string | null; location: string | null; client: string | null; project_year: number | null;
  summary: string | null; overview: string | null; scope: string | null; outcomes: string[]; cover_image: string | null; gallery_images: string[];
};

const strings = (v: unknown) => Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && !!x.trim()) : [];
const str = (v: unknown) => typeof v === "string" || typeof v === "number" ? String(v).trim() : "";

/** Public settings, read once per request. */
export const getSite = cache(async () => {
  const db = await createClient();
  const { data } = await db.from("settings").select("key,value");
  const s: Record<string, unknown> = Object.fromEntries((data || []).map(x => [x.key, x.value]));
  const social = (s.social_links && typeof s.social_links === "object" ? s.social_links : {}) as Record<string, unknown>;
  return {
    company: str(s.company_name) || "Company Name",
    logo: str(s.logo_url), phone: str(s.phone), email: str(s.email), address: str(s.address), hours: str(s.business_hours), footerText: str(s.footer_text),
    whatsapp: whatsappNumber(s.whatsapp),
    primary: str(s.primary_color), accent: str(s.accent_color),
    announcement: parseAnnouncement(s.announcement),
    socials: SOCIALS.flatMap(x => isWebLink(social[x.key]) ? [{ label: x.label, href: social[x.key] as string }] : []),
    projectCount: Math.min(24, Math.max(1, Math.floor(Number(s.project_display_count)) || 4)),
    home: parseHome(s.home),
  };
});
export type Site = Awaited<ReturnType<typeof getSite>>;

// Signed-in owners may read drafts, so every query also asks for published rows itself.
export const getServices = cache(async (): Promise<Service[]> => {
  const { data } = await (await createClient()).from("services").select("id,title,description,icon,image_url").eq("is_published", true).order("sort_order").order("title");
  return data || [];
});
export const getTestimonials = cache(async (): Promise<Testimonial[]> => {
  const { data } = await (await createClient()).from("testimonials").select("id,name,role,quote").eq("is_published", true).order("sort_order").limit(12);
  return data || [];
});
export const getFaqs = cache(async (): Promise<Faq[]> => {
  const { data } = await (await createClient()).from("faqs").select("id,question,answer").eq("is_published", true).order("sort_order").limit(40);
  return data || [];
});
export const getProjects = cache(async (): Promise<Project[]> => {
  const { data } = await (await createClient()).from("projects").select("*").eq("is_published", true).order("sort_order").order("title").limit(200);
  return (data || []).map(toProject);
});
export const toProject = (p: Record<string, unknown>): Project => ({
  id: String(p.id), title: str(p.title), slug: str(p.slug), category: str(p.category) || null, location: str(p.location) || null, client: str(p.client) || null,
  project_year: Number(p.project_year) || null, summary: str(p.summary) || null, overview: str(p.overview) || null, scope: str(p.scope) || null, outcomes: strings(p.outcomes),
  cover_image: str(p.cover_image) || null, gallery_images: strings(p.gallery_images),
});

export type NavLink = { href: string; label: string };
/** Menu links. A section with nothing published is left out, so no link leads nowhere. */
export const getNav = cache(async (): Promise<NavLink[]> => {
  const db = await createClient();
  const [services, projects, testimonials, faqs, { count: products }, { data: pages }] = await Promise.all([
    getServices(), getProjects(), getTestimonials(), getFaqs(),
    db.from("products").select("id", { count: "exact", head: true }).eq("is_published", true),
    db.from("pages").select("title,slug").eq("is_published", true).order("menu_order"),
  ]);
  const builtIn = ["", "about", "services", "projects", "products", "contact"];
  return [
    { href: "/#about-us", label: "About" },
    ...(services.length ? [{ href: "/#services", label: "Services" }] : []),
    ...(projects.length ? [{ href: "/#projects", label: "Projects" }] : []),
    ...(products ? [{ href: "/#products", label: "Products" }] : []),
    ...(testimonials.length ? [{ href: "/#testimonials", label: "Testimonials" }] : []),
    ...(faqs.length ? [{ href: "/#faqs", label: "FAQs" }] : []),
    { href: "/#contact", label: "Contact" },
    // Extra pages the owner has made in the admin area.
    ...(pages || []).filter(p => !builtIn.includes(p.slug)).map(p => ({ href: `/${p.slug}`, label: p.title as string })),
  ];
});
