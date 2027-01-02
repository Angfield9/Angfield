"use client";
import { useEffect } from "react";

/** Fades in every element marked data-reveal as it scrolls into view. Without JavaScript, or when already on screen, they are simply visible. */
export function RevealOnScroll() {
  useEffect(() => {
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const waiting = [...document.querySelectorAll<HTMLElement>("[data-reveal]")].filter(el => el.getBoundingClientRect().top > window.innerHeight);
    const finish = (el: HTMLElement) => el.classList.remove("reveal", "is-visible");
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      const el = entry.target as HTMLElement;
      // Jumping to a section passes some elements by, so anything above the screen is shown too.
      if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
      observer.unobserve(el);
      el.classList.add("is-visible");
      // Afterwards, hand the element back to its own hover effects.
      setTimeout(() => finish(el), 800);
    }), { threshold: 0.05 });
    waiting.forEach(el => { el.classList.add("reveal"); observer.observe(el); });
    return () => { observer.disconnect(); waiting.forEach(finish); };
  }, []);
  return null;
}
