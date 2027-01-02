import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { BASE, CURRENCIES, convert, formatMoney, parseCurrencySettings, today, type CurrencySettings } from "@/lib/currencies";
import { getLiveRates } from "@/lib/rates";

export type PricedProduct = {
  show_price: boolean; price: number | null; price_currency?: string | null; price_unit?: string | null;
  price_from?: boolean | null; sale_price?: number | null; sale_ends?: string | null;
};

/** Saved currency settings, with today's rates applied when automatic rates are on. */
export const getCurrencySettings = cache(async (): Promise<CurrencySettings & { held?: string[] }> => {
  const db = await createClient();
  const { data } = await db.from("settings").select("value").eq("key", "currencies").maybeSingle();
  const settings = parseCurrencySettings(data?.value);
  if (!settings.auto || !settings.list.length) return settings;
  const live = await getLiveRates();
  if (!live) return settings;
  const held: string[] = [];
  const list = settings.list.map(r => {
    const next = live.rates[r.code];
    // A rate that doubles or halves against the saved one may be bad data, so keep the saved rate until the owner checks it.
    if (next && next < r.rate * 2 && next > r.rate / 2) return { ...r, rate: next };
    held.push(r.code);
    return r;
  });
  return { ...settings, updated: live.date, list, held };
});

/** Everything a page needs to show prices in the currency this visitor chose. Naira is the default. */
export const getPricing = cache(async () => {
  const [settings, jar] = await Promise.all([getCurrencySettings(), cookies()]);
  const choices = [BASE, ...settings.list.filter(r => r.visible).map(r => r.code)];
  const wanted = jar.get("currency")?.value || "";
  const currency = choices.includes(wanted) ? wanted : BASE;

  function show(amount: number, from: string, to: string) {
    const converted = convert(amount, from, to, settings);
    // Without a rate, show the price as it was typed instead of a wrong one.
    return converted === null ? formatMoney(amount, from) : formatMoney(converted, to);
  }

  /** Returns null when visitors should see "Request Price". */
  function price(p: PricedProduct) {
    if (!p.show_price || p.price == null) return null;
    const from = p.price_currency || BASE, full = Number(p.price);
    const sale = p.sale_price == null ? null : Number(p.sale_price);
    const onSale = sale !== null && sale < full && (!p.sale_ends || p.sale_ends >= today());
    const now = onSale ? sale : full;
    return {
      now: show(now, from, currency),
      was: onSale ? show(full, from, currency) : null,
      naira: currency === BASE ? null : show(now, from, BASE),
      saleEnds: onSale ? p.sale_ends || null : null,
      unit: p.price_unit || null, startsFrom: !!p.price_from,
    };
  }
  return { currency, price, options: choices.map(code => ({ code, label: `${CURRENCIES[code].symbol.trim()} ${CURRENCIES[code].name}` })) };
});
export type Pricing = Awaited<ReturnType<typeof getPricing>>;
