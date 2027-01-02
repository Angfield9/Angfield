"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Eyebrow } from "@/components/site/eyebrow";
import { ProjectCard } from "@/components/site/project-card";
import { ProjectDialog } from "@/components/site/project-dialog";
import type { Project } from "@/lib/site";

const arrow = "grid size-[46px] shrink-0 place-items-center rounded-full border border-[#e2e8f0] p-0 text-body transition hover:border-emphasis hover:text-emphasis disabled:cursor-default disabled:opacity-40 mini:size-[42px]";

/** Shows "Featured projects to show" projects at a time; the arrows turn to the next group and wrap around. */
export function ProjectsCarousel({ heading, intro, projects, perPage }: { heading: string; intro: string; projects: Project[]; perPage: number }) {
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<Project | null>(null);
  const pages = Math.ceil(projects.length / perPage);
  const current = Math.min(page, pages - 1);
  const move = (by: number) => setPage((current + by + pages) % pages);
  return <>
    <div data-reveal className="mb-[52px] flex items-start justify-between gap-[30px] tab:mb-[30px] tab:block phone:mb-[26px]">
      <div className="max-w-[700px]">
        <Eyebrow>OUR WORK</Eyebrow>
        <h2 className="section-title">{heading}</h2>
        {intro && <p className="m-0 text-[18px] leading-[1.65] text-muted phone:text-[16px] phone:leading-[1.6]">{intro}</p>}
      </div>
      <div className="flex items-center gap-[14px] whitespace-nowrap tab:mt-5 phone:mt-[18px] phone:justify-end">
        <button type="button" aria-label="Previous projects" disabled={pages < 2} onClick={() => move(-1)} className={arrow}><ChevronLeft aria-hidden="true" size={22} /></button>
        <span aria-live="polite" className="text-[14px] text-[#475467] phone:min-w-[42px] phone:text-center">{current + 1} of {pages}</span>
        <button type="button" aria-label="Next projects" disabled={pages < 2} onClick={() => move(1)} className={arrow}><ChevronRight aria-hidden="true" size={22} /></button>
      </div>
    </div>
    <div className="grid grid-cols-2 gap-[22px] tab:grid-cols-1 tab:gap-[18px]">
      {projects.slice(current * perPage, (current + 1) * perPage).map(p => <div key={p.id} data-reveal className="min-w-0 animate-fade-in"><ProjectCard project={p} onOpen={() => setOpen(p)} /></div>)}
    </div>
    <ProjectDialog project={open} onClose={() => setOpen(null)} />
  </>;
}
