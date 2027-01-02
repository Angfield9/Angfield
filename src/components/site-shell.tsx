import Link from "next/link";
import type { CSSProperties } from "react";
import { RevealOnScroll } from "@/components/site/reveal";
import { Menu } from "@/components/site/menu";
import { getNav, getSite } from "@/lib/site";
import { isWebLink } from "@/lib/site-settings";

const isHex = (v: string) => /^#[0-9a-f]{6}$/i.test(v);
// Colours the earlier design saved by default. They mean "not chosen", so the approved blues apply.
const OLD_DEFAULTS = ["#10243a", "#f2b705"];

function themeVars(primary: string, accent: string) {
  const vars: Record<string, string> = {};
  if (isHex(primary) && !OLD_DEFAULTS.includes(primary.toLowerCase())) { vars["--primary"] = primary; vars["--emphasis"] = primary; }
  if (isHex(accent) && !OLD_DEFAULTS.includes(accent.toLowerCase())) vars["--bright"] = accent;
  return vars as CSSProperties;
}

export async function SiteShell({ children }: { children: React.ReactNode }) {
  const [site, nav] = await Promise.all([getSite(), getNav()]);
  const { announcement } = site;
  return (
    <div id="top" style={themeVars(site.primary, site.accent)}>
      {announcement.enabled && announcement.text && <div className="bg-navy px-4 py-[10px] text-center text-[14px] font-bold text-white">
        {announcement.text}{isWebLink(announcement.link) && <> <a className="underline" href={announcement.link}>Learn more</a></>}
      </div>}
      <header className="sticky top-0 z-[70] h-[76px] border-b border-[#edf0f5] bg-white phone:h-[68px]">
        <div className="wrap flex h-full items-center justify-between phone:gap-[10px]">
          <Link href="/" aria-label={`${site.company} home`} className="flex min-w-0 max-w-[calc(100%-105px)] items-center gap-[9px] text-[clamp(17px,4.6vw,23px)] font-extrabold leading-[1.4] tracking-[-1px] text-[#194b9b] tiny:gap-[6px] tiny:text-[15px]">
            {site.logo
              ? <img src={site.logo} alt="" className="h-12 w-auto max-w-[120px] shrink-0 rounded-lg object-contain tab:h-10 tab:max-w-[84px]" />
              : <span aria-hidden="true" className="text-[28px] text-[#2b72e8] tiny:text-[23px]">✣</span>}
            <span className="min-w-0 [overflow-wrap:anywhere]">{site.company}</span>
          </Link>
          <Menu links={nav} />
        </div>
      </header>
      {children}
      <RevealOnScroll />
      <footer className="bg-navy py-[42px] text-white">
        <div className="wrap pb-[25px] pt-9">
          <div className="flex items-center justify-between gap-5 tab:block">
            <div>
              <b>{site.company}</b>
              <p className="my-4 text-[#b9c5d6]">{site.address || "Professional surveying and geomatics solutions."}</p>
              {site.footerText && <p className="my-4 text-[14px] text-[#b9c5d6]">{site.footerText}</p>}
            </div>
            <small className="text-[13px] text-[#b9c5d6] phone:mt-[14px] phone:block">© {new Date().getFullYear()} {site.company}. All rights reserved.</small>
          </div>
          <nav aria-label="Quick links" className="mt-6 flex flex-wrap gap-x-[25px] gap-y-3 border-t border-[#ffffff24] pt-[22px] tab:gap-x-[18px] tab:gap-y-2">
            {[{ href: "/#top", label: "Home" }, ...nav.map(l => l.label === "Projects" ? { ...l, label: "Our Work" } : l)].map(l =>
              <a key={l.href} href={l.href} className="inline-flex min-h-[42px] items-center py-[6px] text-[14px] font-semibold text-white hover:text-[#9bc4ff] tab:text-[13px]">{l.label}</a>)}
          </nav>
        </div>
      </footer>
      {site.whatsapp && <a href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noopener noreferrer"
        className="fixed bottom-[calc(12px+env(safe-area-inset-bottom))] right-3 z-[7] rounded-[30px] bg-[#168b55] px-4 py-[11px] font-bold text-white">WhatsApp</a>}
    </div>
  );
}
