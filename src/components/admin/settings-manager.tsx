"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { uploadImage } from "@/lib/upload";
import { isWebLink, parseAnnouncement, parseQuoteDefaults, SOCIALS, type Announcement, type QuoteDefaults } from "@/lib/site-settings";

type Field = { key: string; label: string; type?: "color" | "number" | "area"; hint?: string };
const groups: { title: string; fields: Field[] }[] = [
  { title: "Company", fields: [
    { key: "company_name", label: "Company name" }, { key: "address", label: "Address" },
    { key: "footer_text", label: "Footer text", hint: "The small line at the very bottom of each page." },
  ] },
  { title: "Contact", fields: [
    { key: "phone", label: "Phone numbers" }, { key: "whatsapp", label: "WhatsApp number", hint: "0806… or 234806… both work." },
    { key: "email", label: "Email" }, { key: "business_hours", label: "Opening hours", type: "area", hint: "For example: Mon to Fri, 8 AM to 5 PM." },
  ] },
  { title: "Look", fields: [
    { key: "primary_color", label: "Main colour", type: "color" }, { key: "accent_color", label: "Button colour", type: "color" },
    { key: "project_display_count", label: "Projects shown on the homepage (1 to 24)", type: "number" },
  ] },
];
const textKeys = [...groups.flatMap(g => g.fields.map(f => f.key)), "logo_url"];
const colourDefaults: Record<string, string> = { primary_color: "#10243a", accent_color: "#f2b705" };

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
    setValues(Object.fromEntries(textKeys.map(k => [k, all[k] == null || typeof all[k] === "object" ? "" : String(all[k])])));
    setSocial(Object.fromEntries(SOCIALS.map(s => [s.key, String(all.social_links?.[s.key] || "")])));
    setAnnouncement(parseAnnouncement(all.announcement));
    setQuote(parseQuoteDefaults(all.quote_defaults));
    setLoaded(true);
  })(); }, [db]);

  const set = (key: string, value: string) => setValues(v => ({ ...v, [key]: value }));

  async function logo(file?: File) {
    if (!file) return;
    const { url, error } = await uploadImage(db, "brand", file, 2);
    if (error !== null) { setMsg(error); return; }
    set("logo_url", url); setMsg("Logo uploaded. Save settings to apply.");
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const badLink = [...SOCIALS.map(s => social[s.key]), announcement.link].find(l => l?.trim() && !isWebLink(l.trim()));
    if (badLink) { setMsg(`This link must start with https:// : ${badLink}`); return; }
    setBusy(true);
    const updated_at = new Date().toISOString();
    const rows = [
      ...textKeys.map(key => ({ key, value: (values[key] ?? "").trim() as unknown, updated_at })),
      { key: "social_links", value: Object.fromEntries(Object.entries(social).map(([k, v]) => [k, v.trim()])), updated_at },
      { key: "announcement", value: { ...announcement, text: announcement.text.trim(), link: announcement.link.trim() }, updated_at },
      { key: "quote_defaults", value: quote, updated_at },
    ];
    const { error } = await db.from("settings").upsert(rows, { onConflict: "key" });
    setMsg(error?.message || "Settings saved."); setBusy(false);
  }

  return <form className="admin-stack" onSubmit={save}>
    {groups.map(g => <section className="card cms-form" key={g.title}><h2>{g.title}</h2>
      {g.title === "Company" && <><label className="label">Logo<input className="field" type="file" accept="image/png,image/jpeg,image/webp" onChange={e => { void logo(e.target.files?.[0]); e.target.value = ""; }} /></label>
        {values.logo_url && <div className="button-row"><img src={values.logo_url} alt="Logo preview" style={{ maxWidth: 190, maxHeight: 100, objectFit: "contain" }} /><button type="button" className="btn-secondary" onClick={() => set("logo_url", "")}>Remove logo</button></div>}</>}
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
