import { z } from "zod";

/** Homepage text, saved as the "home" setting. Shared by the public site, the editor and the server check. */
const text = (max: number) => z.string().trim().max(max);
export const homeSchema = z.object({
  hero_eyebrow: text(60), hero_title: text(160), hero_highlight: text(80), hero_text: text(500),
  stats: z.array(z.object({ value: text(16), label: text(40) })).max(3),
  about_heading: text(160), about_text: text(3000), about_points: z.array(text(200)).max(12),
  services_heading: text(160), services_intro: text(500),
  projects_heading: text(160), projects_intro: text(500),
  products_heading: text(160),
  testimonials_heading: text(160), testimonials_intro: text(500),
  faqs_heading: text(160), faqs_intro: text(500),
  contact_heading: text(160), contact_intro: text(500),
});
export type HomeContent = z.infer<typeof homeSchema>;

/** The approved design's own wording. Used until the owner saves something else. */
export const HOME_DEFAULTS: HomeContent = {
  hero_eyebrow: "MAPPING THE FUTURE",
  hero_title: "Inspiring Your Imagination With Precision",
  hero_highlight: "Imagination",
  hero_text: "Industry-leading surveying, GIS management, and environmental design services powered by cutting-edge engineering.",
  // Facts from the company's registration. The owner can replace them with project or experience figures.
  stats: [{ value: "2026", label: "Year registered" }, { value: "Ikeja", label: "Lagos office" }, { value: "3", label: "Core values" }],
  about_heading: "Built on accuracy. Driven by innovation.",
  about_text: "We deliver dependable surveying and geospatial solutions that help people and organisations make confident decisions about land, infrastructure and the environment.",
  about_points: ["Experienced technical professionals", "Modern surveying and geospatial technology", "Reliable deliverables and clear communication"],
  services_heading: "Our Core Expertise",
  services_intro: "We combine traditional surveying excellence with modern software engineering to deliver comprehensive geomatics solutions.",
  projects_heading: "Our Featured Projects",
  projects_intro: "Discover how we apply our expertise in geomatics and engineering to solve complex challenges across various sectors.",
  products_heading: "Surveying Equipment & Products",
  testimonials_heading: "Trusted by our clients",
  testimonials_intro: "What working with our team means to the people we serve.",
  faqs_heading: "Frequently asked questions",
  faqs_intro: "Quick answers to common questions about our services.",
  contact_heading: "Have a project in mind?",
  contact_intro: "Tell us what you are planning. Our team will get back to discuss your surveying, mapping or geospatial requirements.",
};

/** Saved text with the defaults filled in. Anything malformed falls back to its default. */
export function parseHome(raw: unknown): HomeContent {
  const saved = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const result = { ...HOME_DEFAULTS } as Record<string, unknown>;
  for (const [key, field] of Object.entries(homeSchema.shape)) {
    const parsed = field.safeParse(saved[key]);
    if (parsed.success) result[key] = parsed.data;
  }
  return result as HomeContent;
}
