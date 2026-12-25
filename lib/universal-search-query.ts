// Pure query-parsing helpers for universal search (unit-testable).

/** Extract an invoice id from "2056", "#2056", "INV-2056", "inv 2056". */
export function parseInvoiceId(query: string): number | null {
  const cleaned = query.trim().replace(/^#/, "").replace(/^inv[-\s]?/i, "");
  if (!/^\d+$/.test(cleaned)) return null;
  const id = Number(cleaned);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

/** Digits only, for phone matching. */
export function queryDigits(query: string): string {
  return query.replace(/\D/g, "");
}

/**
 * Phone search variants: as typed (digits), and without a leading 91/0
 * country/trunk prefix so "+91 98765..." matches a stored 10-digit number
 * and vice versa (stored numbers may include spaces/prefixes, so we match
 * on contains for each variant).
 */
export function phoneVariants(query: string): string[] {
  const digits = queryDigits(query);
  if (digits.length < 4) return [];
  const variants = new Set<string>([digits]);
  if (digits.length > 10 && digits.startsWith("91")) {
    variants.add(digits.slice(2));
  }
  if (digits.length > 10 && digits.startsWith("0")) {
    variants.add(digits.slice(1));
  }
  return Array.from(variants).filter((v) => v.length >= 4);
}

/** Exact amount from "1700", "₹1,700", "Rs 1700". */
export function parseAmount(query: string): number | null {
  const cleaned = query
    .trim()
    .replace(/^(₹|rs\.?|inr)\s*/i, "")
    .replace(/,/g, "");
  if (!/^\d+$/.test(cleaned)) return null;
  const amount = Number(cleaned);
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
}

/** Minimum query length: 1 char allowed only for a numeric invoice id. */
export function isSearchableQuery(query: string): boolean {
  const trimmed = query.trim();
  if (trimmed.length >= 2) return true;
  return parseInvoiceId(trimmed) !== null;
}
