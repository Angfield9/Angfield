"use client";
import { X } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogOverlay, DialogPortal, DialogTitle } from "@/components/ui/dialog";
import { ProjectBody, ProjectHero } from "@/components/site/project-detail";
import type { Project } from "@/lib/site";

export function ProjectDialog({ project, onClose }: { project: Project | null; onClose: () => void }) {
  return <Dialog open={!!project} onOpenChange={open => { if (!open) onClose(); }}>
    <DialogPortal>
      <DialogOverlay className="z-[90] overflow-auto bg-[#101827d9]">
        {project && <DialogContent aria-describedby={undefined} className="relative mx-auto min-h-full w-full max-w-[920px] animate-modal-in overflow-clip rounded-t-[22px] bg-white outline-none">
          <DialogClose aria-label="Close project" className="absolute right-[14px] top-[14px] z-[2] grid size-[46px] place-items-center rounded-full bg-[#ffffffd9] p-0 text-[#111827]"><X aria-hidden="true" size={24} /></DialogClose>
          <ProjectHero project={project} title={title => <DialogTitle asChild>{title}</DialogTitle>} />
          <ProjectBody project={project} />
        </DialogContent>}
      </DialogOverlay>
    </DialogPortal>
  </Dialog>;
}
