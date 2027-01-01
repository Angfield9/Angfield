import { notFound } from "next/navigation";
import { SiteShell } from "@/components/site-shell";
import { PageSections } from "@/components/page-sections";
import { ProjectGrid } from "@/components/project-grid";
import { getPage, pageMetadata } from "@/lib/pages";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) { return pageMetadata((await params).slug); }

export default async function DynamicPage({ params }: Props) {
  const { slug } = await params;
  const page = await getPage(slug);
  if (!page) notFound();
  return <SiteShell><main>
    <section className="hero"><div className="container"><h1>{page.title}</h1></div></section>
    <PageSections sections={page.sections} />
    {slug === "projects" && <section className="section"><div className="container"><ProjectGrid /></div></section>}
  </main></SiteShell>;
}
