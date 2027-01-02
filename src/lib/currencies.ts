/** Currency rules shared by the public site and the admin area. Naira is always the main currency. */
export const BASE = "NGN";

export const CURRENCIES: Record<string, { name: string; symbol: string; decimals?: 0 }> = {
  NGN: { name: "Nigerian naira", symbol: "₦" },
  USD: { name: "US dollar", symbol: "$" },
  GBP: { name: "British pound", symbol: "£" },
  EUR: { name: "Euro", symbol: "€" },
  CAD: { name: "Canadian dollar", symbol: "CA$" },
  AUD: { name: "Australian dollar", symbol: "A$" },
  GHS: { name: "Ghanaian cedi", symbol: "GH₵" },
  XOF: { name: "West African CFA franc", symbol: "CFA ", decimals: 0 },
  XAF: { name: "Central African CFA franc", symbol: "FCFA ", decimals: 0 },
  ZAR: { name: "South African rand", symbol: "R" },
  KES: { name: "Kenyan shilling", symbol: "KSh " },
  EGP: { name: "Egyptian pound", symbol: "E£" },
  AED: { name: "UAE dirham", symbol: "AED " },
  SAR: { name: "Saudi riyal", symbol: "SAR " },
  CNY: { name: "Chinese yuan", symbol: "CN¥" },
  INR: { name: "Indian rupee", symbol: "₹" },
  JPY: { name: "Japanese yen", symbol: "JP¥", decimals: 0 },
  CHF: { name: "Swiss franc", symbol: "CHF " },
};

/** `rate` is the number of naira for one unit of the currency. */
export type Rate = { code: string; rate: number; visible: boolean };
export type CurrencySettings = { auto: boolean; round: number; updated: string; list: Rate[] };

/** Reads the saved setting defensively: anything malformed is dropped rather than shown as a wrong price. */
export function parseCurrencySettings(raw: unknown): CurrencySettings {
  const value = (raw && typeof raw === "object" ? raw : {}) as Partial<CurrencySettings>;
  const seen = new Set<string>([BASE]);
  const list = (Array.isArray(value.list) ? value.list : []).flatMap(r => {
    const code = String(r?.code || ""), rate = Number(r?.rate);
    if (!CURRENCIES[code] || seen.has(code) || !Number.isFinite(rate) || rate <= 0) return [];
    seen.add(code);
    return [{ code, rate, visible: r.visible !== false }];
  });
  const round = Number(value.round);
  return { auto: value.auto === true, round: round > 0 ? round : 1, updated: String(value.updated || ""), list };
}

const rateOf = (code: string, settings: CurrencySettings) => code === BASE ? 1 : settings.list.find(r => r.code === code)?.rate;

/** Returns null when there is no rate for one of the currencies. */
export function convert(amount: number, from: string, to: string, settings: CurrencySettings): number | null {
  if (from === to) return amount;
  const a = rateOf(from, settings), b = rateOf(to, settings);
  if (!a || !b) return null;
  const result = amount * a / b;
  // Prices typed in another currency become tidy naira amounts, but never zero.
  if (to === BASE) return Math.round(result / settings.round) * settings.round || result;
  return result;
}

export function formatMoney(amount: number, code: string) {
  const currency = CURRENCIES[code];
  const decimals = currency?.decimals ?? (Math.abs(amount - Math.round(amount)) < 0.005 ? 0 : 2);
  return (amount < 0 ? "-" : "") + (currency?.symbol ?? `${code} `)
    + Math.abs(amount).toLocaleString("en", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

/** Today's date in Nigeria as YYYY-MM-DD. */
export const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" });
