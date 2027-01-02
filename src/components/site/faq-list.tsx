"use client";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import type { Faq } from "@/lib/site";

export function FaqList({ faqs }: { faqs: Faq[] }) {
  return <Accordion type="multiple" className="mx-auto grid max-w-[900px] gap-3">
    {faqs.map(f => <AccordionItem key={f.id} value={f.id}>
      <AccordionTrigger>{f.question}</AccordionTrigger>
      <AccordionContent><p className="prose m-0 pb-5 leading-[1.7] text-muted">{f.answer}</p></AccordionContent>
    </AccordionItem>)}
  </Accordion>;
}
