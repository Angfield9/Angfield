import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

/** Cards for published projects, in CMS display order. */
export async function ProjectGrid({ limit }: { limit?: number }) {
  const db = await createClient();
  let query = db.from("projects").select("id,title,slug,category,location,summary,cover_image").eq("is_published", true).order("sort_order");
  if (limit) query = query.limit(limit);
  const { data: projects } = await query;
  if (!projects?.length) return <p>Projects will appear here when published in the admin dashboard.</p>;
  return (
    <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))" }}>
      {projects.map(p => (
        <Link className="card" href={`/projects/${p.slug}`} key={p.id}>
          {p.cover_image && <img className="product-img" src={p.cover_image} alt={p.title} />}
          <div style={{ padding: 18 }}>
            <h3>{p.title}</h3>
            <p className="muted">{[p.location, p.category].filter(Boolean).join(" · ")}</p>
            <p>{p.summary}</p>
            <b>View project →</b>
          </div>
        </Link>
      ))}
    </div>
  );
}
