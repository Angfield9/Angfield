export type Specification = { name: string; value: string };

/**
 * Specifications are saved as a list so they keep the order the owner entered.
 * Older records may hold a plain { name: value } object instead.
 */
export function toSpecifications(raw: unknown): Specification[] {
  if (Array.isArray(raw)) return raw.map(r => ({ name: String(r?.name ?? ""), value: String(r?.value ?? "") }));
  return Object.entries(raw || {}).map(([name, value]) => ({ name, value: String(value) }));
}
