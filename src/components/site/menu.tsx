"use client";
import { useRef, useState } from "react";
import { Menu as MenuIcon, X } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogOverlay, DialogPortal, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { NavLink } from "@/lib/site";

/** Right-hand drawer on phones; a panel under the header on wider screens. */
export function Menu({ links }: { links: NavLink[] }) {
  const [open, setOpen] = useState(false);
  const followed = useRef(false);
  return <Dialog open={open} onOpenChange={next => { if (next) followed.current = false; setOpen(next); }}>
    <DialogTrigger aria-label="Open navigation" className="flex min-h-[42px] shrink-0 items-center gap-[10px] py-[10px] pl-3 text-[12px] font-extrabold tracking-[1.5px] text-[#14233b] tiny:gap-[6px] tiny:text-[11px]">
      <span>MENU</span><MenuIcon aria-hidden="true" size={22} className="text-emphasis" />
    </DialogTrigger>
    <DialogPortal>
      <DialogOverlay className="z-[80] tab:bg-[#0b172a66]" />
      <DialogContent aria-describedby={undefined}
        // After following a link, keep the page at the chosen section instead of moving focus back to the button.
        onCloseAutoFocus={e => { if (followed.current) e.preventDefault(); }}
        className="z-[81] flex flex-col bg-white outline-none tab:fixed tab:right-0 tab:top-0 tab:h-dvh tab:w-[min(84vw,350px)] tab:overflow-y-auto tab:px-[25px] tab:pb-[calc(30px+env(safe-area-inset-bottom))] tab:pt-6 tab:shadow-[-18px_0_55px_#0b1b3326] tab:data-[state=closed]:animate-drawer-out tab:data-[state=open]:animate-drawer-in desk:fixed desk:right-[max(20px,calc((100vw-1180px)/2))] desk:top-[70px] desk:max-h-[calc(100dvh-90px)] desk:min-w-[250px] desk:overflow-y-auto desk:rounded-[18px] desk:border desk:border-[#e8edf5] desk:p-[18px] desk:shadow-[0_18px_55px_#0b1b3320] desk:data-[state=open]:animate-modal-in">
        <div className="flex items-center justify-between text-[#14233b] tab:mb-3 tab:border-b tab:border-[#e8edf5] tab:pb-[25px] tab:tracking-[2px] desk:px-2 desk:pb-3 desk:pt-[5px]">
          <DialogTitle className="m-0 text-[16px] font-bold desk:text-[14px]">MENU</DialogTitle>
          <DialogClose aria-label="Close menu" className="grid size-[42px] place-items-center rounded-full bg-[#f1f5fa] p-0"><X aria-hidden="true" size={20} /></DialogClose>
        </div>
        <nav aria-label="Main navigation" className="flex flex-col">
          {links.map(l => <a key={l.href} href={l.href} onClick={() => { followed.current = true; setOpen(false); }}
            className="text-[#14233b] hover:text-emphasis tab:border-b tab:border-[#edf0f5] tab:px-1 tab:py-4 tab:text-[17px] desk:rounded-lg desk:p-3 desk:text-[14px] desk:hover:bg-soft">{l.label}</a>)}
        </nav>
      </DialogContent>
    </DialogPortal>
  </Dialog>;
}
