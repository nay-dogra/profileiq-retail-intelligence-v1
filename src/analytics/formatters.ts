export function formatINR(value: number, compact = false): string {
  if (!Number.isFinite(value)) return "₹0";
  if (compact) {
    const abs = Math.abs(value);
    if (abs >= 10_000_000) {
      return `₹${(value / 10_000_000).toFixed(2)} Cr`;
    }
    if (abs >= 100_000) {
      return `₹${(value / 100_000).toFixed(2)} L`;
    }
    if (abs >= 1_000) {
      return `₹${(value / 1_000).toFixed(1)}k`;
    }
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return "0";
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

export function formatDecimal(value: number, digits = 1): string {
  if (!Number.isFinite(value)) return "0";
  return value.toFixed(digits);
}

export function formatPct(value: number, digits = 1): string {
  if (!Number.isFinite(value)) return "0.0%";
  return `${value.toFixed(digits)}%`;
}

/**
 * Deterministic one-way anonymised shopper code derived strictly from the recorded customer_id.
 * Never exposes PII like phone numbers or emails.
 */
export function anonymiseCustomerId(rawCustomerId: string): string {
  let hash = 2166136261;
  for (let i = 0; i < rawCustomerId.length; i += 1) {
    hash ^= rawCustomerId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const code = (hash >>> 0).toString(36).toUpperCase().padStart(6, "0").slice(0, 6);
  return `PRF-${code}`;
}

export function daysBetween(dateStrA: string, dateStrB: string): number {
  const a = new Date(`${dateStrA}T00:00:00Z`).getTime();
  const b = new Date(`${dateStrB}T00:00:00Z`).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.max(0, Math.round(Math.abs(b - a) / (1000 * 60 * 60 * 24)));
}

export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return "—";
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
