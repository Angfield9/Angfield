/** Digits for a wa.me link. Local Nigerian numbers such as 0806 646 4636 get the country code. */
export function whatsappNumber(raw: unknown) {
  const digits = String(raw || "").replace(/\D/g, "");
  return /^0\d{10}$/.test(digits) ? `234${digits.slice(1)}` : digits;
}
