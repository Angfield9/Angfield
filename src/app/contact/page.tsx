import { SiteShell } from "@/components/site-shell";
import { PageSections } from "@/components/page-sections";
import { getPage, pageMetadata } from "@/lib/pages";
import { createClient } from "@/lib/supabase/server";
import ContactForm from "./contact-form";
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
    <section className="hero"><div className="container"><h1>{page?.title || "Contact"}</h1><p>Send an enquiry to our team.</p></div></section>
    <section className="section"><div className="container" style={{ maxWidth: 680 }}><ContactForm defaultMessage={product ? `I would like a quotation for: ${product.name}.\nQuantity: 1\n` : ""} /></div></section>
    <PageSections sections={page?.sections} />
  </main></SiteShell>;
}
