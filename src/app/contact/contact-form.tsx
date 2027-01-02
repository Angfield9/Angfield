"use client";
import { useRef, useState } from "react";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const label = "grid min-w-0 gap-[7px] text-[14px] font-bold text-body";

export default function ContactForm({ services, defaultMessage = "", defaultService = "" }: { services: string[]; defaultMessage?: string; defaultService?: string }) {
  const [token, setToken] = useState("");
  const [notice, setNotice] = useState<{ text: string; bad: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const turnstile = useRef<TurnstileInstance>(null);
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";
  const problem = (text: string) => setNotice({ text, bad: true });

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!token) { problem("Please complete the security check before sending."); return; }
    setBusy(true); setNotice({ text: "Sending your enquiry…", bad: false });
    try {
      const res = await fetch("/api/contact", { method: "POST", body: new FormData(form) });
      if (res.ok) { form.reset(); setNotice({ text: "Thank you. Your enquiry has been sent, and our team will get back to you soon.", bad: false }); }
      else problem((await res.json().catch(() => null))?.error || "Your enquiry could not be sent. Please try again.");
    } catch {
      problem("Your enquiry could not be sent. Check your connection and try again.");
    } finally {
      setBusy(false);
      // A security token works once, so get a new one for the next message.
      setToken(""); turnstile.current?.reset();
    }
  }

  return <form onSubmit={submit} data-reveal className="grid min-w-0 gap-5 rounded-[22px] border border-[#e3eaf4] bg-white p-[clamp(20px,3vw,32px)] shadow-[0_12px_34px_#152c4b0b] tab:rounded-[18px] tab:p-5">
    <div className="grid grid-cols-2 gap-4 tab:grid-cols-1 tab:gap-[13px]">
      <label className={label}>Your name<input className="form-field" name="name" autoComplete="name" placeholder="Enter your full name" required minLength={2} maxLength={100} /></label>
      <label className={label}>Phone number<input className="form-field" name="phone" type="tel" autoComplete="tel" placeholder="e.g. 08012345678" required minLength={5} maxLength={30} /></label>
      <label className={label}><span>Email address <span className="font-normal text-muted">(optional)</span></span><input className="form-field" name="email" type="email" autoComplete="email" placeholder="you@example.com" maxLength={160} /></label>
      <label className={label}>Service required<select className="form-field" name="service" required defaultValue={defaultService}>
        <option value="">Select a service</option>{services.map(s => <option key={s}>{s}</option>)}
      </select></label>
      <label className={cn(label, "col-span-full")}>Project details<textarea className="form-field min-h-[145px] resize-y leading-[1.55]" name="message" placeholder="Briefly describe your project, location and what you need..." required minLength={10} maxLength={3000} defaultValue={defaultMessage} /></label>
    </div>
    <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] size-px" />
    {siteKey
      ? <div className="min-h-[65px] min-w-0 overflow-hidden"><Turnstile ref={turnstile} siteKey={siteKey} options={{ size: "flexible" }} onSuccess={setToken} onExpire={() => setToken("")} onError={() => { setToken(""); problem("The security check did not load. Refresh the page and try again."); }} /><input type="hidden" name="turnstileToken" value={token} /></div>
      : <p role="alert" className="m-0 text-[14px] text-muted">The enquiry form is not ready yet. Please call or use WhatsApp.</p>}
    <button className={cn(buttonVariants(), "min-w-[190px] gap-3 justify-self-start tab:w-full")} type="submit" disabled={!siteKey || busy}>{busy ? "Sending…" : <>Send enquiry <span aria-hidden="true">→</span></>}</button>
    <p role="status" aria-live="polite" className={cn("m-0 text-[14px] leading-normal text-[#2858ad] [overflow-wrap:anywhere] empty:hidden", notice?.bad && "text-[#b42318]")}>{notice?.text}</p>
  </form>;
}
