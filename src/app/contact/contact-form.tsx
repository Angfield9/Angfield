"use client";
import { useRef, useState } from "react";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";

export default function ContactForm({ defaultMessage = "" }: { defaultMessage?: string }) {
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const turnstile = useRef<TurnstileInstance>(null);
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!token) { setError("Please complete the security check before sending."); return; }
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/contact", { method: "POST", body: new FormData(e.currentTarget) });
      if (res.ok) { setSent(true); return; }
      const body = await res.json().catch(() => null);
      setError(body?.error || "Your message could not be sent. Please try again.");
    } catch {
      setError("Your message could not be sent. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
    // A security token works once, so get a new one before the visitor retries.
    setToken(""); turnstile.current?.reset();
  }

  if (sent) return <p role="status"><b>Thank you. Your message has been sent.</b> Our team will get back to you soon.</p>;
  return <form onSubmit={submit}>
    <label className="label" htmlFor="name">Name</label><input id="name" className="field" name="name" autoComplete="name" required minLength={2} maxLength={100} />
    <label className="label" htmlFor="phone">Phone</label><input id="phone" className="field" name="phone" type="tel" autoComplete="tel" required minLength={5} maxLength={30} />
    <label className="label" htmlFor="email">Email</label><input id="email" className="field" name="email" type="email" autoComplete="email" maxLength={160} />
    <label className="label" htmlFor="message">Message</label><textarea id="message" className="field" name="message" required minLength={10} maxLength={3000} rows={6} defaultValue={defaultMessage} />
    <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: "-9999px", width: 1, height: 1 }} />
    {siteKey
      ? <div style={{ margin: "14px 0" }}><Turnstile ref={turnstile} siteKey={siteKey} onSuccess={setToken} onExpire={() => setToken("")} onError={() => { setToken(""); setError("Security verification failed. Please refresh and try again."); }} /><input type="hidden" name="turnstileToken" value={token} /></div>
      : <p role="alert">The contact form is temporarily unavailable until the site owner configures Turnstile.</p>}
    {error && <p role="alert" style={{ color: "crimson" }}>{error}</p>}
    <button className="btn" type="submit" disabled={!siteKey || busy}>{busy ? "Sending…" : "Send Message"}</button>
  </form>;
}
