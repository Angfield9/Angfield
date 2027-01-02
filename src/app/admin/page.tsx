import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { getCurrencySettings } from "@/lib/price";
import { BASE, formatMoney, today } from "@/lib/currencies";
import { quoteNumber, quoteTotals, type Quote } from "@/lib/quotes";
export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const { supabase } = await requireAdmin();
  const head = { count: "exact" as const, head: true };
  const [unread, open, live, drafts, projects, { data: messages }, { data: sent }, { data: rows }, rates] = await Promise.all([
    supabase.from("messages").select("id", head).eq("is_read", false),
    supabase.from("messages").select("id", head).in("status", ["New", "Contacted"]),
    supabase.from("products").select("id", head).eq("is_published", true),
    supabase.from("products").select("id", head).eq("is_published", false),
    supabase.from("projects").select("id", head).eq("is_published", true),
    supabase.from("messages").select("id,name,message,is_read,created_at").order("created_at", { ascending: false }).limit(5),
    supabase.from("quotes").select("*").eq("status", "Sent").order("valid_until"),
    supabase.from("settings").select("key,value").in("key", ["logo_url", "whatsapp", "phone", "email", "address", "business_hours"]),
    getCurrencySettings(),
  ]);
  const s = Object.fromEntries((rows || []).map(r => [r.key, r.value]));
  const quotes = (sent || []) as Quote[];
  const tiles = [
    { label: "Unread messages", value: unread.count, href: "/admin/messages" }, { label: "Enquiries to follow up", value: open.count, href: "/admin/messages?stage=open" },
    { label: "Quotations awaiting a reply", value: quotes.length, href: "/admin/quotes" }, { label: "Products on the website", value: live.count, href: "/admin/products" },
    { label: "Projects on the website", value: projects.count, href: "/admin/projects" },
  ];
  const ageInDays = rates.updated ? (Date.parse(today()) - Date.parse(rates.updated)) / 86400000 : 0;
  const todo = [
    !s.logo_url && { text: "Add your logo", href: "/admin/settings" }, !s.whatsapp && { text: "Add your WhatsApp number", href: "/admin/settings" },
    !(s.phone && s.email && s.address) && { text: "Complete your phone, email and address", href: "/admin/settings" }, !s.business_hours && { text: "Add your opening hours", href: "/admin/settings" },
    !live.count && { text: drafts.count ? `Publish a product (${drafts.count} in draft)` : "Add your first product", href: "/admin/products" },
    !projects.count && { text: "Add a project you have completed", href: "/admin/projects" },
    (!!rates.held?.length || (!!rates.list.length && ageInDays > 7)) && { text: `Check your exchange rates${rates.updated ? ` (last updated ${rates.updated})` : ""}`, href: "/admin/currencies" },
  ].filter(t => !!t);

  return <>
    <h1>Overview</h1>
    <div className="tiles">{tiles.map(t => <Link className="card tile" href={t.href} key={t.label}><span className="muted">{t.label}</span><strong>{t.value ?? 0}</strong></Link>)}</div>
    <div className="button-row"><Link className="btn" href="/admin/quotes">New quotation</Link><Link className="btn-secondary" href="/admin/products">Add a product</Link><Link className="btn-secondary" href="/admin/projects">Add a project</Link><Link className="btn-secondary" href="/admin/settings">Edit announcement</Link></div>
    <div className="panels">
      {!!todo.length && <section className="card cms-form"><h2>To finish</h2><ul className="plain-list">{todo.map(t => <li key={t.text}><Link className="text-link" href={t.href}>{t.text}</Link></li>)}</ul></section>}
      <section className="card cms-form"><h2>Latest messages</h2>{messages?.length ? <ul className="plain-list">{messages.map(m => <li key={m.id}><Link href="/admin/messages"><b>{m.name}</b>{!m.is_read && <span className="enquiry-badge unread">New</span>}<br /><span className="muted">{m.message.length > 90 ? `${m.message.slice(0, 90)}…` : m.message}</span></Link></li>)}</ul> : <p className="muted">No messages yet.</p>}</section>
      {!!quotes.length && <section className="card cms-form"><h2>Quotations awaiting a reply</h2><ul className="plain-list">{quotes.slice(0, 5).map(q => <li key={q.id}><Link className="text-link" href={`/admin/quotes/${q.id}`}>{quoteNumber(q.number)} · {q.customer_name}</Link><br /><span className="muted">{formatMoney(quoteTotals(q).total, q.currency)}{q.valid_until && (q.valid_until < today() ? " · Expired" : ` · Valid until ${q.valid_until}`)}</span></li>)}</ul></section>}
      <section className="card cms-form"><h2>Exchange rates</h2>{rates.list.length ? <ul className="plain-list">{rates.list.map(r => <li key={r.code}>1 {r.code} = <b>{formatMoney(r.rate, BASE)}</b></li>)}</ul> : <p className="muted">Visitors only see naira.</p>}<Link className="text-link" href="/admin/currencies">Manage currencies</Link></section>
    </div>
  </>;
}
