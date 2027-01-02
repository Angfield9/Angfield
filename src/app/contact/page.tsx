import { PageSections } from "@/components/page-sections";
import { ContactSection } from "@/components/site/contact-section";
import { SiteShell } from "@/components/site-shell";
import { getPage, pageMetadata } from "@/lib/pages";
import { createClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export const generateMetadata = () => pageMetadata("contact", "Contact");

export default async function Contact({ searchParams }: { searchParams: Promise<{ product?: string | string[] }> }) {
  const { product: slug } = await searchParams;
  // "Request a quotation" on a product page links here. Only a published product's name is used, never the raw address.
  const { data: product } = typeof slug === "string"
    ? await (await createClient()).from("products").select("name").eq("slug", slug).eq("is_published", true).maybeSingle()
    : { data: null };
  const page = await getPage("contact");
  return <SiteShell><main>
    <ContactSection as="h1" defaultService={product ? "Survey equipment" : undefined} defaultMessage={product ? `I would like a quotation for: ${product.name}.\nQuantity: 1\n` : undefined} />
    <PageSections sections={page?.sections} />
  </main></SiteShell>;
}
