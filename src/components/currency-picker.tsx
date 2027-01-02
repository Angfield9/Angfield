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
  return <label className="mb-5 flex flex-wrap items-center gap-[10px] text-[14px] font-bold">Show prices in
    <select className="form-field min-h-[42px] w-auto max-w-full py-2" value={current} disabled={busy} onChange={e => choose(e.target.value)}>
      {options.map(o => <option key={o.code} value={o.code}>{o.label}</option>)}
    </select>
  </label>;
}
