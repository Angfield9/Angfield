"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { saveSettings } from "@/app/admin/actions";
import { ImageField } from "@/components/admin/image-field";
import { isWebLink, parseAnnouncement, parseQuoteDefaults, SOCIALS, type Announcement, type QuoteDefaults } from "@/lib/site-settings";

type Field = { key: string; label: string; type?: "color" | "number" | "area"; hint?: string };
const groups: { title: string; fields: Field[] }[] = [
  { title: "Company", fields: [
    { key: "company_name", label: "Company name" }, { key: "address", label: "Address" },
    { key: "footer_text", label: "Footer text", hint: "A short line under your address at the bottom of each page." },
  ] },
  { title: "Contact", fields: [
    { key: "phone", label: "Phone numbers" }, { key: "whatsapp", label: "WhatsApp number", hint: "0806… or 234806… both work." },
    { key: "email", label: "Email" }, { key: "business_hours", label: "Opening hours", type: "area", hint: "For example: Mon to Fri, 8 AM to 5 PM." },
  ] },
  { title: "Look", fields: [
    { key: "primary_color", label: "Main colour (buttons and highlights)", type: "color" }, { key: "accent_color", label: "Icon colour", type: "color" },
    { key: "project_display_count", label: "Featured projects to show at a time (1 to 24)", type: "number" },
  ] },
];
const textKeys = [...groups.flatMap(g => g.fields.map(f => f.key)), "logo_url"];
const colourDefaults: Record<string, string> = { primary_color: "#214fa5", accent_color: "#2876ed" };

export default function SettingsManager() {
  const [db] = useState(createClient);
  const [values, setValues] = useState<Record<string, string>>({});
  const [social, setSocial] = useState<Record<string, string>>({});
  const [announcement, setAnnouncement] = useState<Announcement>(parseAnnouncement(null));
  const [quote, setQuote] = useState<QuoteDefaults>(parseQuoteDefaults(null));
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => { (async () => {
    const { data, error } = await db.from("settings").select("key,value").in("key", [...textKeys, "social_links", "announcement", "quote_defaults"]);
    if (error) { setMsg(error.message); return; }
    const all = Object.fromEntries((data || []).map(r => [r.key, r.value]));
    const text = Object.fromEntries(textKeys.map(k => [k, all[k] == null || typeof all[k] === "object" ? "" : String(all[k])]));
    // Colours saved by the earlier design mean "not chosen", so show the current ones.
    if (text.primary_color.toLowerCase() === "#10243a") text.primary_color = "";
    if (text.accent_color.toLowerCase() === "#f2b705") text.accent_color = "";
    setValues(text);
    setSocial(Object.fromEntries(SOCIALS.map(s => [s.key, String(all.social_links?.[s.key] || "")])));
    setAnnouncement(parseAnnouncement(all.announcement));
    setQuote(parseQuoteDefaults(all.quote_defaults));
    setLoaded(true);
  })(); }, [db]);

  const set = (key: string, value: string) => setValues(v => ({ ...v, [key]: value }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const badLink = [...SOCIALS.map(s => social[s.key]), announcement.link].find(l => l?.trim() && !isWebLink(l.trim()));
    if (badLink) { setMsg(`This link must start with https:// : ${badLink}`); return; }
    setBusy(true);
    const text = Object.fromEntries(textKeys.map(key => [key, (values[key] ?? "").trim()]));
    const { error } = await saveSettings({
      ...text, project_display_count: text.project_display_count || "4",
      social_links: Object.fromEntries(Object.entries(social).map(([k, v]) => [k, v.trim()])), announcement, quote_defaults: quote,
    });
    setMsg(error || "Settings saved."); setBusy(false);
  }

  return <form className="admin-stack" onSubmit={save}>
    {groups.map(g => <section className="card cms-form" key={g.title}><h2>{g.title}</h2>
      {g.title === "Company" && <ImageField label="Logo" folder="brand" contain value={values.logo_url || ""} onChange={v => set("logo_url", v)} onBusy={setBusy} />}
      {g.fields.map(f => <label className="label" key={f.key}>{f.label}
        {f.type === "area" ? <textarea className="field" rows={2} value={values[f.key] || ""} onChange={e => set(f.key, e.target.value)} />
          : <input className="field" type={f.type || "text"} min={f.type === "number" ? 1 : undefined} max={f.type === "number" ? 24 : undefined} value={values[f.key] || colourDefaults[f.key] || ""} onChange={e => set(f.key, e.target.value)} />}
        {f.hint && <small className="muted">{f.hint}</small>}</label>)}
    </section>)}
    <section className="card cms-form"><h2>Announcement bar</h2>
      <label className="check"><input type="checkbox" checked={announcement.enabled} onChange={e => setAnnouncement(a => ({ ...a, enabled: e.target.checked }))} /> Show at the top of every page</label>
      <label className="label">Message<input className="field" maxLength={160} value={announcement.text} onChange={e => setAnnouncement(a => ({ ...a, text: e.target.value }))} /></label>
      <label className="label">Link (optional)<input className="field" placeholder="/products or https://…" value={announcement.link} onChange={e => setAnnouncement(a => ({ ...a, link: e.target.value }))} /></label>
    </section>
    <section className="card cms-form"><h2>Social media links</h2>
      {SOCIALS.map(s => <label className="label" key={s.key}>{s.label}<input className="field" placeholder="https://…" value={social[s.key] || ""} onChange={e => setSocial(v => ({ ...v, [s.key]: e.target.value }))} /></label>)}
    </section>
    <section className="card cms-form"><h2>New quotation defaults</h2><p className="muted">Used to fill in each new quotation. Visitors cannot see these.</p>
      <div className="cms-row"><label className="label">VAT %<input className="field" type="number" min={0} max={100} step="0.01" value={quote.vat_percent} onChange={e => setQuote(q => ({ ...q, vat_percent: Number(e.target.value) }))} /></label>
        <label className="label">Valid for (days)<input className="field" type="number" min={1} max={365} value={quote.valid_days} onChange={e => setQuote(q => ({ ...q, valid_days: Number(e.target.value) }))} /></label></div>
      <label className="label">Terms and payment details<textarea className="field" rows={4} value={quote.notes} onChange={e => setQuote(q => ({ ...q, notes: e.target.value }))} /></label>
    </section>
    <div className="button-row sticky-save"><button className="btn" disabled={busy || !loaded}>{busy ? "Saving…" : "Save settings"}</button>{msg && <span role="status">{msg}</span>}</div>
  </form>;
}
