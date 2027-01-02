import { notFound } from "next/navigation";
import { PageSections } from "@/components/page-sections";
import { PageBanner } from "@/components/site/page-banner";
import { ProjectCard } from "@/components/site/project-card";
import { ServicesGrid } from "@/components/site/services-grid";
import { SiteShell } from "@/components/site-shell";
import { getPage, pageMetadata } from "@/lib/pages";
import { getProjects, getServices } from "@/lib/site";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) { return pageMetadata((await params).slug); }

export default async function DynamicPage({ params }: Props) {
  const { slug } = await params;
  const page = await getPage(slug);
  if (!page) notFound();
  const services = slug === "services" ? await getServices() : [];
  const projects = slug === "projects" ? await getProjects() : [];
  // Services now have their own list, so the old service cards on this page are not shown twice.
  const sections = services.length ? page.sections?.filter(s => s.type !== "services_grid") : page.sections;
  return <SiteShell><main>
    <PageBanner title={page.title} />
    {!!services.length && <section className="section bg-soft"><div className="wrap"><ServicesGrid services={services} /></div></section>}
    <PageSections sections={sections} />
    {slug === "projects" && <section className="section bg-soft"><div className="wrap">
      {projects.length ? <div className="grid grid-cols-2 gap-[22px] tab:grid-cols-1">{projects.map(p => <ProjectCard key={p.id} project={p} />)}</div> : <p className="m-0 text-muted">Our projects will be listed here soon.</p>}
    </div></section>}
  </main></SiteShell>;
}
