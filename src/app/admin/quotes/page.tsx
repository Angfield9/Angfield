import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { getCurrencySettings } from "@/lib/price";
import { parseQuoteDefaults } from "@/lib/site-settings";
import QuoteManager from "@/components/admin/quote-manager";
export const dynamic = "force-dynamic";

export default async function Quotes({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  const { supabase } = await requireAdmin();
  const messageId = z.string().uuid().safeParse((await searchParams).message);
  const [currencies, { data: defaults }, { data: products }, { data: enquiry }] = await Promise.all([
    getCurrencySettings(),
    supabase.from("settings").select("value").eq("key", "quote_defaults").maybeSingle(),
    supabase.from("products").select("*").order("name"),
    messageId.success ? supabase.from("messages").select("id,name,phone,email").eq("id", messageId.data).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  return <><h1>Quotations</h1><p className="muted">Write a quotation, then open it to print, save as PDF or share on WhatsApp.</p>
    <QuoteManager key={enquiry?.id || "new"} currencies={currencies} defaults={parseQuoteDefaults(defaults?.value)} enquiry={enquiry}
      products={(products || []).map(p => ({ id: p.id, name: p.name, price: p.price == null ? null : Number(p.price), currency: p.price_currency || "NGN" }))} /></>;
}
