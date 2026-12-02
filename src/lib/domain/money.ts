// Pure money helpers. Amounts are stored as integer minor units (cents) to avoid float drift.

export const BUDGET_CATEGORIES = [
  "ACCOMMODATION",
  "FOOD",
  "TRANSPORTATION",
  "FLIGHTS",
  "ACTIVITIES",
  "VISAS",
  "INSURANCE",
  "SHOPPING",
  "EMERGENCY",
  "SPECIAL",
] as const;
export type BudgetCategory = (typeof BUDGET_CATEGORIES)[number];

export const CATEGORY_LABEL: Record<BudgetCategory, string> = {
  ACCOMMODATION: "Accommodation",
  FOOD: "Food",
  TRANSPORTATION: "Transportation",
  FLIGHTS: "Flights",
  ACTIVITIES: "Activities",
  VISAS: "Visas",
  INSURANCE: "Insurance",
  SHOPPING: "Shopping",
  EMERGENCY: "Emergency fund",
  SPECIAL: "Special experiences",
};

/** ISO 4217 decimal places (JPY 0, USD 2, KWD 3...). */
export function minorDigits(currency: string): number {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
}

/** Major-unit number (e.g. 12.5) -> integer minor units for the currency. */
export function toMinor(amount: number, currency: string): number {
  return Math.round(amount * 10 ** minorDigits(currency));
}

/** Convert an amount in `currency` minor units to USD cents, given units-per-USD rates. */
export function toUsdCents(amountMinor: number, currency: string, perUsd: Record<string, number>): number {
  if (currency === "USD") return amountMinor;
  const rate = perUsd[currency];
  if (!rate || rate <= 0) throw new Error(`No exchange rate for ${currency}`);
  return Math.round((amountMinor / 10 ** minorDigits(currency) / rate) * 100);
}

/** USD cents -> minor units of `currency`. */
export function fromUsdCents(usdCents: number, currency: string, perUsd: Record<string, number>): number {
  if (currency === "USD") return usdCents;
  const rate = perUsd[currency];
  if (!rate || rate <= 0) throw new Error(`No exchange rate for ${currency}`);
  return Math.round((usdCents / 100) * rate * 10 ** minorDigits(currency));
}

/** Format an amount held in the currency's own minor units. */
export function formatMinor(amountMinor: number, currency: string): string {
  const digits = minorDigits(currency);
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: digits }).format(amountMinor / 10 ** digits);
}

export function formatMoney(cents: number, currency = "USD", opts: { compact?: boolean } = {}): string {
  const value = cents / 100;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: opts.compact || Math.abs(value) >= 1000 || cents % 100 === 0 ? 0 : 2,
    notation: opts.compact ? "compact" : "standard",
  }).format(value);
}

export interface ExpenseLike {
  date: Date;
  amountUsdCents: number;
  category: BudgetCategory;
}

/**
 * Forecast the full-journey spend: actual spend so far plus the remaining months at the
 * recent monthly run-rate (falls back to plan when there is too little history).
 */
export function forecastTotal(params: {
  expenses: ExpenseLike[];
  start: Date;
  end: Date;
  today: Date;
  plannedMonthlyCents: number;
}): { spentCents: number; monthsElapsed: number; monthsRemaining: number; runRateCents: number; forecastCents: number } {
  const { expenses, start, end, today, plannedMonthlyCents } = params;
  const spentCents = expenses.reduce((s, e) => s + e.amountUsdCents, 0);
  const totalMonths = monthsBetween(start, end);
  const elapsed = Math.min(Math.max(monthsBetween(start, today), 0), totalMonths);
  const inJourney = expenses.filter((e) => e.date >= start && e.date <= today);
  const journeySpend = inJourney.reduce((s, e) => s + e.amountUsdCents, 0);
  const runRateCents = elapsed >= 3 ? Math.round(journeySpend / elapsed) : plannedMonthlyCents;
  const monthsRemaining = totalMonths - elapsed;
  return { spentCents, monthsElapsed: elapsed, monthsRemaining, runRateCents, forecastCents: spentCents + runRateCents * monthsRemaining };
}

export function monthsBetween(a: Date, b: Date): number {
  return (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth());
}

/** Group by YYYY-MM (UTC). */
export function monthlyTotals(expenses: ExpenseLike[]): { month: string; cents: number }[] {
  const m = new Map<string, number>();
  for (const e of expenses) {
    const key = `${e.date.getUTCFullYear()}-${String(e.date.getUTCMonth() + 1).padStart(2, "0")}`;
    m.set(key, (m.get(key) ?? 0) + e.amountUsdCents);
  }
  return [...m.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, cents]) => ({ month, cents }));
}

export function byCategory(expenses: ExpenseLike[]): Record<BudgetCategory, number> {
  const out = Object.fromEntries(BUDGET_CATEGORIES.map((c) => [c, 0])) as Record<BudgetCategory, number>;
  for (const e of expenses) out[e.category] += e.amountUsdCents;
  return out;
}

/** Split a shared amount between two people; the odd cent goes to the first person. */
export function perPerson(cents: number): [number, number] {
  const half = Math.floor(cents / 2);
  return [cents - half, half];
}
