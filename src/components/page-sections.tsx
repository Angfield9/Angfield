import { cn } from "@/lib/utils";
import { isWebLink } from "@/lib/site-settings";
import type { Section } from "@/lib/pages";

/** Renders the visible CMS sections of a page, in order, with their items. */
export function PageSections({ sections }: { sections?: Section[] | null }) {
  return (sections || []).filter(s => s.is_visible).sort((a, b) => a.sort_order - b.sort_order).map((s, n) => {
    const items = (s.items || []).filter(i => i.is_visible).sort((a, b) => a.sort_order - b.sort_order);
    return <section className={cn("section", n % 2 ? "bg-soft" : "bg-white")} key={s.id}><div className="wrap">
      {s.title && <h2 className="section-title mt-0">{s.title}</h2>}
      {s.subtitle && <p className="mb-4 mt-0 text-[18px] text-muted">{s.subtitle}</p>}
      {s.image_url && <img className="my-[18px] max-h-[460px] w-full rounded-[22px] object-cover" src={s.image_url} alt={s.title || ""} />}
      {s.content && <p className="prose max-w-[850px] leading-[1.8] text-body">{s.content}</p>}
      {!!items.length && <div className="mt-7 grid grid-cols-3 gap-[22px] tab:grid-cols-1">{items.map(i => <article className="min-w-0 overflow-hidden rounded-3xl border border-[#edf0f5] bg-white shadow-[0_12px_30px_#172b4d08]" key={i.id}>
        {i.image_url && <img className="block h-[220px] w-full bg-[#edf3fa] object-cover" src={i.image_url} alt={i.title} loading="lazy" />}
        <div className="p-6"><h3 className="mb-2 mt-0 text-[20px] [overflow-wrap:anywhere]">{isWebLink(i.link) ? <a className="underline" href={i.link}>{i.title}</a> : i.title}</h3>{i.description && <p className="prose m-0 text-muted">{i.description}</p>}</div>
      </article>)}</div>}
    </div></section>;
  });
}
