"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { BASE, CURRENCIES, formatMoney, convert, parseCurrencySettings, today, type CurrencySettings, type Rate } from "@/lib/currencies";
import { fetchLatestRates } from "@/app/admin/currencies/actions";

export default function CurrencyManager({ initial }: { initial: CurrencySettings & { held?: string[] } }) {
  const [settings, setSettings] = useState<CurrencySettings>(initial);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [sample, setSample] = useState(1000000);
  const { list, auto } = settings;
  const unused = Object.keys(CURRENCIES).filter(c => c !== BASE && !list.some(r => r.code === c));

  const update = (change: Partial<CurrencySettings>) => setSettings(s => ({ ...s, ...change }));
  const updateRate = (code: string, change: Partial<Rate>) => update({ list: list.map(r => r.code === code ? { ...r, ...change } : r) });

  async function refresh(codes: string[]) {
    setBusy(true); setMsg("");
    const live = await fetchLatestRates().catch(() => null);
    setBusy(false);
    if (!live) { setMsg("Could not get the latest rates. Try again later, or type them yourself."); return; }
    setSettings(s => ({
      ...s, updated: live.date,
      list: [...s.list, ...codes.filter(c => !s.list.some(r => r.code === c)).map(code => ({ code, rate: 0, visible: true }))]
        .map(r => codes.includes(r.code) && live.rates[r.code] ? { ...r, rate: live.rates[r.code] } : r),
    }));
    setMsg(`Rates from ${live.date} loaded. Save to apply.`);
  }

  async function add(code: string) {
    if (!code) return;
    update({ list: [...list, { code, rate: 0, visible: true }] });
    await refresh([code]);
  }

  async function remove(code: string) {
    const db = createClient();
    const { count, error } = await db.from("products").select("id", { count: "exact", head: true }).eq("price_currency", code);
    if (error) { setMsg(error.message); return; }
    if (count) { setMsg(`${count} product(s) have a price typed in ${code}. Change those first, or untick "Show to visitors" instead.`); return; }
    update({ list: list.filter(r => r.code !== code) });
  }

  async function save() {
    if (list.some(r => !(r.rate > 0))) { setMsg("Every currency needs a rate above zero."); return; }
    setBusy(true);
    const value = parseCurrencySettings({ ...settings, updated: settings.updated || today() });
    const { error } = await createClient().from("settings").upsert({ key: "currencies", value, updated_at: new Date().toISOString() }, { onConflict: "key" });
    setBusy(false); setMsg(error?.message || "Currencies saved. The website now uses them.");
  }

  return <div className="admin-stack">
    {!!initial.held?.length && <p className="notice-warn" role="alert">The latest {initial.held.join(", ")} rate is missing or very different from your saved one, so the website is keeping your saved rate. Press “Get latest rates”, check it, then save.</p>}
    <section className="card cms-form">
      <h2>Exchange rates</h2>
      <label className="check"><input type="checkbox" checked={auto} onChange={e => update({ auto: e.target.checked })} /> Update rates automatically every day</label>
      <p className="muted">{auto
        ? "The website uses the daily mid-market rate. Banks and other dealers may charge a different rate."
        : "The website uses exactly the rates you type below until you change them."}{settings.updated && ` Rates shown are from ${settings.updated}.`}</p>
      {list.map(r => <div className="rate-row" key={r.code}>
        <b>{CURRENCIES[r.code].name} ({r.code})</b>
        <label>1 {r.code} = ₦<input className="field" type="number" min={0} step="any" aria-label={`Naira for 1 ${r.code}`} value={r.rate || ""} readOnly={auto} onChange={e => updateRate(r.code, { rate: Number(e.target.value) })} /></label>
        <label className="check"><input type="checkbox" checked={r.visible} onChange={e => updateRate(r.code, { visible: e.target.checked })} /> Show to visitors</label>
        <button type="button" className="btn-secondary" aria-label={`Remove ${r.code}`} onClick={() => void remove(r.code)}>Remove</button>
      </div>)}
      {!list.length && <p>No other currencies yet. Visitors only see naira.</p>}
      <div className="cms-row">
        <label className="label">Add a currency<select className="field" value="" disabled={busy || !unused.length} onChange={e => void add(e.target.value)}>
          <option value="">Choose…</option>{unused.map(c => <option key={c} value={c}>{CURRENCIES[c].name} ({c})</option>)}
        </select></label>
        <label className="label">Round converted naira prices to<select className="field" value={settings.round} onChange={e => update({ round: Number(e.target.value) })}>
          {[1, 10, 100, 1000, 5000, 10000].map(n => <option key={n} value={n}>nearest ₦{n.toLocaleString("en")}</option>)}
        </select></label>
      </div>
      <div className="button-row">
        <button type="button" className="btn" disabled={busy} onClick={() => void save()}>Save currencies</button>
        <button type="button" className="btn-secondary" disabled={busy || !list.length} onClick={() => void refresh(list.map(r => r.code))}>Get latest rates</button>
      </div>
      {msg && <p role="status">{msg}</p>}
    </section>
    <section className="card cms-form">
      <h2>Preview</h2>
      <label className="label">A price in naira<input className="field" type="number" min={0} value={sample || ""} onChange={e => setSample(Number(e.target.value))} /></label>
      <ul className="plain-list"><li>{formatMoney(sample, BASE)}</li>{list.filter(r => r.visible && r.rate > 0).map(r => <li key={r.code}>{formatMoney(convert(sample, BASE, r.code, settings) || 0, r.code)}</li>)}</ul>
    </section>
  </div>;
}
