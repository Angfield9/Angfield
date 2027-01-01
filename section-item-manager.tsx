"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type ContentItem = {
  id: string;
  section_id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  link: string | null;
  sort_order: number;
  is_visible: boolean;
};

type Draft = Omit<ContentItem, "id" | "section_id">;
const blank = (): Draft => ({ title: "", description: "", image_url: "", link: "", sort_order: 0, is_visible: true });

export default function SectionItemManager({ sectionId, sectionTitle }: { sectionId: string; sectionTitle: string }) {
  const db = createClient();
  const [items, setItems] = useState<ContentItem[]>([]);
  const [draft, setDraft] = useState<Draft>(blank());
  const [editing, setEditing] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const { data, error } = await db.from("items").select("*").eq("section_id", sectionId).order("sort_order");
    if (error) setMessage("Could not load section items. Check your admin permissions.");
    else setItems((data || []) as ContentItem[]);
  }
  useEffect(() => { void load(); }, [sectionId]);

  async function upload(file?: File) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setMessage("Choose a JPG, PNG or WebP image up to 5 MB."); return;
    }
    const { data: { user } } = await db.auth.getUser();
    if (!user) { setMessage("Your admin session has expired. Sign in again."); return; }
    const path = `${user.id}/items/${crypto.randomUUID()}.${file.name.split(".").pop() || "webp"}`;
    const { error } = await db.storage.from("site-media").upload(path, file, { contentType: file.type, upsert: false });
    if (error) { setMessage("Image upload was rejected by storage security rules."); return; }
    setDraft(v => ({ ...v, image_url: db.storage.from("site-media").getPublicUrl(path).data.publicUrl }));
    setMessage("Image uploaded. Save the item to publish the change.");
  }

  async function save(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    const payload = {
      title: draft.title.trim(), description: draft.description?.trim() || null,
      image_url: draft.image_url || null, link: draft.link?.trim() || null,
      sort_order: Number(draft.sort_order) || 0, is_visible: Boolean(draft.is_visible), section_id: sectionId,
    };
    if (!payload.title) { setMessage("An item title is required."); setBusy(false); return; }
    const result = editing
      ? await db.from("items").update(payload).eq("id", editing).eq("section_id", sectionId)
      : await db.from("items").insert(payload);
    setBusy(false);
    if (result.error) { setMessage("The database rejected this change. No content was saved."); return; }
    setDraft(blank()); setEditing(null); setMessage("Item saved successfully by the database."); await load();
  }

  async function remove(item: ContentItem) {
    if (!window.confirm(`Delete “${item.title}”? This cannot be undone.`)) return;
    const { error } = await db.from("items").delete().eq("id", item.id).eq("section_id", sectionId);
    if (error) setMessage("The database rejected the deletion. The item remains saved.");
    else { setMessage("Item deleted."); await load(); }
  }

  return <div style={{ marginTop: 18 }}>
    <h3>Content items · {sectionTitle}</h3>
    <form className="cms-form" onSubmit={save}>
      <label className="label">Item title<input className="field" required maxLength={160} value={draft.title} onChange={e => setDraft(v => ({ ...v, title: e.target.value }))} /></label>
      <label className="label">Description<textarea className="field" rows={3} maxLength={3000} value={draft.description || ""} onChange={e => setDraft(v => ({ ...v, description: e.target.value }))} /></label>
      <label className="label">Image<input className="field" type="file" accept="image/png,image/jpeg,image/webp" onChange={e => { void upload(e.target.files?.[0]); e.target.value = ""; }} /></label>
      {draft.image_url && <img src={draft.image_url} alt="Item preview" style={{ maxWidth: 160, borderRadius: 10 }} />}
      <label className="label">Link (optional)<input className="field" type="url" maxLength={2048} value={draft.link || ""} onChange={e => setDraft(v => ({ ...v, link: e.target.value }))} placeholder="https://…" /></label>
      <div className="cms-row">
        <label className="label">Display order<input className="field" type="number" min={0} max={100000} value={draft.sort_order} onChange={e => setDraft(v => ({ ...v, sort_order: Number(e.target.value) }))} /></label>
        <label className="check"><input type="checkbox" checked={draft.is_visible} onChange={e => setDraft(v => ({ ...v, is_visible: e.target.checked }))} /> Visible</label>
      </div>
      <div className="cms-row"><button className="btn" disabled={busy}>{busy ? "Saving…" : editing ? "Update item" : "Add item"}</button>
        {editing && <button className="btn btn-dark" type="button" onClick={() => { setEditing(null); setDraft(blank()); }}>Cancel</button>}</div>
    </form>
    {items.map(item => <article className="cms-item" key={item.id}>
      <div className="cms-item-body"><b>{item.title}</b><small>Order {item.sort_order} · {item.is_visible ? "Visible" : "Hidden"}</small>
        <div className="cms-row"><button className="btn" type="button" onClick={() => { setEditing(item.id); setDraft({ title: item.title, description: item.description || "", image_url: item.image_url || "", link: item.link || "", sort_order: item.sort_order, is_visible: item.is_visible }); }}>Edit</button>
          <button className="btn btn-danger" type="button" onClick={() => void remove(item)}>Delete</button></div></div>
    </article>)}
    {message && <p role="status">{message}</p>}
  </div>;
}
