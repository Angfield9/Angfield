import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProjectBody, ProjectHero } from "@/components/site/project-detail";
import { SiteShell } from "@/components/site-shell";
import { toProject } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
const load = cache(async (slug: string) => {
  const { data } = await (await createClient()).from("projects").select("*").eq("slug", slug).eq("is_published", true).maybeSingle();
  return data;
});
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await load((await params).slug);
  return p ? { title: p.seo_title || p.title, description: p.seo_description || p.summary || undefined } : {};
}

export default async function ProjectPage({ params }: Props) {
  const data = await load((await params).slug);
  if (!data) notFound();
  const project = toProject(data);
  return <SiteShell><main className="bg-soft py-[clamp(20px,4vw,48px)]"><div className="wrap max-w-[920px]">
    <Link href="/#projects" className="mb-4 inline-flex min-h-[44px] items-center font-bold text-emphasis">← Back to projects</Link>
    <article className="overflow-hidden rounded-[22px] bg-white"><ProjectHero project={project} title={h => h} /><ProjectBody project={project} /></article>
  </div></main></SiteShell>;
}
