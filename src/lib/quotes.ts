export type QuoteLine = { description: string; qty: number; unit_price: number };
export type Quote = {
  id: string; number: number; status: "Draft" | "Sent" | "Accepted" | "Declined"; customer_name: string; customer_phone: string | null; customer_email: string | null;
  customer_address: string | null; title: string | null; currency: string; lines: QuoteLine[]; discount_percent: number; vat_percent: number;
  issue_date: string; valid_until: string | null; notes: string | null; message_id: string | null;
};
export const QUOTE_STATUSES: Quote["status"][] = ["Draft", "Sent", "Accepted", "Declined"];
export const quoteNumber = (n: number) => `QUO-${String(n).padStart(4, "0")}`;

const cents = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
export const lineTotal = (l: QuoteLine) => cents(Number(l.qty) * Number(l.unit_price));
/** VAT is charged on the amount after the discount. */
export function quoteTotals(q: Pick<Quote, "lines" | "discount_percent" | "vat_percent">) {
  const subtotal = cents((q.lines || []).reduce((sum, l) => sum + lineTotal(l), 0));
  const discount = cents(subtotal * Number(q.discount_percent) / 100);
  const vat = cents((subtotal - discount) * Number(q.vat_percent) / 100);
  return { subtotal, discount, vat, total: cents(subtotal - discount + vat) };
}
/** Formats a YYYY-MM-DD date without shifting it by time zone. */
export const longDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { dateStyle: "long", timeZone: "UTC" });
