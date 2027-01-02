"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";

/** Lets a visitor choose the currency for prices. The choice is remembered for a year on their device. */
export function CurrencyPicker({ current, options }: { current: string; options: { code: string; label: string }[] }) {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  if (options.length < 2) return null;
  function choose(code: string) {
    document.cookie = `currency=${code}; path=/; max-age=31536000; samesite=lax`;
    startTransition(() => router.refresh());
  }
  return <label className="currency-picker">Show prices in
    <select className="field" value={current} disabled={busy} onChange={e => choose(e.target.value)}>
      {options.map(o => <option key={o.code} value={o.code}>{o.label}</option>)}
    </select>
  </label>;
}
