import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

const getCurrency = cache(async () => {
  const db = await createClient();
  const { data } = await db.from("settings").select("value").eq("key", "currency").maybeSingle();
  return String(data?.value || "").trim();
});

/** Returns a formatter that gives the price, or "Request Price" when the owner has not chosen to show one. */
export async function getPriceFormatter() {
  const currency = await getCurrency();
  // A word or code such as "NGN" needs a space before the number; a symbol such as "$" does not.
  const prefix = /[a-z]$/i.test(currency) ? `${currency} ` : currency;
  return (p: { show_price: boolean; price: number | null }) => {
    if (!p.show_price || p.price == null) return "Request Price";
    const digits = Number.isInteger(Number(p.price)) ? 0 : 2;
    return prefix + Number(p.price).toLocaleString("en", { minimumFractionDigits: digits, maximumFractionDigits: 2 });
  };
}
