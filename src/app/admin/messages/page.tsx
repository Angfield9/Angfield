import { requireAdmin } from "@/lib/admin";
import Link from "next/link";
import { clearAllEnquiries, deleteEnquiry, markEnquiryRead, updateEnquiry } from "./actions";

export const dynamic = "force-dynamic";

const STAGES = ["New", "Contacted", "Quoted", "Won", "Lost"];

const notices: Record<string, string> = {
  updated: "Enquiry updated.", deleted: "Enquiry deleted.", cleared: "All enquiries were cleared.",
  "reauth-failed": "Password verification failed. No enquiries were deleted.",
  "confirmation-failed": "The confirmation phrase did not match. Nothing was deleted.",
  error: "The operation could not be completed. Please try again.", invalid: "The request was invalid.",
};

export default async function Messages({ searchParams }: { searchParams: Promise<{ status?: string; stage?: string }> }) {
  const { supabase } = await requireAdmin(true);
  const params = await searchParams;
  const [{ data, error }, { count }] = await Promise.all([
    supabase.from("messages").select("*").order("created_at", { ascending: false }).limit(500),
    supabase.from("messages").select("id", { count: "exact", head: true }),
  ]);
  if (error) throw new Error("Unable to load enquiries securely.");
  const all = (data || []).map((item) => ({ ...item, stage: item.status || "New" }));
  const unread = all.filter((item) => !item.is_read).length;
  const filter = params.stage === "open" || STAGES.includes(params.stage || "") ? params.stage! : "";
  const enquiries = all.filter((item) => !filter || (filter === "open" ? ["New", "Contacted"].includes(item.stage) : item.stage === filter));

  return <div className="enquiries-page">
    <header className="enquiries-header">
      <div><span className="eyebrow">INBOX / CUSTOMER CONTACT</span><h1>Enquiries</h1><p>Review incoming requests and keep a reliable record of customer conversations.</p></div>
      <div className="enquiry-stats"><div><strong>{count ?? all.length}</strong><span>Total enquiries</span></div><div><strong>{unread}</strong><span>Unread shown</span></div></div>
    </header>
    {params.status && notices[params.status] && <div className={`enquiry-notice ${params.status === "error" || params.status.includes("failed") ? "is-error" : ""}`} role="status">{notices[params.status]}</div>}
    <section className="enquiry-toolbar"><div><h2>Customer messages</h2><p>Showing {enquiries.length} of {count ?? all.length} records.</p></div><a className="btn-secondary" href="/admin/messages/export" download>Download for Excel</a><details className="danger-disclosure"><summary>Clear all enquiries</summary><div className="danger-panel"><strong>Permanent data deletion</strong><p>This action removes every enquiry. It cannot be undone from this dashboard. Confirm your owner password and type the exact phrase below.</p><form action={clearAllEnquiries} className="danger-form"><label>Owner account password<input name="password" type="password" autoComplete="current-password" required minLength={1}/></label><label>Type <code>DELETE ALL ENQUIRIES</code><input name="confirmation" required autoComplete="off" placeholder="DELETE ALL ENQUIRIES"/></label><button className="btn-danger" type="submit">Verify and permanently clear</button></form></div></details></section>
    <nav className="stage-tabs" aria-label="Filter by stage">{[["", "All"], ["open", "To follow up"], ...STAGES.map((x) => [x, x])].map(([key, label]) => <Link key={key} href={key ? `/admin/messages?stage=${key}` : "/admin/messages"} aria-current={filter === key ? "page" : undefined}>{label}</Link>)}</nav>
    <section className="enquiry-list">
      {enquiries.length === 0 ? <div className="enquiry-empty"><span>✉</span><h2>{all.length ? "Nothing at this stage" : "No enquiries yet"}</h2><p>{all.length ? "Choose another stage above." : "New customer enquiries will appear here."}</p></div> : enquiries.map((item) => <article className={`enquiry-card ${item.is_read ? "is-read" : "is-unread"}`} key={item.id}>
        <div className="enquiry-card-top"><div className="enquiry-person"><span className="avatar" aria-hidden="true">{item.name.trim().slice(0,1).toUpperCase()}</span><div><h3>{item.name}</h3><span className="enquiry-date">{new Date(item.created_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</span></div></div><span className={`enquiry-badge ${item.is_read ? "read" : "unread"}`}>{item.is_read ? "Read" : "New enquiry"}</span></div>
        <div className="enquiry-contact"><a href={`tel:${item.phone}`}>{item.phone}</a>{item.email && <a href={`mailto:${item.email}`}>{item.email}</a>}</div>
        {item.service && <p className="enquiry-service"><b>Service:</b> {item.service}</p>}<p className="enquiry-message">{item.message}</p>
        <form action={updateEnquiry} className="enquiry-follow-up"><input type="hidden" name="id" value={item.id}/><label>Stage<select name="status" className="field" defaultValue={item.stage}>{STAGES.map((x) => <option key={x}>{x}</option>)}</select></label><label>Private notes<textarea name="notes" className="field" rows={1} maxLength={5000} defaultValue={item.owner_notes || ""}/></label><button className="btn-secondary" type="submit">Save follow-up</button></form>
        <div className="enquiry-actions"><Link className="btn-secondary" href={`/admin/quotes?message=${item.id}`}>Write a quotation</Link><form action={markEnquiryRead}><input type="hidden" name="id" value={item.id}/><input type="hidden" name="read" value={String(!item.is_read)}/><button className="btn-secondary" type="submit">{item.is_read ? "Mark as unread" : "Mark as read"}</button></form><details className="delete-one"><summary>Delete enquiry</summary><form action={deleteEnquiry}><input type="hidden" name="id" value={item.id}/><label>Confirm with owner password<input name="password" type="password" autoComplete="current-password" required/></label><button className="btn-danger" type="submit">Verify and delete</button></form></details></div>
      </article>)}
    </section>
    <p className="enquiry-security-note">Protected area · Server-side owner allowlist and MFA checks · Password re-verification required for deletion.</p>
  </div>;
}
