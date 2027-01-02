import Link from "next/link";
import { Crosshair } from "lucide-react";
import { Price } from "@/components/price";
import { cardHover } from "@/components/site/services-grid";
import type { PricedProduct, Pricing } from "@/lib/price";

export type ProductSummary = PricedProduct & { id: string; name: string; slug: string; short_description: string | null; main_image: string | null; product_categories?: { name: string } | null };

/** WhatsApp link that already names the product, or the enquiry form when no number is set. */
export const enquiryLink = (whatsapp: string, p: { name: string; slug: string }) => whatsapp
  ? { href: `https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hello, I would like to request the price and details for ${p.name}.`)}`, target: "_blank", rel: "noopener noreferrer" }
  : { href: `/contact?product=${encodeURIComponent(p.slug)}` };

export function ProductCard({ product: p, pricing, whatsapp }: { product: ProductSummary; pricing: Pricing; whatsapp: string }) {
  const priced = !!pricing.price(p);
  return <article data-reveal className={`flex min-w-0 flex-col overflow-hidden rounded-3xl border border-[#edf0f5] bg-white shadow-[0_12px_30px_#172b4d08] ${cardHover}`}>
    <Link href={`/products/${p.slug}`} tabIndex={-1} aria-hidden="true" className="block overflow-hidden">
      {p.main_image
        ? <img src={p.main_image} alt="" loading="lazy" className="block h-[230px] w-full bg-[#edf3fa] object-cover transition-transform duration-[600ms] ease-in-out hover:scale-[1.035] card:h-[190px]" />
        : <div className="grid h-[180px] place-items-center bg-[linear-gradient(135deg,#eaf2ff,#f7faff)] text-[#2456ad]"><Crosshair size={48} /></div>}
    </Link>
    <div className="flex flex-1 flex-col items-start p-6 card:p-[19px]">
      <div><span className="text-[12px] font-extrabold uppercase tracking-[1.1px] text-emphasis phone:text-[10px] phone:tracking-[.8px]">{p.product_categories?.name || "Surveying equipment"}</span></div>
      <h3 className="mb-2 mt-0 text-[20px] [overflow-wrap:anywhere]"><Link href={`/products/${p.slug}`} className="hover:text-emphasis">{p.name}</Link></h3>
      {p.short_description && <p className="m-0 text-muted [overflow-wrap:anywhere]">{p.short_description}</p>}
      {priced && <Price product={p} pricing={pricing} />}
      <a {...enquiryLink(whatsapp, p)} aria-label={`${priced ? "Enquire about" : "Request the price of"} ${p.name}`}
        className="mt-3 inline-flex min-h-12 items-center justify-between gap-7 rounded-full bg-primary px-[18px] py-[13px] font-bold text-white transition duration-[280ms] hover:-translate-y-[3px] hover:shadow-[0_14px_30px_#174ca52b] card:w-full">
        {priced ? "Enquire" : "Request Price"}<span aria-hidden="true" className="text-[1.2rem]">↗</span></a>
    </div>
  </article>;
}
