import Link from "next/link";
import { SiteShell } from "@/components/site-shell";
import { PageSections } from "@/components/page-sections";
import { ProjectGrid } from "@/components/project-grid";
import { getPage, pageMetadata } from "@/lib/pages";
import { Price } from "@/components/price";
import { CurrencyPicker } from "@/components/currency-picker";
import { getPricing } from "@/lib/price";
import { createClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export const generateMetadata = () => pageMetadata("");

export default async function Home() {
  const db = await createClient();
  const [page, pricing, { data: projectSetting }, { data: featured }] = await Promise.all([
    getPage(""),
    getPricing(),
    db.from("settings").select("value").eq("key", "project_display_count").maybeSingle(),
    db.from("products").select("*").eq("is_published", true).eq("is_featured", true).order("sort_order").limit(8),
  ]);
  const projectCount = Math.min(24, Math.max(1, Math.floor(Number(projectSetting?.value)) || 4));
  // A visible "hero" section added in the admin area replaces the built-in banner.
  const hasCmsHero = !!page?.sections?.some((s: { type: string; is_visible: boolean }) => s.type === "hero" && s.is_visible);
  return <SiteShell><main>
    {!hasCmsHero && <section className="hero"><div className="container">
      <span className="eyebrow">Surveying • Geomatics • Geospatial</span>
      <h1>Precision data. Better decisions.</h1>
      <p>Explore professional surveying and geospatial services, equipment and project capabilities.</p>
      <Link className="btn" href="/contact">Talk to our team</Link>
    </div></section>}
    <PageSections sections={page?.sections} />
    <section id="projects" className="section"><div className="container">
      <h2>Our Work</h2>
      <p className="muted">Selected surveying and geospatial projects.</p>
      <ProjectGrid limit={projectCount} />
    </div></section>
    {!!featured?.length && <section className="section"><div className="container">
      <h2>Featured Products</h2>
      <CurrencyPicker current={pricing.currency} options={pricing.options} />
      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))" }}>
        {featured.map(p => <Link className="card" href={`/products/${p.slug}`} key={p.id}>
          {p.main_image && <img className="product-img" src={p.main_image} alt={p.name} />}
          <div style={{ padding: 18 }}>
            <h3>{p.name}</h3>
            <p className="muted">{p.short_description}</p>
            <Price product={p} pricing={pricing} />
          </div>
        </Link>)}
      </div>
    </div></section>}
  </main></SiteShell>;
}
