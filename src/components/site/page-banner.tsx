/** Heading band for every page other than the homepage. */
export function PageBanner({ title, text }: { title: string; text?: string }) {
  return <section className="relative overflow-hidden border-b border-[#f0f2f6] bg-[linear-gradient(110deg,#fff_55%,#f6f9ff)]">
    <div className="wrap animate-hero-enter py-[clamp(40px,6vw,70px)]">
      <h1 className="m-0 text-[clamp(32px,5vw,54px)] font-bold leading-[1.1] tracking-[-1.4px] [overflow-wrap:break-word]">{title}</h1>
      {text && <p className="mb-0 mt-4 max-w-[760px] text-[clamp(16px,2vw,20px)] leading-[1.65] text-muted">{text}</p>}
    </div>
  </section>;
}
