import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Crosshair } from "lucide-react";
import { CurrencyPicker } from "@/components/currency-picker";
import { Price } from "@/components/price";
import { enquiryLink } from "@/components/site/product-card";
import { SiteShell } from "@/components/site-shell";
import { buttonVariants } from "@/components/ui/button";
import { getPricing } from "@/lib/price";
import { getSite } from "@/lib/site";
import { toSpecifications } from "@/lib/specifications";
import { createClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
const load = cache(async (slug: string) => {
  const { data } = await (await createClient()).from("products").select("*,product_categories(name)").eq("slug", slug).eq("is_published", true).maybeSingle();
  return data;
});
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await load((await params).slug);
  return p ? { title: p.seo_title || p.name, description: p.seo_description || p.short_description || undefined } : {};
}

export default async function ProductDetail({ params }: Props) {
  const p = await load((await params).slug);
  if (!p) notFound();
  const db = await createClient();
  const [site, pricing, { data: related }] = await Promise.all([
    getSite(), getPricing(),
    p.category_id ? db.from("products").select("id,name,slug,main_image").eq("is_published", true).eq("category_id", p.category_id).neq("id", p.id).order("sort_order").limit(4) : Promise.resolve({ data: null }),
  ]);
  const specs = toSpecifications(p.specifications);
  return <SiteShell><main className="section bg-white"><div className="wrap">
    <Link href="/products" className="mb-4 inline-flex min-h-[44px] items-center font-bold text-emphasis">← All products</Link>
    <div className="grid grid-cols-2 gap-[clamp(28px,5vw,60px)] tab:grid-cols-1">
      <div className="min-w-0">
        {p.main_image
          ? <img src={p.main_image} alt={p.name} className="block w-full rounded-[22px] bg-[#edf3fa]" />
          : <div aria-hidden="true" className="grid h-[clamp(200px,34vw,380px)] place-items-center rounded-[22px] bg-[linear-gradient(135deg,#eaf2ff,#f7faff)] text-[#2456ad]"><Crosshair size={72} /></div>}
        {!!p.gallery_images?.length && <div className="mt-3 grid grid-cols-3 gap-3">{p.gallery_images.map((url: string, i: number) => <a key={url} href={url} target="_blank" rel="noopener noreferrer"><img src={url} alt={`${p.name}, photo ${i + 2}`} loading="lazy" className="block h-24 w-full rounded-xl object-cover" /></a>)}</div>}
      </div>
      <div className="min-w-0">
        {p.product_categories?.name && <span className="text-[12px] font-extrabold uppercase tracking-[1.1px] text-emphasis">{p.product_categories.name}</span>}
        <h1 className="my-3 text-[clamp(28px,4vw,42px)] leading-[1.15] tracking-[-1px] [overflow-wrap:anywhere]">{p.name}</h1>
        {p.short_description && <p className="text-[18px] text-muted">{p.short_description}</p>}
        <div className="text-[1.4rem]"><Price product={p} pricing={pricing} detailed /></div>
        {p.show_price && p.price != null && <CurrencyPicker current={pricing.currency} options={pricing.options} />}
        {p.brand && <p>Brand: {p.brand}</p>}<p>Stock: {p.stock_status}</p>
        {p.full_description && <p className="prose text-body">{p.full_description}</p>}
        {!!p.features?.length && <><h2 className="text-[20px]">Features</h2><ul className="pl-5">{p.features.map((f: string) => <li key={f}>{f}</li>)}</ul></>}
        <div className="mt-6 flex flex-wrap gap-3">
          {site.whatsapp && <a className={buttonVariants()} {...enquiryLink(site.whatsapp, p)}>Enquire on WhatsApp</a>}
          <a className={buttonVariants({ variant: "secondary" })} href={`/contact?product=${encodeURIComponent(p.slug)}`}>Request a quotation</a>
        </div>
      </div>
    </div>
    {!!specs.length && <div className="mt-12"><h2 className="section-title">Specifications</h2><table className="w-full border-collapse"><tbody>{specs.map(({ name, value }, i) => <tr key={i}><th className="border-b p-3 text-left align-top">{name}</th><td className="border-b p-3 [overflow-wrap:anywhere]">{value}</td></tr>)}</tbody></table></div>}
    {!!related?.length && <div className="mt-12"><h2 className="section-title">Related products</h2><div className="grid grid-cols-4 gap-4 tab:grid-cols-2">{related.map(r => <a className="min-w-0 overflow-hidden rounded-2xl border border-[#edf0f5]" href={`/products/${r.slug}`} key={r.id}>{r.main_image && <img className="block h-32 w-full object-cover" src={r.main_image} alt="" loading="lazy" />}<div className="p-3 font-bold [overflow-wrap:anywhere]">{r.name}</div></a>)}</div></div>}
  </div></main></SiteShell>;
}
