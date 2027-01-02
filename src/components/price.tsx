import type { PricedProduct, Pricing } from "@/lib/price";

/** A product price in the visitor's currency, with any sale price, unit and naira equivalent. */
export function Price({ product, pricing, detailed }: { product: PricedProduct; pricing: Pricing; detailed?: boolean }) {
  const p = pricing.price(product);
  if (!p) return <div className="price"><b>Request Price</b></div>;
  return <div className="price">
    {p.startsFrom && <span className="muted">From </span>}
    <b>{p.now}</b>{p.unit && <span className="muted"> {p.unit}</span>}
    {p.was && <> <s className="muted" aria-label={`Was ${p.was}`}>{p.was}</s> <span className="sale-tag">Sale</span></>}
    {detailed && p.naira && p.naira !== p.now && <p className="muted price-note">Main price: {p.naira}. The converted amount is approximate.</p>}
    {detailed && p.saleEnds && <p className="muted price-note">Sale ends {new Date(`${p.saleEnds}T12:00:00Z`).toLocaleDateString("en-GB", { dateStyle: "long" })}.</p>}
  </div>;
}
