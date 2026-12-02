// Pure helpers for itinerary costs and dates.

export function nights(arrival: Date | null, departure: Date | null): number {
  if (!arrival || !departure) return 0;
  return Math.max(0, Math.round((departure.getTime() - arrival.getTime()) / 864e5));
}

export interface StopCostInput {
  arrival: Date | null;
  departure: Date | null;
  dailyBudgetUsd: number;
  bookingsUsd: number;
  staysUsd: number;
  activitiesUsd: number;
}

/**
 * Baseline = days on the ground × the country's daily budget for two.
 * Booked extras (transport, stays, activities) are shown separately; the estimate takes
 * the larger of the baseline and the booked total + transport, so stays aren't double counted.
 */
export function stopCost(s: StopCostInput) {
  const days = s.arrival && s.departure ? nights(s.arrival, s.departure) + 1 : 0;
  const baseline = days * s.dailyBudgetUsd;
  const booked = s.bookingsUsd + s.staysUsd + s.activitiesUsd;
  const estimate = Math.max(baseline, s.staysUsd + s.activitiesUsd) + s.bookingsUsd;
  return { days, baseline, booked, estimate };
}

/** Stops whose date ranges overlap the previous stop (in order), for warnings. */
export function overlaps(stops: { id: string; arrival: Date | null; departure: Date | null }[]): Set<string> {
  const out = new Set<string>();
  for (let i = 1; i < stops.length; i++) {
    const prev = stops[i - 1];
    const cur = stops[i];
    if (prev.departure && cur.arrival && cur.arrival < prev.departure) out.add(cur.id);
  }
  return out;
}
