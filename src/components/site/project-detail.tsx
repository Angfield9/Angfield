import type { ReactElement } from "react";
import { CalendarDays, MapPin, UserRound } from "lucide-react";
import type { Project } from "@/lib/site";

const heading = "text-[clamp(24px,4vw,32px)] leading-[1.2] mb-5 mt-7 phone:mb-[14px] phone:mt-[25px] phone:text-[25px]";
const prose = "prose my-5 text-[clamp(17px,2.7vw,22px)] leading-[1.65] text-muted phone:text-[17px]";

/** Shared by the pop-up on the homepage and the project's own page. */
export function ProjectHero({ project: p, title }: { project: Project; title: (heading: ReactElement) => ReactElement }) {
  const meta = [{ Icon: MapPin, text: p.location }, { Icon: CalendarDays, text: p.project_year }, { Icon: UserRound, text: p.client }].filter(m => m.text);
  return <div className="relative flex min-h-[clamp(300px,48vh,470px)] items-end overflow-hidden bg-navy p-[clamp(24px,5vw,50px)] text-white phone:min-h-[330px] phone:px-5 phone:py-6">
    {p.cover_image && <img src={p.cover_image} alt="" className="absolute inset-0 size-full object-cover" />}
    <div className="absolute inset-0 bg-[linear-gradient(90deg,#081525c9,#08152535)]" />
    <div className="relative min-w-0">
      {title(<h1 className="my-5 max-w-[760px] text-[clamp(28px,5vw,46px)] font-bold leading-[1.1] [overflow-wrap:anywhere] phone:pr-7 phone:text-[29px]">{p.title}</h1>)}
      {!!meta.length && <ul className="my-[18px] list-none p-0 text-[clamp(15px,2.5vw,18px)] leading-[1.65] phone:text-[15px]">{meta.map(({ Icon, text }) =>
        <li key={Icon.displayName} className="flex items-start gap-2"><Icon aria-hidden="true" size={16} className="mt-[.35em] shrink-0" /><span className="min-w-0 [overflow-wrap:anywhere]">{text}</span></li>)}</ul>}
    </div>
  </div>;
}

export function ProjectBody({ project: p }: { project: Project }) {
  const overview = p.overview || p.summary;
  return <div className="p-[clamp(25px,6vw,55px)] phone:px-5 phone:pb-10 phone:pt-[25px]">
    {overview && <><h2 className={heading}>Project Overview</h2><p className={prose}>{overview}</p></>}
    {!!p.outcomes.length && <><h2 className={heading}>Key Outcomes &amp; Impact</h2>
      <ul className="m-0 grid list-none gap-3 p-0">{p.outcomes.map((o, i) => <li key={i} className="rounded-[18px] bg-[#f5f8fb] p-5 text-[18px] text-body [overflow-wrap:anywhere] phone:p-4 phone:text-[16px]"><span aria-hidden="true">✓ &nbsp;</span>{o}</li>)}</ul></>}
    {p.scope && <><h2 className={heading}>Project Scope</h2><p className={prose}>{p.scope}</p></>}
    {!!p.gallery_images.length && <><h2 className={heading}>Project Gallery</h2>
      <div className="grid grid-cols-2 gap-[14px] tab:grid-cols-1">{p.gallery_images.map((url, i) =>
        <img key={url} src={url} alt={`${p.title}, photo ${i + 1}`} loading="lazy" className="h-[clamp(170px,35vw,260px)] w-full rounded-[15px] object-cover phone:h-[220px]" />)}</div></>}
  </div>;
}
