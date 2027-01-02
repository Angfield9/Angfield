import type { PricedProduct, Pricing } from "@/lib/price";

/** A product price in the visitor's currency, with any sale price, unit and naira equivalent. */
export function Price({ product, pricing, detailed }: { product: PricedProduct; pricing: Pricing; detailed?: boolean }) {
  const p = pricing.price(product);
  if (!p) return <div className="my-[10px]"><b>Request Price</b></div>;
  return <div className="my-[10px]">
    {p.startsFrom && <span className="text-muted">From </span>}
    <b className="text-[1.1em]">{p.now}</b>{p.unit && <span className="text-muted"> {p.unit}</span>}
    {p.was && <> <s className="text-muted" aria-label={`Was ${p.was}`}>{p.was}</s> <span className="rounded-full bg-[#b42318] px-2 py-[3px] align-middle text-[11px] font-bold text-white">Sale</span></>}
    {detailed && p.naira && p.naira !== p.now && <p className="mb-0 mt-[6px] text-[14px] text-muted">Main price: {p.naira}. The converted amount is approximate.</p>}
    {detailed && p.saleEnds && <p className="mb-0 mt-[6px] text-[14px] text-muted">Sale ends {new Date(`${p.saleEnds}T12:00:00Z`).toLocaleDateString("en-GB", { dateStyle: "long" })}.</p>}
  </div>;
}
