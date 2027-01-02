import type { Metadata } from "next";
import { CurrencyPicker } from "@/components/currency-picker";
import { PageBanner } from "@/components/site/page-banner";
import { ProductCard, type ProductSummary } from "@/components/site/product-card";
import { SiteShell } from "@/components/site-shell";
import { getPricing } from "@/lib/price";
import { getSite } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Products" };

export default async function Products() {
  const db = await createClient();
  const [site, pricing, { data }] = await Promise.all([getSite(), getPricing(), db.from("products").select("*,product_categories(name)").eq("is_published", true).order("sort_order")]);
  const products = (data || []) as ProductSummary[];
  return <SiteShell><main>
    <PageBanner title={site.home.products_heading || "Products"} text="Explore equipment and tools from our catalogue." />
    <section className="section bg-white"><div className="wrap">
      {products.length ? <><CurrencyPicker current={pricing.currency} options={pricing.options} />
        <div className="grid grid-cols-3 gap-[22px] tab:grid-cols-1">{products.map(p => <ProductCard key={p.id} product={p} pricing={pricing} whatsapp={site.whatsapp} />)}</div></>
        : <p className="m-0 text-muted">Our catalogue will be listed here soon. Please contact us for equipment enquiries.</p>}
    </div></section>
  </main></SiteShell>;
}
