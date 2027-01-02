import Link from "next/link";
import { ContactSection } from "@/components/site/contact-section";
import { Eyebrow, SectionIntro } from "@/components/site/eyebrow";
import { FaqList } from "@/components/site/faq-list";
import { ProductCard, type ProductSummary } from "@/components/site/product-card";
import { ProjectsCarousel } from "@/components/site/projects-carousel";
import { ServicesGrid } from "@/components/site/services-grid";
import { CurrencyPicker } from "@/components/currency-picker";
import { PageSections } from "@/components/page-sections";
import { SiteShell } from "@/components/site-shell";
import { buttonVariants } from "@/components/ui/button";
import { getPage, pageMetadata } from "@/lib/pages";
import { getPricing } from "@/lib/price";
import { getFaqs, getProjects, getServices, getSite, getTestimonials } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const generateMetadata = () => pageMetadata("");

const HOME_PRODUCTS = 6;

/** Draws the chosen word of the heading in blue. */
function HeroTitle({ title, highlight }: { title: string; highlight: string }) {
  const at = highlight ? title.toLowerCase().indexOf(highlight.toLowerCase()) : -1;
  if (at < 0) return <>{title}</>;
  return <>{title.slice(0, at)}<em className="not-italic text-emphasis">{title.slice(at, at + highlight.length)}</em>{title.slice(at + highlight.length)}</>;
}

export default async function Home() {
  const db = await createClient();
  const [site, services, projects, testimonials, faqs, page, pricing, { data: products, count: productCount }] = await Promise.all([
    getSite(), getServices(), getProjects(), getTestimonials(), getFaqs(), getPage(""), getPricing(),
    db.from("products").select("*,product_categories(name)", { count: "exact" }).eq("is_published", true).order("is_featured", { ascending: false }).order("sort_order").limit(HOME_PRODUCTS),
  ]);
  const { home } = site;
  const stats = home.stats.filter(s => s.value && s.label);
  // The approved design has its own banner. Any other section the owner added to the Home page still shows.
  const extra = page?.sections?.filter(s => s.type !== "hero");

  return <SiteShell><main>
    <section className="relative flex items-center overflow-hidden bg-[linear-gradient(110deg,#fff_55%,#f6f9ff)] phone:bg-[linear-gradient(180deg,#fff_0%,#f7faff_100%)]">
      <div className="wrap relative z-[1] animate-hero-enter py-[clamp(58px,9vw,105px)] phone:pb-[66px] phone:pt-[58px]">
        {home.hero_eyebrow && <Eyebrow>◉ &nbsp; {home.hero_eyebrow}</Eyebrow>}
        <h1 className="my-6 max-w-[820px] text-[clamp(38px,7vw,72px)] font-bold leading-[1.08] tracking-[-1.7px] [overflow-wrap:break-word] phone:my-5 phone:max-w-full phone:text-[clamp(37px,10.3vw,48px)] phone:tracking-[-1.5px] mini:text-[36px]"><HeroTitle title={home.hero_title} highlight={home.hero_highlight} /></h1>
        {home.hero_text && <p className="mb-[34px] mt-0 max-w-[760px] text-[clamp(16px,2vw,20px)] leading-[1.65] text-muted phone:mb-[26px] phone:text-[17px] phone:leading-[1.62]">{home.hero_text}</p>}
        <div className="flex flex-wrap gap-4 phone:grid phone:max-w-[320px] phone:grid-cols-1 phone:gap-3">
          {!!services.length && <a className={buttonVariants()} href="#services">Explore Services&nbsp; →</a>}
          <a className={buttonVariants({ variant: "secondary" })} href="#contact">Contact Us</a>
        </div>
      </div>
      <div aria-hidden="true" className="absolute -right-[120px] top-20 size-[400px] animate-orb-float rounded-full bg-[radial-gradient(circle,#e5efff_0,#f5f8ff_55%,transparent_70%)] tab:-right-[250px] tab:top-5 phone:-right-[180px] phone:top-[30px] phone:size-[250px]" />
    </section>

    {!!stats.length && <section aria-label="At a glance" className="border-t border-[#f0f2f6] bg-white">
      <div className="wrap grid py-[35px] tab:py-[25px] phone:py-6" style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` }}>
        {stats.map((s, i) => <div key={i} data-reveal className="min-w-0 border-r border-[#e5e7eb] px-[30px] first:pl-0 last:border-r-0 tab:px-[10px] tab:first:pl-0 phone:px-[9px] phone:first:pl-0">
          <b className="block text-[clamp(23px,3vw,32px)] leading-[1.2] phone:text-[clamp(21px,6vw,27px)]">{s.value}</b>
          <span className="block text-[13px] uppercase leading-[1.35] tracking-[1px] text-muted tab:text-[10px] tab:tracking-[.4px] phone:text-[9px] phone:leading-[1.3] phone:tracking-[.25px] mini:text-[8px]">{s.label}</span>
        </div>)}
      </div>
    </section>}

    {(home.about_heading || home.about_text) && <section id="about-us" className="section bg-white"><div className="wrap grid grid-cols-[1fr_1.15fr] items-start gap-[clamp(28px,6vw,90px)] tab:grid-cols-1 tab:gap-3">
      <div><Eyebrow>WHO WE ARE</Eyebrow><h2 className="mx-0 my-[18px] text-[clamp(30px,4vw,46px)] font-bold leading-[1.15] tracking-[-1.2px]">{home.about_heading}</h2></div>
      <div>
        <p className="prose mb-[22px] mt-0 text-[clamp(17px,2vw,20px)] leading-[1.8] text-muted">{home.about_text}</p>
        {!!home.about_points.length && <ul className="m-0 grid list-none gap-3 p-0">{home.about_points.filter(Boolean).map((p, i) => <li key={i} className="rounded-xl bg-soft px-4 py-[13px] font-[650] text-body"><span aria-hidden="true">✓ &nbsp;</span>{p}</li>)}</ul>}
      </div>
    </div></section>}

    {!!services.length && <section id="services" className="section bg-soft"><div className="wrap">
      <SectionIntro eyebrow="WHAT WE DO" title={home.services_heading} text={home.services_intro} />
      <ServicesGrid services={services} />
    </div></section>}

    {!!projects.length && <section id="projects" className="section bg-soft"><div className="wrap">
      <ProjectsCarousel heading={home.projects_heading} intro={home.projects_intro} projects={projects} perPage={site.projectCount} />
    </div></section>}

    {!!products?.length && <section id="products" className="section bg-white"><div className="wrap">
      <Eyebrow>EQUIPMENT CATALOGUE</Eyebrow>
      <h2 className="section-title">{home.products_heading}</h2>
      {(products as ProductSummary[]).some(p => pricing.price(p)) && <CurrencyPicker current={pricing.currency} options={pricing.options} />}
      <div className="grid grid-cols-3 gap-[22px] tab:grid-cols-1">{(products as ProductSummary[]).map(p => <ProductCard key={p.id} product={p} pricing={pricing} whatsapp={site.whatsapp} />)}</div>
      {(productCount || 0) > HOME_PRODUCTS && <p className="mb-0 mt-8 text-center"><Link href="/products" className="inline-flex min-h-[44px] items-center font-extrabold text-emphasis">View all products&nbsp; →</Link></p>}
    </div></section>}

    {!!testimonials.length && <section id="testimonials" className="section bg-soft"><div className="wrap">
      <SectionIntro eyebrow="CLIENT FEEDBACK" title={home.testimonials_heading} text={home.testimonials_intro} />
      <div className="grid grid-cols-3 gap-5 tab:grid-cols-1">{testimonials.map(t => <figure key={t.id} className="m-0 min-w-0 rounded-[22px] border border-[#e6ebf3] bg-white p-[26px] shadow-[0_10px_28px_#14233b08]">
        <div aria-hidden="true" className="font-[Georgia,serif] text-[52px] leading-[.8] text-[#2b72e8]">“</div>
        <blockquote className="prose mx-0 my-4 min-h-[110px] leading-[1.75] text-[#475467] tab:min-h-0">{t.quote}</blockquote>
        <figcaption><b className="block">{t.name}</b>{t.role && <small className="mt-[3px] block text-[13px] text-muted">{t.role}</small>}</figcaption>
      </figure>)}</div>
    </div></section>}

    {!!faqs.length && <section id="faqs" className="section bg-white"><div className="wrap">
      <SectionIntro eyebrow="HELP & INFORMATION" title={home.faqs_heading} text={home.faqs_intro} />
      <FaqList faqs={faqs} />
    </div></section>}

    <PageSections sections={extra} />
    <ContactSection />
  </main></SiteShell>;
}
