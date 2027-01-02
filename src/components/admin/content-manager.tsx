"use client";
import { useEffect, useRef, useState } from "react";
import { deleteRecord, reorderRecords, saveRecord } from "@/app/admin/actions";
import { GalleryField, ImageField } from "@/components/admin/image-field";
import { SERVICE_ICONS, ServiceIcon } from "@/components/site/service-icon";
import { slugify } from "@/lib/slug";
import { createClient } from "@/lib/supabase/client";

type Value = string | number | boolean | string[] | null;
type Row = Record<string, Value> & { id: string; is_published: boolean };
type Field = { key: string; label: string; type?: "text" | "area" | "lines" | "number" | "image" | "gallery" | "icon"; required?: boolean; max?: number; hint?: string };
type Config = { table: "services" | "testimonials" | "faqs" | "projects"; noun: string; title: string; fields: Field[] };

const CONFIGS: Record<Config["table"], Config> = {
  services: { table: "services", noun: "service", title: "title", fields: [
    { key: "title", label: "Service name", required: true, max: 160 }, { key: "description", label: "Short description", type: "area", max: 1000 },
    { key: "icon", label: "Icon", type: "icon", hint: "Used when there is no picture." }, { key: "image_url", label: "Picture instead of the icon (optional)", type: "image" },
  ] },
  testimonials: { table: "testimonials", noun: "testimonial", title: "name", fields: [
    { key: "name", label: "Client name", required: true, max: 120 }, { key: "role", label: "Role or company", max: 160 }, { key: "quote", label: "What they said", type: "area", required: true, max: 1500, hint: "Publish only real feedback that the client has agreed to share." },
  ] },
  faqs: { table: "faqs", noun: "question", title: "question", fields: [
    { key: "question", label: "Question", required: true, max: 300 }, { key: "answer", label: "Answer", type: "area", required: true, max: 3000 },
  ] },
  projects: { table: "projects", noun: "project", title: "title", fields: [
    { key: "title", label: "Project title", required: true, max: 200 }, { key: "slug", label: "Web address", max: 180, hint: "Filled in for you if blank." }, { key: "category", label: "Category", max: 120 },
    { key: "location", label: "Location", max: 200 }, { key: "project_year", label: "Year", type: "number" }, { key: "client", label: "Client", max: 200 },
    { key: "summary", label: "Short summary", type: "area", max: 1000, hint: "Shown on the project card." }, { key: "overview", label: "Full overview", type: "area", max: 12000, hint: "Shown when the project is opened. The summary is used if this is blank." },
    { key: "scope", label: "Project scope", type: "area", max: 6000 }, { key: "outcomes", label: "Key outcomes, one on each line", type: "lines" },
    { key: "cover_image", label: "Cover image", type: "image" }, { key: "gallery_images", label: "Gallery", type: "gallery" },
  ] },
};
const emptyValue = (f: Field): Value => f.type === "lines" || f.type === "gallery" ? [] : f.type === "number" ? null : f.type === "icon" ? "crosshair" : "";

/** Add, edit, publish, reorder and delete one kind of content. Every change goes through a checked server action. */
export default function ContentManager({ kind }: { kind: Config["table"] }) {
  const config = CONFIGS[kind];
  const blank = (): Record<string, Value> => ({ ...Object.fromEntries(config.fields.map(f => [f.key, emptyValue(f)])), is_published: false });
  const [db] = useState(createClient);
  const [rows, setRows] = useState<Row[]>([]);
  const [form, setForm] = useState<Record<string, Value>>(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  async function load() {
    const { data, error } = await db.from(config.table).select("*").order("sort_order").order("created_at");
    if (error) setMsg("This list could not be loaded. Reload the page, and check that the latest database file has been run."); else setRows((data || []) as Row[]);
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- load once when the page opens
  useEffect(() => { void load(); }, []);

  const set = (key: string, value: Value) => setForm(f => ({ ...f, [key]: value }));
  const reset = () => { setForm(blank()); setEditing(null); };

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg("");
    const values: Record<string, Value> = { ...form };
    for (const f of config.fields) if (f.type === "lines") values[f.key] = (form[f.key] as string[]).map(v => v.trim()).filter(Boolean);
    if (kind === "projects") values.slug = slugify(String(form.slug || form.title || ""));
    if (!editing) values.sort_order = Math.min(100000, Math.max(-1, ...rows.map(r => Number(r.sort_order) || 0)) + 1);
    const { error } = await saveRecord(config.table, editing, values);
    setBusy(false);
    if (error) { setMsg(error); return; }
    reset(); setMsg(values.is_published ? "Saved. It is on the website now." : "Saved as a draft. Publish it when you are ready."); await load();
  }
  async function run(action: Promise<{ error: string | null }>, done: string) {
    setBusy(true); setMsg("");
    const { error } = await action;
    setBusy(false); setMsg(error || done); await load();
  }
  function move(index: number, by: number) {
    const next = [...rows];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    setRows(next);
    void run(reorderRecords(config.table, next.map(r => r.id)), "Order saved.");
  }
  function edit(row: Row) {
    setForm({ ...Object.fromEntries(config.fields.map(f => [f.key, row[f.key] ?? emptyValue(f)])), is_published: row.is_published });
    setEditing(row.id); setMsg("");
    formRef.current?.scrollIntoView({ behavior: "smooth" });
  }
  async function remove(row: Row) {
    if (!confirm(`Permanently delete “${row[config.title]}”?`)) return;
    if (editing === row.id) reset();
    await run(deleteRecord(config.table, row.id), "Deleted.");
  }

  const control = (f: Field) => {
    const value = form[f.key];
    if (f.type === "image") return <ImageField key={f.key} label={f.label} folder={kind === "projects" ? "projects" : "services"} value={value as string} onChange={v => set(f.key, v)} onBusy={setBusy} />;
    if (f.type === "gallery") return <GalleryField key={f.key} label={f.label} folder="projects" value={value as string[]} onChange={u => setForm(c => ({ ...c, [f.key]: u(c[f.key] as string[]) }))} onBusy={setBusy} />;
    if (f.type === "icon") return <fieldset key={f.key} className="specs"><legend className="label">{f.label}</legend><div className="icon-choices">{Object.entries(SERVICE_ICONS).map(([name, { label }]) =>
      <label key={name} title={label} className={value === name ? "is-chosen" : ""}><input type="radio" name="icon" className="sr-only" checked={value === name} onChange={() => set(f.key, name)} aria-label={label} /><ServiceIcon name={name} size={24} /></label>)}</div>{f.hint && <small className="muted">{f.hint}</small>}</fieldset>;
    return <label className="label" key={f.key}>{f.label}
      {f.type === "area" ? <textarea className="field" rows={4} required={f.required} maxLength={f.max} value={String(value ?? "")} onChange={e => set(f.key, e.target.value)} />
        : f.type === "lines" ? <textarea className="field" rows={4} value={(value as string[]).join("\n")} onChange={e => set(f.key, e.target.value.split("\n"))} />
          : f.type === "number" ? <input className="field" type="number" min={1900} max={2200} value={value === null ? "" : Number(value)} onChange={e => set(f.key, e.target.value ? Number(e.target.value) : null)} />
            : <input className="field" required={f.required} maxLength={f.max} value={String(value ?? "")} onChange={e => set(f.key, e.target.value)} />}
      {f.hint && <small className="muted">{f.hint}</small>}</label>;
  };

  return <div className="cms-stack">
    <form className="card cms-form" onSubmit={save} ref={formRef}>
      <h2>{editing ? "Edit" : "Add"} {config.noun}</h2>
      {config.fields.map(control)}
      <label className="check"><input type="checkbox" checked={!!form.is_published} onChange={e => set("is_published", e.target.checked)} /> Published on the website</label>
      <div className="button-row"><button className="btn" disabled={busy}>{busy ? "Please wait…" : `Save ${config.noun}`}</button>{editing && <button type="button" className="btn-secondary" onClick={() => { reset(); setMsg(""); }}>Cancel</button>}</div>
      {msg && <p role="status">{msg}</p>}
    </form>
    <section>
      <h2>On your list ({rows.length})</h2>
      <p className="muted">The website shows these in the same order.</p>
      <div className="cms-list">{rows.map((r, i) => <article className="card cms-item" key={r.id}>
        {(r.cover_image || r.image_url) && <img src={String(r.cover_image || r.image_url)} alt="" />}
        <div className="cms-item-body"><b>{String(r[config.title])}</b><small><span className={`status ${r.is_published ? "is-live" : ""}`}>{r.is_published ? "Published" : "Draft"}</span>{r.location ? ` · ${r.location}` : ""}</small>
          <div className="button-row">
            <button type="button" className="btn" disabled={busy} onClick={() => edit(r)}>Edit</button>
            <button type="button" className="btn-secondary" disabled={busy} onClick={() => void run(saveRecord(config.table, r.id, { is_published: !r.is_published }), r.is_published ? "Hidden from the website." : "Published on the website.")}>{r.is_published ? "Hide" : "Publish"}</button>
            <button type="button" className="btn-secondary" disabled={busy || i === 0} aria-label={`Move ${r[config.title]} up`} onClick={() => move(i, -1)}>↑</button>
            <button type="button" className="btn-secondary" disabled={busy || i === rows.length - 1} aria-label={`Move ${r[config.title]} down`} onClick={() => move(i, 1)}>↓</button>
            <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void remove(r)}>Delete</button>
          </div></div>
      </article>)}</div>
      {!rows.length && <p className="muted">Nothing here yet. The section stays hidden on the website until you publish something.</p>}
    </section>
  </div>;
}
