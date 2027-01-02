"use client";
import { useState } from "react";
import { saveSettings } from "@/app/admin/actions";
import type { HomeContent } from "@/lib/home";

type TextKey = Exclude<keyof HomeContent, "stats" | "about_points">;
const GROUPS: { title: string; note?: string; fields: { key: TextKey; label: string; area?: boolean; max: number }[] }[] = [
  { title: "Top banner", fields: [
    { key: "hero_eyebrow", label: "Small label", max: 60 }, { key: "hero_title", label: "Main heading", max: 160 }, { key: "hero_highlight", label: "Word in the heading to show in blue", max: 80 },
    { key: "hero_text", label: "Description", area: true, max: 500 },
  ] },
  { title: "About", fields: [{ key: "about_heading", label: "Heading", max: 160 }, { key: "about_text", label: "Description", area: true, max: 3000 }] },
  { title: "Section headings", note: "A section appears only when it has something published.", fields: [
    { key: "services_heading", label: "Services heading", max: 160 }, { key: "services_intro", label: "Services introduction", area: true, max: 500 },
    { key: "projects_heading", label: "Projects heading", max: 160 }, { key: "projects_intro", label: "Projects introduction", area: true, max: 500 },
    { key: "products_heading", label: "Products heading", max: 160 },
    { key: "testimonials_heading", label: "Testimonials heading", max: 160 }, { key: "testimonials_intro", label: "Testimonials introduction", area: true, max: 500 },
    { key: "faqs_heading", label: "FAQs heading", max: 160 }, { key: "faqs_intro", label: "FAQs introduction", area: true, max: 500 },
    { key: "contact_heading", label: "Contact heading", max: 160 }, { key: "contact_intro", label: "Contact introduction", area: true, max: 500 },
  ] },
];

export default function HomeManager({ initial }: { initial: HomeContent }) {
  const [form, setForm] = useState<HomeContent>({ ...initial, stats: [0, 1, 2].map(i => initial.stats[i] || { value: "", label: "" }) });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof HomeContent>(key: K, value: HomeContent[K]) => setForm(f => ({ ...f, [key]: value }));
  const setStat = (index: number, change: Partial<HomeContent["stats"][number]>) => set("stats", form.stats.map((s, i) => i === index ? { ...s, ...change } : s));

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg("");
    const { error } = await saveSettings({ home: { ...form, about_points: form.about_points.map(p => p.trim()).filter(Boolean) } });
    setBusy(false); setMsg(error || "Saved. The homepage is updated.");
  }

  return <form className="admin-stack" onSubmit={save}>
    {GROUPS.map(g => <section className="card cms-form" key={g.title}><h2>{g.title}</h2>{g.note && <p className="muted">{g.note}</p>}
      {g.fields.map(f => <label className="label" key={f.key}>{f.label}{f.area
        ? <textarea className="field" rows={3} maxLength={f.max} value={form[f.key]} onChange={e => set(f.key, e.target.value)} />
        : <input className="field" maxLength={f.max} value={form[f.key]} onChange={e => set(f.key, e.target.value)} />}</label>)}
      {g.title === "About" && <label className="label">Highlights, one on each line<textarea className="field" rows={4} value={form.about_points.join("\n")} onChange={e => set("about_points", e.target.value.split("\n"))} /></label>}
      {g.title === "Top banner" && <fieldset className="specs"><legend className="label">Three key figures under the banner</legend>
        {form.stats.map((s, i) => <div className="stat-row" key={i}>
          <input className="field" aria-label={`Figure ${i + 1}`} placeholder="e.g. 20+" maxLength={16} value={s.value} onChange={e => setStat(i, { value: e.target.value })} />
          <input className="field" aria-label={`Figure ${i + 1} label`} placeholder="e.g. Projects done" maxLength={40} value={s.label} onChange={e => setStat(i, { label: e.target.value })} />
          <button type="button" className="btn-secondary" aria-label={`Clear figure ${i + 1}`} onClick={() => setStat(i, { value: "", label: "" })}>Clear</button>
        </div>)}<small className="muted">A blank figure is hidden.</small></fieldset>}
    </section>)}
    <div className="button-row sticky-save"><button className="btn" disabled={busy}>{busy ? "Saving…" : "Save homepage"}</button>{msg && <span role="status">{msg}</span>}</div>
  </form>;
}
