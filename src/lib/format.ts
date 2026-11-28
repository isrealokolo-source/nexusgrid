/**
 * Divides kobo by 100 and formats as Nigerian Naira (e.g., ₦25,000).
 * Shows decimal kobo only when non-zero.
 */
export function formatNaira(kobo: number): string {
  if (!Number.isFinite(kobo)) {
    return "₦0";
  }
  const naira = kobo / 100;
  const hasSubunit = Math.round(Math.abs(kobo)) % 100 !== 0;
  const formatted = new Intl.NumberFormat("en-NG", {
    minimumFractionDigits: hasSubunit ? 2 : 0,
    maximumFractionDigits: hasSubunit ? 2 : 0,
  }).format(Math.abs(naira));

  return `${naira < 0 ? "-" : ""}₦${formatted}`;
}

/**
 * Formats an ISO date string in human-readable en-NG format (e.g., 28 Nov 2026).
 * Returns "—" when null, undefined, or invalid.
 */
export function formatDate(iso?: string | null): string {
  if (!iso) {
    return "—";
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

/**
 * Formats an ISO timestamp with date and short time for operational views.
 */
export function formatDateTime(iso?: string | null): string {
  if (!iso) {
    return "—";
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
