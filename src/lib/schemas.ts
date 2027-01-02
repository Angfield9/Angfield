import { z } from "zod";
import { CURRENCIES } from "@/lib/currencies";
import { homeSchema } from "@/lib/home";
import { isWebLink } from "@/lib/site-settings";

/** Server-side rules for everything the owner can save. Fields that are not listed here are dropped. */
const required = (max: number) => z.string().trim().min(1, "Fill in the required fields.").max(max);
const optional = (max: number) => z.string().trim().max(max).nullish().transform(v => v || null);
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "The web address may only use letters, numbers and dashes.").max(180);
const order = z.coerce.number().int().min(-100000).max(100000);
const money = z.coerce.number().finite().min(0).max(999999999999);
const nullableMoney = z.union([z.null(), money]);
const currency = z.string().refine(c => c in CURRENCIES, "Choose a currency from the list.");
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** Only images uploaded to this site's own storage may be saved. */
export const isSiteImage = (v: string) => v.startsWith(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/site-media/`) && !/[\s"'()<>\\]|\.\./.test(v);
const imageUrl = z.string().max(500).refine(isSiteImage, "Upload the image here instead of linking to another website.");
const image = z.union([imageUrl, z.literal(""), z.null()]).transform(v => v || null);
const gallery = z.array(imageUrl).max(24, "Use 24 gallery images at most.");
const link = z.union([z.literal(""), z.null(), z.string().trim().max(2048).refine(isWebLink, "Links must start with https://")]).transform(v => v || null);

export const recordSchemas = {
  services: z.object({ title: required(160), description: optional(1000), icon: z.string().regex(/^[a-z-]{1,30}$/), image_url: image, is_published: z.boolean(), sort_order: order }),
  testimonials: z.object({ name: required(120), role: optional(160), quote: required(1500), is_published: z.boolean(), sort_order: order }),
  faqs: z.object({ question: required(300), answer: required(3000), is_published: z.boolean(), sort_order: order }),
  projects: z.object({
    title: required(200), slug, category: optional(120), location: optional(200), client: optional(200), project_year: z.coerce.number().int().min(1900).max(2200).nullable(),
    summary: optional(1000), overview: optional(12000), scope: optional(6000), outcomes: z.array(z.string().trim().min(1).max(400)).max(20), cover_image: image, gallery_images: gallery,
    is_published: z.boolean(), sort_order: order,
  }),
  products: z.object({
    name: required(160), slug, short_description: optional(500), full_description: optional(12000), main_image: image, gallery_images: gallery,
    is_published: z.boolean(), is_featured: z.boolean(), sort_order: order, stock_status: z.enum(["In Stock", "Out of Stock", "On Request"]),
    show_price: z.boolean(), price: nullableMoney, price_currency: currency, price_unit: optional(40), price_from: z.boolean(), sale_price: nullableMoney, sale_ends: date.nullable(),
    brand: optional(120), category_id: z.uuid().nullable(),
    specifications: z.array(z.object({ name: required(120), value: required(500) })).max(60), features: z.array(z.string().trim().min(1).max(300)).max(60),
  }),
  product_categories: z.object({ name: required(120), slug, sort_order: order }),
  pages: z.object({ title: required(160), slug: z.union([z.literal(""), slug]), menu_order: order, is_published: z.boolean(), seo_title: optional(200), seo_description: optional(400) }),
  sections: z.object({
    page_id: z.uuid(), type: z.enum(["hero", "about", "services_grid", "featured_products", "projects_grid", "stats", "team", "testimonials", "gallery", "faq", "cta", "contact"]),
    title: optional(200), subtitle: optional(400), content: optional(12000), image_url: image, sort_order: order, is_visible: z.boolean(),
  }),
  items: z.object({ section_id: z.uuid(), title: required(160), description: optional(3000), image_url: image, link, sort_order: order, is_visible: z.boolean() }),
  quotes: z.object({
    status: z.enum(["Draft", "Sent", "Accepted", "Declined"]), customer_name: required(200), customer_phone: optional(60), customer_email: optional(200), customer_address: optional(400),
    title: optional(300), currency, lines: z.array(z.object({ description: required(500), qty: money, unit_price: money })).min(1).max(200),
    discount_percent: z.coerce.number().min(0).max(100), vat_percent: z.coerce.number().min(0).max(100), issue_date: date, valid_until: date.nullable(), notes: optional(5000), message_id: z.uuid().nullable(),
  }),
} as const;
export type RecordTable = keyof typeof recordSchemas;
export const isRecordTable = (t: unknown): t is RecordTable => typeof t === "string" && Object.hasOwn(recordSchemas, t);

const line = (max: number) => z.string().trim().max(max);
const colour = z.union([z.literal(""), z.string().regex(/^#[0-9a-f]{6}$/i)]);
const webLink = z.union([z.literal(""), z.string().trim().max(500).refine(isWebLink, "Links must start with https://")]);
export const settingsSchema = z.object({
  company_name: required(160), address: line(300), footer_text: line(300), phone: line(120), whatsapp: line(40),
  email: z.union([z.literal(""), z.email("Check the email address.").max(160)]), business_hours: line(600), primary_color: colour, accent_color: colour,
  project_display_count: z.coerce.number().int().min(1).max(24), logo_url: z.union([z.literal(""), imageUrl]),
  social_links: z.partialRecord(z.enum(["facebook", "instagram", "linkedin", "x", "youtube", "tiktok"]), webLink),
  announcement: z.object({ enabled: z.boolean(), text: line(160), link: webLink }),
  quote_defaults: z.object({ vat_percent: z.coerce.number().min(0).max(100), valid_days: z.coerce.number().int().min(1).max(365), notes: line(5000) }),
  currencies: z.object({
    auto: z.boolean(), round: z.number().positive().max(1000000), updated: z.string().max(40),
    list: z.array(z.object({ code: currency, rate: z.number().positive().finite(), visible: z.boolean() })).max(30),
  }),
  home: homeSchema,
});
export type SettingsInput = Partial<z.input<typeof settingsSchema>>;
