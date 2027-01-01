import { SiteShell } from "@/components/site-shell";
import { PageSections } from "@/components/page-sections";
import { getPage, pageMetadata } from "@/lib/pages";
import ContactForm from "./contact-form";
export const dynamic = "force-dynamic";
export const generateMetadata = () => pageMetadata("contact", "Contact");

export default async function Contact() {
  const page = await getPage("contact");
  return <SiteShell><main>
    <section className="hero"><div className="container"><h1>{page?.title || "Contact"}</h1><p>Send an enquiry to our team.</p></div></section>
    <section className="section"><div className="container" style={{ maxWidth: 680 }}><ContactForm /></div></section>
    <PageSections sections={page?.sections} />
  </main></SiteShell>;
}
