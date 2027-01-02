"use client";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { uploadImage } from "@/lib/upload";
import { slugify } from "@/lib/slug";
import { toSpecifications, type Specification } from "@/lib/specifications";
import { BASE, CURRENCIES, formatMoney } from "@/lib/currencies";

type Product = {
  id: string; name: string; slug: string; short_description: string | null; full_description: string | null; main_image: string | null; gallery_images: string[];
  is_published: boolean; is_featured: boolean; sort_order: number; stock_status: string; show_price: boolean; price: number | null; price_currency: string;
  price_unit: string | null; price_from: boolean; sale_price: number | null; sale_ends: string | null; brand: string | null; category_id: string | null;
  specifications: Specification[]; features: string[];
};
type Category = { id: string; name: string };
const blank = (): Partial<Product> => ({
  name: "", slug: "", short_description: "", full_description: "", main_image: "", gallery_images: [], is_published: false, is_featured: false, sort_order: 0,
  stock_status: "On Request", show_price: false, price: null, price_currency: BASE, price_unit: "", price_from: false, sale_price: null, sale_ends: null,
  brand: "", category_id: null, specifications: [], features: [],
});
const numberOrNull = (v: string) => v === "" ? null : Number(v);

export default function ProductManager({ currencies }: { currencies: string[] }) {
  const [db] = useState(createClient);
  const [rows, setRows] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState<Partial<Product>>(blank);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [show, setShow] = useState("all");
  const formRef = useRef<HTMLFormElement>(null);

  async function load() {
    const { data, error } = await db.from("products").select("*").order("sort_order").order("name");
    if (error) setMsg(error.message); else setRows((data || []) as Product[]);
  }
  useEffect(() => {
    void load();
    void db.from("product_categories").select("id,name").order("sort_order").then(({ data, error }) => { if (error) setMsg(error.message); else setCategories(data || []); });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once when the page opens
  }, []);

  const set = <K extends keyof Product>(key: K, value: Product[K]) => setForm(f => ({ ...f, [key]: value }));
  const specs = form.specifications || [];
  const setSpec = (index: number, change: Partial<Specification>) => set("specifications", specs.map((s, i) => i === index ? { ...s, ...change } : s));
  const code = form.price_currency || BASE;

  async function upload(file?: File) {
    if (!file) return;
    setBusy(true);
    const { url, error } = await uploadImage(db, "products", file);
    setBusy(false);
    if (error !== null) { setMsg(error); return; }
    set("main_image", url); setMsg("Image uploaded. Save the product to keep it.");
  }
  async function uploadGallery(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    const urls: string[] = [], errors: string[] = [];
    for (const file of Array.from(files)) {
      const { url, error } = await uploadImage(db, "products", file);
      if (error !== null) errors.push(error); else urls.push(url);
    }
    setBusy(false);
    if (urls.length) setForm(f => ({ ...f, gallery_images: [...(f.gallery_images || []), ...urls] }));
    setMsg([urls.length ? `${urls.length} gallery image(s) uploaded. Save the product to keep them.` : "", ...errors].filter(Boolean).join(" "));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (form.sale_price != null && (form.price == null || form.sale_price >= form.price)) { setMsg("The sale price must be lower than the normal price."); return; }
    setBusy(true); setMsg("");
    const payload = {
      ...form, name: String(form.name || "").trim(), slug: slugify(String(form.slug || form.name || "")),
      brand: form.brand?.trim() || null, price_unit: form.price_unit?.trim() || null, sale_ends: form.sale_ends || null,
      specifications: specs.map(s => ({ name: s.name.trim(), value: s.value.trim() })).filter(s => s.name && s.value),
      features: [...new Set((form.features || []).map(f => f.trim()).filter(Boolean))], updated_at: new Date().toISOString(),
    };
    const { error } = editing ? await db.from("products").update(payload).eq("id", editing) : await db.from("products").insert(payload);
    if (error) setMsg(error.code === "23505" ? "Another product already uses this web address. Change the web address and save again." : error.message);
    else { setMsg("Product saved."); setForm(blank()); setEditing(null); await load(); }
    setBusy(false);
  }
  async function remove(id: string) {
    if (!confirm("Permanently delete this product?")) return;
    const { error } = await db.from("products").delete().eq("id", id);
    setMsg(error?.message || "Product deleted.");
    if (!error) { if (editing === id) { setEditing(null); setForm(blank()); } await load(); }
  }
  async function togglePublished(p: Product) {
    const { error } = await db.from("products").update({ is_published: !p.is_published }).eq("id", p.id);
    setMsg(error?.message || (p.is_published ? `${p.name} is now hidden.` : `${p.name} is now on the website.`));
    if (!error) { if (editing === p.id) set("is_published", !p.is_published); await load(); }
  }
  function open(p: Product, copy: boolean) {
    const fields = Object.fromEntries(Object.keys(blank()).map(k => [k, p[k as keyof Product]])) as Partial<Product>;
    setForm({ ...fields, specifications: toSpecifications(p.specifications), features: Array.isArray(p.features) ? p.features : [], ...(copy && { name: `${p.name} (copy)`, slug: "", is_published: false, is_featured: false }) });
    setEditing(copy ? null : p.id);
    setMsg(copy ? "This is a copy. Change what you need, then save it." : "");
    formRef.current?.scrollIntoView({ behavior: "smooth" });
  }

  const term = search.trim().toLowerCase();
  const shown = rows.filter(p => (!term || [p.name, p.brand, categories.find(c => c.id === p.category_id)?.name].some(v => v?.toLowerCase().includes(term)))
    && (show === "all" || (show === "published" ? p.is_published : show === "draft" ? !p.is_published : show === "sale" ? p.sale_price != null : p.stock_status === "Out of Stock")));

  return <div className="cms-stack">
    <form className="card cms-form" onSubmit={save} ref={formRef}>
      <h2>{editing ? "Edit product" : "Add product"}</h2>
      <label className="label">Product name<input className="field" required value={form.name || ""} onChange={e => set("name", e.target.value)} /></label>
      <label className="label">Web address (filled in for you if blank)<input className="field" value={form.slug || ""} onChange={e => set("slug", e.target.value)} /></label>
      <div className="cms-row">
        <label className="label">Category<select className="field" value={form.category_id || ""} onChange={e => set("category_id", e.target.value || null)}><option value="">No category</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label className="label">Brand<input className="field" value={form.brand || ""} onChange={e => set("brand", e.target.value)} /></label>
      </div>
      <fieldset className="specs"><legend className="label">Price</legend>
        <div className="cms-row">
          <label className="label">Price typed in<select className="field" value={code} onChange={e => set("price_currency", e.target.value)}>{[...new Set([BASE, ...currencies, code])].map(c => <option key={c} value={c}>{c} {CURRENCIES[c]?.name}</option>)}</select></label>
          <label className="label">Price<input className="field" type="number" min={0} max={999999999999} step="0.01" value={form.price ?? ""} onChange={e => set("price", numberOrNull(e.target.value))} /></label>
        </div>
        {code !== BASE && <small className="muted">Visitors still see naira first. The naira price follows the exchange rate.</small>}
        <label className="check"><input type="checkbox" checked={!!form.show_price} onChange={e => set("show_price", e.target.checked)} /> Show price on the website</label>
        <small className="muted">When this is off, or the price is blank, visitors see “Request Price”.</small>
        <label className="check"><input type="checkbox" checked={!!form.price_from} onChange={e => set("price_from", e.target.checked)} /> Say “From” before the price</label>
        <label className="label">After the price (optional)<input className="field" maxLength={40} placeholder="per day, per unit, per plot" value={form.price_unit || ""} onChange={e => set("price_unit", e.target.value)} /></label>
        <div className="cms-row">
          <label className="label">Sale price (optional)<input className="field" type="number" min={0} max={999999999999} step="0.01" value={form.sale_price ?? ""} onChange={e => set("sale_price", numberOrNull(e.target.value))} /></label>
          <label className="label">Last day of sale<input className="field" type="date" value={form.sale_ends || ""} onChange={e => set("sale_ends", e.target.value || null)} /></label>
        </div>
      </fieldset>
      <label className="label">Short description<textarea className="field" value={form.short_description || ""} onChange={e => set("short_description", e.target.value)} /></label>
      <label className="label">Full description<textarea className="field" rows={4} value={form.full_description || ""} onChange={e => set("full_description", e.target.value)} /></label>
      <label className="label">Features, one on each line<textarea className="field" rows={4} value={(form.features || []).join("\n")} onChange={e => set("features", e.target.value.split("\n"))} /></label>
      <fieldset className="specs"><legend className="label">Specifications</legend>
        {specs.map((s, i) => <div className="spec-row" key={i}>
          <input className="field" aria-label={`Specification ${i + 1} name`} placeholder="Name, e.g. Accuracy" value={s.name} onChange={e => setSpec(i, { name: e.target.value })} required={!!s.value.trim()} />
          <input className="field" aria-label={`Specification ${i + 1} value`} placeholder="Value, e.g. 2 mm" value={s.value} onChange={e => setSpec(i, { value: e.target.value })} required={!!s.name.trim()} />
          <button type="button" className="btn btn-danger" aria-label={`Remove specification ${i + 1}`} onClick={() => set("specifications", specs.filter((_, n) => n !== i))}>Remove</button>
        </div>)}
        <button type="button" className="btn btn-dark" onClick={() => set("specifications", [...specs, { name: "", value: "" }])}>Add specification</button>
      </fieldset>
      <label className="label">Main image<input className="field" type="file" accept="image/png,image/jpeg,image/webp" onChange={e => { void upload(e.target.files?.[0]); e.target.value = ""; }} /></label>
      {form.main_image && <img src={form.main_image} alt="Product preview" style={{ width: 160, height: 120, objectFit: "cover", borderRadius: 10 }} />}
      <label className="label">Additional gallery images (select multiple)<input className="field" type="file" multiple accept="image/png,image/jpeg,image/webp" onChange={e => { void uploadGallery(e.target.files); e.target.value = ""; }} /></label>
      <div className="gallery-edit">{(form.gallery_images || []).map((url, i) => <div key={url}><img src={url} alt={`Gallery ${i + 1}`} /><button type="button" className="btn btn-danger" onClick={() => set("gallery_images", (form.gallery_images || []).filter(x => x !== url))}>Remove</button></div>)}</div>
      <div className="cms-row">
        <label className="label">Stock<select className="field" value={form.stock_status || "On Request"} onChange={e => set("stock_status", e.target.value)}><option>On Request</option><option>In Stock</option><option>Out of Stock</option></select></label>
        <label className="label">Display order<input className="field" type="number" value={form.sort_order ?? 0} onChange={e => set("sort_order", Number(e.target.value))} /></label>
      </div>
      <label className="check"><input type="checkbox" checked={!!form.is_published} onChange={e => set("is_published", e.target.checked)} /> Published</label>
      <label className="check"><input type="checkbox" checked={!!form.is_featured} onChange={e => set("is_featured", e.target.checked)} /> Featured on the homepage</label>
      <div className="button-row"><button className="btn" disabled={busy}>{busy ? "Saving…" : "Save product"}</button>{(editing || form.name) && <button type="button" className="btn btn-dark" onClick={() => { setForm(blank()); setEditing(null); setMsg(""); }}>Cancel</button>}</div>
      {msg && <p role="status">{msg}</p>}
    </form>
    <section>
      <h2>Products ({rows.length})</h2>
      <div className="cms-row">
        <input className="field" type="search" aria-label="Search products" placeholder="Search name, brand or category" value={search} onChange={e => setSearch(e.target.value)} />
        <select className="field" aria-label="Filter products" value={show} onChange={e => setShow(e.target.value)}><option value="all">All products</option><option value="published">Published</option><option value="draft">Drafts</option><option value="sale">With a sale price</option><option value="out">Out of stock</option></select>
      </div>
      <BulkPrices rows={rows} categories={categories} onDone={async text => { await load(); setEditing(null); setForm(blank()); setMsg(text); }} />
      <div className="cms-list">{shown.map(p => <article className="card cms-item" key={p.id}>
        {p.main_image && <img src={p.main_image} alt="" />}
        <div className="cms-item-body"><b>{p.name}</b>
          <small>{[categories.find(c => c.id === p.category_id)?.name, p.brand, p.price != null ? formatMoney(Number(p.price), p.price_currency || BASE) : "No price", p.stock_status, p.is_published ? "Published" : "Draft"].filter(Boolean).join(" · ")}</small>
          <div className="button-row"><button className="btn" onClick={() => open(p, false)}>Edit</button><button className="btn-secondary" onClick={() => void togglePublished(p)}>{p.is_published ? "Hide" : "Publish"}</button><button className="btn-secondary" onClick={() => open(p, true)}>Copy</button><button className="btn btn-danger" onClick={() => void remove(p.id)}>Delete</button></div>
        </div>
      </article>)}</div>
      {!shown.length && <p className="muted">{rows.length ? "No products match." : "No products yet."}</p>}
    </section>
  </div>;
}

/** Raises or lowers many prices at once. The database applies it as a single step. */
function BulkPrices({ rows, categories, onDone }: { rows: Product[]; categories: Category[]; onDone: (message: string) => Promise<void> }) {
  const [percent, setPercent] = useState("");
  const [currency, setCurrency] = useState(BASE);
  const [category, setCategory] = useState("");
  const [round, setRound] = useState(1);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const inUse = [...new Set([BASE, ...rows.filter(p => p.price != null).map(p => p.price_currency || BASE)])];
  const affected = rows.filter(p => p.price != null && (p.price_currency || BASE) === currency && (!category || p.category_id === category));

  async function apply() {
    const change = Number(percent);
    if (!percent || !change || change < -90 || change > 500) { setError("Enter a percentage between -90 and 500, such as 10 or -5."); return; }
    if (!confirm(`${change > 0 ? "Raise" : "Lower"} ${affected.length} ${currency} price(s) by ${Math.abs(change)}%? There is no undo button.`)) return;
    setBusy(true); setError("");
    const { data, error } = await createClient().rpc("adjust_prices", { p_percent: change, p_currency: currency, p_round: round, p_category: category || null });
    setBusy(false);
    if (error) { setError(error.message); return; }
    setPercent(""); await onDone(`${data} price(s) changed.`);
  }

  return <details className="card bulk"><summary>Change many prices at once</summary>
    <div className="cms-row">
      <label className="label">Change by %<input className="field" type="number" step="0.1" placeholder="10 or -5" value={percent} onChange={e => setPercent(e.target.value)} /></label>
      <label className="label">Prices typed in<select className="field" value={currency} onChange={e => { setCurrency(e.target.value); setRound(1); }}>{inUse.map(c => <option key={c}>{c}</option>)}</select></label>
      <label className="label">Category<select className="field" value={category} onChange={e => setCategory(e.target.value)}><option value="">All</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <label className="label">Round to nearest<select className="field" value={round} onChange={e => setRound(Number(e.target.value))}>{[1, 10, 100, 1000, 5000].map(n => <option key={n} value={n}>{n.toLocaleString("en")}</option>)}</select></label>
    </div>
    <div className="button-row"><button type="button" className="btn btn-dark" disabled={busy || !affected.length} onClick={() => void apply()}>Change {affected.length} price(s)</button></div>
    {error && <p role="alert">{error}</p>}
  </details>;
}
