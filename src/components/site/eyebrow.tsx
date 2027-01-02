import { cn } from "@/lib/utils";
export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn("inline-block animate-fade-in rounded-[30px] bg-pill px-[14px] py-[5px] text-[12px] font-extrabold leading-[1.6] tracking-[.6px] text-[#2858ad]", className)}>{children}</span>;
}

export function SectionIntro({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return <div data-reveal className="mx-auto mb-[55px] max-w-[760px] text-center tab:mb-[35px] phone:mb-[34px]">
    <Eyebrow>{eyebrow}</Eyebrow>
    <h2 className="section-title">{title}</h2>
    {text && <p className="m-0 text-[18px] leading-[1.65] text-muted phone:text-[16px] phone:leading-[1.6]">{text}</p>}
  </div>;
}
