import "server-only";
import { unstable_cache } from "next/cache";
import { BASE, CURRENCIES } from "@/lib/currencies";

// Free daily mid-market rates. The second address is the provider's own backup.
const SOURCES = [
  "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/ngn.min.json",
  "https://latest.currency-api.pages.dev/v1/currencies/ngn.min.json",
];
export type LiveRates = { date: string; rates: Record<string, number> };

/** Downloads the latest rates as naira per unit. Throws when neither source answers properly. */
export async function downloadRates(): Promise<LiveRates> {
  for (const url of SOURCES) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(3000), cache: "no-store" });
      if (!res.ok) continue;
      const body = await res.json();
      const rates: Record<string, number> = {};
      for (const code of Object.keys(CURRENCIES)) {
        const perNaira = Number(body?.ngn?.[code.toLowerCase()]);
        if (code !== BASE && perNaira > 0 && Number.isFinite(1 / perNaira)) rates[code] = Number((1 / perNaira).toPrecision(8));
      }
      if (rates.USD) return { date: String(body.date), rates };
    } catch { /* try the next source */ }
  }
  throw new Error("Exchange rates are unavailable.");
}

// Failures throw, so they are never cached.
const cachedRates = unstable_cache(downloadRates, ["live-rates"], { revalidate: 6 * 60 * 60 });
let retryAfter = 0;

/** Latest rates for public pages, or null. After a failure it waits ten minutes so pages stay fast. */
export async function getLiveRates(): Promise<LiveRates | null> {
  if (Date.now() < retryAfter) return null;
  try { return await cachedRates(); }
  catch { retryAfter = Date.now() + 10 * 60 * 1000; return null; }
}
