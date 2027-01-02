import { ServiceIcon } from "@/components/site/service-icon";
import type { Service } from "@/lib/site";

export const cardHover = "transition duration-[280ms] ease-in-out hover:-translate-y-[5px] hover:shadow-[0_22px_48px_#10254a16]";

export function ServicesGrid({ services }: { services: Service[] }) {
  return <div className="grid grid-cols-3 gap-[22px] tab:grid-cols-1">
    {services.map(s => <article key={s.id} data-reveal className={`min-w-0 rounded-3xl border border-[#edf0f5] bg-white p-[30px] shadow-[0_12px_30px_#172b4d08] ${cardHover}`}>
      <div className="mb-[22px] grid size-[62px] place-items-center overflow-hidden rounded-[18px] bg-bright text-white">
        {s.image_url ? <img src={s.image_url} alt="" loading="lazy" className="size-full object-cover" /> : <ServiceIcon name={s.icon} />}
      </div>
      <h3 className="mb-2 mt-0 text-[20px] [overflow-wrap:anywhere]">{s.title}</h3>
      {s.description && <p className="prose m-0 text-muted">{s.description}</p>}
    </article>)}
  </div>;
}
