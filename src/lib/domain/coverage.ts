// Pure: checks that a 10-year plan covers every counted country exactly once.

export interface PlannedStop {
  iso3: string;
  year: number;
}

export interface CoverageReport {
  total: number;
  coveredOnce: number;
  missing: string[];
  duplicates: { iso3: string; years: number[] }[];
  unknown: string[];
  isComplete: boolean;
}

export function validateCoverage(allIso3: string[], stops: PlannedStop[]): CoverageReport {
  const known = new Set(allIso3);
  const yearsByCountry = new Map<string, number[]>();
  const unknown = new Set<string>();
  for (const s of stops) {
    if (!known.has(s.iso3)) {
      unknown.add(s.iso3);
      continue;
    }
    const list = yearsByCountry.get(s.iso3) ?? [];
    list.push(s.year);
    yearsByCountry.set(s.iso3, list);
  }
  const missing = allIso3.filter((c) => !yearsByCountry.has(c)).sort();
  const duplicates = [...yearsByCountry.entries()]
    .filter(([, years]) => years.length > 1)
    .map(([iso3, years]) => ({ iso3, years: [...years].sort((a, b) => a - b) }))
    .sort((a, b) => a.iso3.localeCompare(b.iso3));
  const coveredOnce = [...yearsByCountry.values()].filter((y) => y.length === 1).length;
  return {
    total: allIso3.length,
    coveredOnce,
    missing,
    duplicates,
    unknown: [...unknown].sort(),
    isComplete: missing.length === 0 && duplicates.length === 0 && unknown.size === 0,
  };
}
