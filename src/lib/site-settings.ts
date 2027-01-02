/** Settings that are stored as objects, shared by the public site and the settings editor. */
export const SOCIALS = [
  { key: "facebook", label: "Facebook" }, { key: "instagram", label: "Instagram" }, { key: "linkedin", label: "LinkedIn" },
  { key: "x", label: "X" }, { key: "youtube", label: "YouTube" }, { key: "tiktok", label: "TikTok" },
] as const;

/** Allows https addresses and pages on this site, so a mistyped link is never rendered. */
export const isWebLink = (v: unknown): v is string => typeof v === "string" && /^(https:\/\/[^\s]+|\/(?!\/)[^\s]*)$/i.test(v);

export type Announcement = { enabled: boolean; text: string; link: string };
export function parseAnnouncement(raw: unknown): Announcement {
  const v = (raw && typeof raw === "object" ? raw : {}) as Partial<Announcement>;
  return { enabled: v.enabled === true, text: String(v.text || ""), link: String(v.link || "") };
}

/** Private defaults for new quotations. Visitors cannot read this setting. */
export type QuoteDefaults = { vat_percent: number; valid_days: number; notes: string };
export function parseQuoteDefaults(raw: unknown): QuoteDefaults {
  const v = (raw && typeof raw === "object" ? raw : {}) as Partial<QuoteDefaults>;
  const vat = Number(v.vat_percent), days = Number(v.valid_days);
  return { vat_percent: vat >= 0 && vat <= 100 ? vat : 0, valid_days: days > 0 ? Math.floor(days) : 14, notes: String(v.notes || "") };
}
