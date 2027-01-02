import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { formatMoney } from "@/lib/currencies";
import { whatsappNumber } from "@/lib/phone";
import { lineTotal, longDate, quoteNumber, quoteTotals, type Quote } from "@/lib/quotes";
import { PrintButton } from "@/components/admin/print-button";
export const dynamic = "force-dynamic";
// Browsers suggest the page title as the PDF file name.
export const metadata: Metadata = { title: "Quotation" };

export default async function QuotePage({ params }: { params: Promise<{ id: string }> }) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const [{ data }, { data: settings }] = await Promise.all([
    supabase.from("quotes").select("*").eq("id", id).maybeSingle(),
    supabase.from("settings").select("key,value").in("key", ["company_name", "logo_url", "address", "phone", "email"]),
  ]);
  if (!data) notFound();
  const q = data as Quote, s = Object.fromEntries((settings || []).map(r => [r.key, String(r.value || "")]));
  const totals = quoteTotals(q), money = (n: number) => formatMoney(n, q.currency);
  const phone = whatsappNumber(q.customer_phone);
  const summary = [
    `Hello ${q.customer_name}, here is quotation ${quoteNumber(q.number)} from ${s.company_name}${q.title ? ` for ${q.title}` : ""}.`,
    ...q.lines.map(l => `- ${l.description} x ${l.qty}: ${money(lineTotal(l))}`), `Total: ${money(totals.total)}`, q.valid_until ? `Valid until ${longDate(q.valid_until)}.` : "",
  ].filter(Boolean).join("\n");

  return <>
    <div className="button-row no-print"><Link className="btn-secondary" href="/admin/quotes">Back to quotations</Link><PrintButton />
      {phone && <a className="btn btn-dark" target="_blank" rel="noreferrer" href={`https://wa.me/${phone}?text=${encodeURIComponent(summary)}`}>Send summary on WhatsApp</a>}</div>
    <article className="quote-sheet">
      <header><div>{s.logo_url && <img src={s.logo_url} alt="" />}<h2>{s.company_name}</h2><p>{s.address}</p><p>{[s.phone, s.email].filter(Boolean).join(" · ")}</p></div>
        <div className="quote-meta"><h1>Quotation</h1><p><b>{quoteNumber(q.number)}</b></p><p>Date: {longDate(q.issue_date)}</p>{q.valid_until && <p>Valid until: {longDate(q.valid_until)}</p>}</div></header>
      <section><p className="muted">Prepared for</p><p><b>{q.customer_name}</b></p>{[q.customer_address, q.customer_phone, q.customer_email].filter(Boolean).map(v => <p key={v}>{v}</p>)}</section>
      {q.title && <h3>{q.title}</h3>}
      <table><thead><tr><th>Description</th><th>Qty</th><th>Price each</th><th>Amount</th></tr></thead>
        <tbody>{q.lines.map((l, i) => <tr key={i}><td>{l.description}</td><td>{l.qty}</td><td>{money(Number(l.unit_price))}</td><td>{money(lineTotal(l))}</td></tr>)}</tbody>
        <tfoot>
          <tr><th colSpan={3}>Subtotal</th><td>{money(totals.subtotal)}</td></tr>
          {!!totals.discount && <tr><th colSpan={3}>Discount ({Number(q.discount_percent)}%)</th><td>-{money(totals.discount)}</td></tr>}
          {!!totals.vat && <tr><th colSpan={3}>VAT ({Number(q.vat_percent)}%)</th><td>{money(totals.vat)}</td></tr>}
          <tr className="grand"><th colSpan={3}>Total</th><td>{money(totals.total)}</td></tr>
        </tfoot></table>
      {q.notes && <section><p className="muted">Terms and payment details</p><p className="prose">{q.notes}</p></section>}
    </article>
  </>;
}
