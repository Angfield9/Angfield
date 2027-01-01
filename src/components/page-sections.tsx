import type { Section } from "@/lib/pages";

/** Renders the visible CMS sections of a page, in order, with their items. */
export function PageSections({ sections }: { sections?: Section[] | null }) {
  return (sections || []).filter(s => s.is_visible).sort((a, b) => a.sort_order - b.sort_order).map(s => {
    const isHero = s.type === "hero";
    const Heading = isHero ? "h1" : "h2";
    return <section className={isHero ? "hero" : "section"} key={s.id}>
      <div className="container">
        {s.title && <Heading>{s.title}</Heading>}
        {s.subtitle && <p className="muted">{s.subtitle}</p>}
        {s.image_url && <img className="section-img" src={s.image_url} alt={s.title || ""} />}
        {s.content && <p className="prose">{s.content}</p>}
        <div className="grid cols" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))" }}>
          {(s.items || []).filter(i => i.is_visible).sort((a, b) => a.sort_order - b.sort_order).map(i => (
            <article className="card" key={i.id}>
              {i.image_url && <img className="product-img" src={i.image_url} alt={i.title} />}
              <div style={{ padding: 18 }}><h3>{i.link && /^(https?:\/\/|\/)/i.test(i.link) ? <a href={i.link} style={{ textDecoration: "underline" }}>{i.title}</a> : i.title}</h3><p>{i.description}</p></div>
            </article>
          ))}
        </div>
      </div>
    </section>;
  });
}
