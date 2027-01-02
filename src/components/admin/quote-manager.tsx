"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { BASE, CURRENCIES, convert, formatMoney, today, type CurrencySettings } from "@/lib/currencies";
import { quoteNumber, quoteTotals, QUOTE_STATUSES, type Quote, type QuoteLine } from "@/lib/quotes";
import type { QuoteDefaults } from "@/lib/site-settings";

type Draft = Omit<Quote, "id" | "number">;
type Enquiry = { id: string; name: string; phone: string; email: string | null } | null;
type ProductOption = { id: string; name: string; price: number | null; currency: string };
const emptyLine = (): QuoteLine => ({ description: "", qty: 1, unit_price: 0 });

function blank(defaults: QuoteDefaults, enquiry: Enquiry): Draft {
  const issued = today(), until = new Date(`${issued}T12:00:00Z`);
  until.setUTCDate(until.getUTCDate() + defaults.valid_days);
  return {
    status: "Draft", customer_name: enquiry?.name || "", customer_phone: enquiry?.phone || "", customer_email: enquiry?.email || "", customer_address: "", title: "",
    currency: BASE, lines: [emptyLine()], discount_percent: 0, vat_percent: defaults.vat_percent, issue_date: issued, valid_until: until.toISOString().slice(0, 10),
    notes: defaults.notes, message_id: enquiry?.id || null,
  };
}

export default function QuoteManager({ currencies, defaults, enquiry, products }: { currencies: CurrencySettings; defaults: QuoteDefaults; enquiry: Enquiry; products: ProductOption[] }) {
  const [db] = useState(createClient);
  const [rows, setRows] = useState<Quote[]>([]);
  const [form, setForm] = useState<Draft>(() => blank(defaults, enquiry));
  const [editing, setEditing] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const { data, error } = await db.from("quotes").select("*").order("created_at", { ascending: false }).limit(300);
    if (error) setMsg(error.message); else setRows((data || []) as Quote[]);
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- load once when the page opens
  useEffect(() => { void load(); }, []);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setForm(f => ({ ...f, [key]: value }));
  const setLine = (index: number, change: Partial<QuoteLine>) => set("lines", form.lines.map((l, i) => i === index ? { ...l, ...change } : l));
  const totals = quoteTotals(form);
  const inCurrency = (amount: number, from: string, to: string) => { const v = convert(amount, from, to, currencies); return v === null ? null : Math.round(v * 100) / 100; };

  function changeCurrency(to: string) {
    const lines = form.lines.map(l => ({ ...l, unit_price: inCurrency(Number(l.unit_price), form.currency, to) }));
    if (lines.some(l => l.unit_price === null)) { setMsg(`There is no exchange rate between ${form.currency} and ${to}.`); return; }
    setForm(f => ({ ...f, currency: to, lines: lines as QuoteLine[] }));
    if (form.lines.some(l => Number(l.unit_price))) setMsg(`Prices converted to ${to} at your current rates. Check them before sending.`);
  }
  function addProduct(id: string) {
    const p = products.find(x => x.id === id);
    if (!p) return;
    const price = p.price === null ? 0 : inCurrency(p.price, p.currency, form.currency);
    const line = { description: p.name, qty: 1, unit_price: price ?? 0 };
    setForm(f => ({ ...f, lines: [...f.lines.filter(l => l.description.trim() || Number(l.unit_price)), line] }));
    setMsg(p.price === null || price === null ? `${p.name} has no usable price. Type one in.` : "");
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const lines = form.lines.filter(l => l.description.trim());
    if (!lines.length) { setMsg("Add at least one item with a description."); return; }
    setBusy(true); setMsg("");
    const payload = { ...form, lines, customer_name: form.customer_name.trim(), valid_until: form.valid_until || null };
    const { data, error } = editing ? await db.from("quotes").update(payload).eq("id", editing).select("id,number").single() : await db.from("quotes").insert(payload).select("id,number").single();
    setBusy(false);
    if (error) { setMsg(error.message); return; }
    setMsg(`${quoteNumber(data.number)} saved.`); setSavedId(data.id);
    setEditing(null); setForm(blank(defaults, null)); await load();
  }
  function open(q: Quote, copy: boolean) {
    const fresh = blank(defaults, null);
    const fields = Object.fromEntries(Object.keys(fresh).map(k => [k, q[k as keyof Quote]])) as unknown as Draft;
    setForm(copy ? { ...fields, status: "Draft", issue_date: fresh.issue_date, valid_until: fresh.valid_until, message_id: null } : fields);
    setEditing(copy ? null : q.id); setSavedId(null); setMsg(copy ? "This is a copy. Save it to give it a new number." : "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  async function setStatus(q: Quote, status: string) {
    const { error } = await db.from("quotes").update({ status }).eq("id", q.id);
    setMsg(error?.message || `${quoteNumber(q.number)} marked ${status.toLowerCase()}.`);
    if (!error) { if (editing === q.id) set("status", status as Quote["status"]); await load(); }
  }
  async function remove(q: Quote) {
    if (!confirm(`Permanently delete ${quoteNumber(q.number)}?`)) return;
    const { error } = await db.from("quotes").delete().eq("id", q.id);
    setMsg(error?.message || "Quotation deleted.");
    if (!error) { if (editing === q.id) { setEditing(null); setForm(blank(defaults, null)); } if (savedId === q.id) setSavedId(null); await load(); }
  }

  const money = (n: number) => formatMoney(n, form.currency);
  const codes = [...new Set([BASE, ...currencies.list.map(r => r.code), form.currency])];
  return <div className="admin-stack">
    <form className="card cms-form" onSubmit={save}>
      <h2>{editing ? "Edit quotation" : "New quotation"}</h2>
      <div className="cms-row">
        <label className="label">Customer name<input className="field" required value={form.customer_name} onChange={e => set("customer_name", e.target.value)} /></label>
        <label className="label">Phone<input className="field" type="tel" value={form.customer_phone || ""} onChange={e => set("customer_phone", e.target.value)} /></label>
        <label className="label">Email<input className="field" type="email" value={form.customer_email || ""} onChange={e => set("customer_email", e.target.value)} /></label>
      </div>
      <label className="label">Customer address<input className="field" value={form.customer_address || ""} onChange={e => set("customer_address", e.target.value)} /></label>
      <label className="label">What it is for<input className="field" placeholder="Boundary survey, Ikeja" value={form.title || ""} onChange={e => set("title", e.target.value)} /></label>
      <div className="cms-row">
        <label className="label">Currency<select className="field" value={form.currency} onChange={e => changeCurrency(e.target.value)}>{codes.map(c => <option key={c} value={c}>{c} {CURRENCIES[c]?.name}</option>)}</select></label>
        <label className="label">Date<input className="field" type="date" required value={form.issue_date} onChange={e => set("issue_date", e.target.value)} /></label>
        <label className="label">Valid until<input className="field" type="date" value={form.valid_until || ""} onChange={e => set("valid_until", e.target.value)} /></label>
      </div>
      <fieldset className="specs"><legend className="label">Items</legend>
        {form.lines.map((l, i) => <div className="quote-line" key={i}>
          <input className="field" aria-label={`Item ${i + 1} description`} placeholder="Description" value={l.description} onChange={e => setLine(i, { description: e.target.value })} required={!!Number(l.unit_price)} />
          <input className="field" aria-label={`Item ${i + 1} quantity`} type="number" min={0} step="any" value={l.qty} onChange={e => setLine(i, { qty: Number(e.target.value) })} />
          <input className="field" aria-label={`Item ${i + 1} price each`} type="number" min={0} step="0.01" placeholder="Price each" value={l.unit_price || ""} onChange={e => setLine(i, { unit_price: Number(e.target.value) })} />
          <button type="button" className="btn-secondary" aria-label={`Remove item ${i + 1}`} onClick={() => set("lines", form.lines.filter((_, n) => n !== i))}>Remove</button>
        </div>)}
        <div className="cms-row"><button type="button" className="btn-secondary" onClick={() => set("lines", [...form.lines, emptyLine()])}>Add a blank item</button>
          {!!products.length && <select className="field" aria-label="Add a product" value="" onChange={e => addProduct(e.target.value)}><option value="">Add a product…</option>{products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>}</div>
      </fieldset>
      <div className="cms-row">
        <label className="label">Discount %<input className="field" type="number" min={0} max={100} step="0.01" value={form.discount_percent} onChange={e => set("discount_percent", Number(e.target.value))} /></label>
        <label className="label">VAT %<input className="field" type="number" min={0} max={100} step="0.01" value={form.vat_percent} onChange={e => set("vat_percent", Number(e.target.value))} /></label>
      </div>
      <label className="label">Terms and payment details<textarea className="field" rows={3} value={form.notes || ""} onChange={e => set("notes", e.target.value)} /></label>
      <p className="quote-sum">Subtotal {money(totals.subtotal)}{!!totals.discount && ` · Discount ${money(totals.discount)}`}{!!totals.vat && ` · VAT ${money(totals.vat)}`} · <b>Total {money(totals.total)}</b></p>
      <div className="button-row"><button className="btn" disabled={busy}>{busy ? "Saving…" : "Save quotation"}</button>{editing && <button type="button" className="btn btn-dark" onClick={() => { setEditing(null); setForm(blank(defaults, null)); setMsg(""); }}>Cancel</button>}</div>
      {msg && <p role="status">{msg} {savedId && <Link href={`/admin/quotes/${savedId}`} className="text-link">Open to print or share</Link>}</p>}
    </form>
    <section><h2>Saved quotations ({rows.length})</h2>
      {rows.map(q => <article className="card cms-item" key={q.id}><div className="cms-item-body">
        <b>{quoteNumber(q.number)} · {q.customer_name}</b>
        <small>{[q.title, formatMoney(quoteTotals(q).total, q.currency), q.status === "Sent" && q.valid_until && q.valid_until < today() ? "Expired" : null].filter(Boolean).join(" · ")}</small>
        <div className="button-row"><Link className="btn" href={`/admin/quotes/${q.id}`}>Open</Link>
          <select className="field status-select" aria-label={`Status of ${quoteNumber(q.number)}`} value={q.status} onChange={e => void setStatus(q, e.target.value)}>{QUOTE_STATUSES.map(s => <option key={s}>{s}</option>)}</select>
          <button className="btn-secondary" onClick={() => open(q, false)}>Edit</button><button className="btn-secondary" onClick={() => open(q, true)}>Copy</button><button className="btn btn-danger" onClick={() => void remove(q)}>Delete</button></div>
      </div></article>)}
      {!rows.length && <p className="muted">No quotations yet.</p>}
    </section>
  </div>;
}
