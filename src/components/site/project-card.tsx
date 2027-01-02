"use client";
import { MapPinned } from "lucide-react";
import type { Project } from "@/lib/site";

/** The link works on its own; where a pop-up is available, a normal click opens that instead. */
export function ProjectCard({ project: p, onOpen }: { project: Project; onOpen?: () => void }) {
  const open = (e: React.MouseEvent) => {
    if (!onOpen || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); onOpen();
  };
  return <article className="group relative h-full min-w-0 overflow-hidden rounded-[22px] border border-[#e8edf5] bg-white shadow-[0_10px_30px_#14233b0a] transition duration-[280ms] ease-in-out hover:-translate-y-[5px] hover:shadow-[0_22px_48px_#10254a16]">
    <div className="h-[clamp(190px,23vw,285px)] overflow-hidden bg-[#e9eef6] tab:h-[clamp(210px,58vw,300px)]">
      {p.cover_image
        ? <img src={p.cover_image} alt="" loading="lazy" className="block size-full object-cover transition-transform duration-[600ms] ease-in-out group-hover:scale-[1.035]" />
        : <div className="grid size-full place-items-center bg-gradient-to-br from-[#eaf2ff] to-[#f7faff] text-[#2456ad]"><MapPinned aria-hidden="true" size={48} /></div>}
    </div>
    <div className="p-6">
      {p.category && <span className="text-[12px] font-extrabold uppercase tracking-[1.1px] text-emphasis phone:text-[10px] phone:tracking-[.8px]">{p.category}</span>}
      <h3 className="mb-[14px] mt-[10px] text-[clamp(21px,3vw,27px)] leading-[1.25] [overflow-wrap:anywhere] phone:mb-3 phone:mt-2 phone:text-[22px]">{p.title}</h3>
      {p.summary && <p className="mb-[22px] mt-0 leading-[1.65] text-muted [overflow-wrap:anywhere] phone:text-[15px] phone:leading-[1.6]">{p.summary}</p>}
      <a href={`/projects/${p.slug}`} onClick={open} aria-label={`View project: ${p.title}`}
        className="inline-flex min-h-[44px] items-center font-extrabold text-ink after:absolute after:inset-0 after:rounded-[22px]">View project&nbsp; →</a>
    </div>
  </article>;
}
