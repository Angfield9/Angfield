import ContactForm from "@/app/contact/contact-form";
import { Eyebrow } from "@/components/site/eyebrow";
import { getServices, getSite } from "@/lib/site";

/** The enquiry section, used on the homepage and on the contact page. */
export async function ContactSection({ defaultMessage, defaultService, as: Heading = "h2" }: { defaultMessage?: string; defaultService?: string; as?: "h1" | "h2" }) {
  const [site, services] = await Promise.all([getSite(), getServices()]);
  const phones = site.phone.split(/[,;/]/).map(p => p.trim()).filter(Boolean);
  return <section id="contact" className="section bg-[linear-gradient(180deg,#f5f8fd_0%,#edf3fb_100%)]"><div className="wrap">
    <div className="mx-auto mb-[34px] max-w-[760px] text-center tab:mb-6 tab:text-left">
      <Eyebrow>LET&apos;S WORK TOGETHER</Eyebrow>
      <Heading className="mx-0 my-[14px] text-[clamp(30px,4vw,44px)] font-bold leading-[1.16] tracking-[-1px]">{site.home.contact_heading}</Heading>
      <p className="m-0 text-[clamp(16px,2vw,18px)] leading-[1.7] text-muted">{site.home.contact_intro}</p>
    </div>
    <div className="grid grid-cols-[minmax(0,.82fr)_minmax(0,1.18fr)] items-start gap-7 tab:grid-cols-1 tab:gap-4">
      <div data-reveal className="min-w-0 rounded-[22px] border border-[#e3eaf4] bg-white p-[clamp(20px,3vw,32px)] shadow-[0_12px_34px_#152c4b0b] tab:rounded-[18px] tab:p-5">
        <h3 className="mb-2 mt-0 text-[22px] text-ink">Contact our team</h3>
        <p className="mb-[18px] mt-0 text-[18px] leading-[1.65] text-muted">Share a few details and we will help you identify the right service.</p>
        <div className="grid gap-[9px] text-body [overflow-wrap:anywhere]">
          {!!phones.length && <div>{phones.map((p, i) => <span key={p}>{i > 0 && ", "}<a className="hover:text-emphasis" href={`tel:${p.replace(/[^\d+]/g, "")}`}>{p}</a></span>)}</div>}
          {site.email && <div><a className="hover:text-emphasis" href={`mailto:${site.email}`}>{site.email}</a></div>}
          {site.address && <div>{site.address}</div>}
          {site.hours && <div className="prose"><b>Opening hours:</b> {site.hours}</div>}
          {!!site.socials.length && <div className="flex flex-wrap gap-x-4">{site.socials.map(x => <a key={x.label} className="font-semibold text-emphasis underline" href={x.href} target="_blank" rel="noopener noreferrer">{x.label}</a>)}</div>}
        </div>
      </div>
      <ContactForm services={[...new Set([...services.map(s => s.title), "Survey equipment", "Other enquiry"])]} defaultMessage={defaultMessage} defaultService={defaultService} />
    </div>
  </div></section>;
}
