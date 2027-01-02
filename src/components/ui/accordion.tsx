"use client";
import type { ComponentProps } from "react";
import * as AccordionPrimitive from "@radix-ui/react-accordion";
import { cn } from "@/lib/utils";

export const Accordion = AccordionPrimitive.Root;

export function AccordionItem({ className, ...props }: ComponentProps<typeof AccordionPrimitive.Item>) {
  return <AccordionPrimitive.Item className={cn("rounded-[14px] border border-[#e7edf5] bg-[#f7f9fc] px-5", className)} {...props} />;
}

export function AccordionTrigger({ children, className, ...props }: ComponentProps<typeof AccordionPrimitive.Trigger>) {
  return <AccordionPrimitive.Header className="m-0 text-[16px]">
    <AccordionPrimitive.Trigger className={cn("group relative block w-full py-[19px] pr-8 text-left font-[750] leading-[1.6] text-[#1d2939]", className)} {...props}>
      {children}
      <span aria-hidden="true" className="absolute right-[2px] top-[14px] text-[25px] font-[750] leading-[1.6] text-emphasis group-data-[state=open]:hidden">+</span>
      <span aria-hidden="true" className="absolute right-[2px] top-[14px] hidden text-[25px] font-[750] leading-[1.6] text-emphasis group-data-[state=open]:block">−</span>
    </AccordionPrimitive.Trigger>
  </AccordionPrimitive.Header>;
}

/** The answer stays in the page while closed, so search engines can read it. */
export function AccordionContent({ className, ...props }: ComponentProps<typeof AccordionPrimitive.Content>) {
  return <AccordionPrimitive.Content forceMount className={cn("data-[state=closed]:hidden", className)} {...props} />;
}
