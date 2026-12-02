// Pure: which milestone achievements a workspace has earned.

export type Metric = "countries" | "continents" | "bucket" | "dishes" | "journal" | "years";

export interface AchievementDef {
  code: string;
  title: string;
  description: string;
  metric: Metric;
  threshold: number;
  tier: "bronze" | "silver" | "gold" | "platinum";
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { code: "first-country", title: "First Country", description: "The first stamp in the passport.", metric: "countries", threshold: 1, tier: "bronze" },
  { code: "countries-10", title: "10 Countries", description: "Ten flags on the map.", metric: "countries", threshold: 10, tier: "bronze" },
  { code: "countries-25", title: "25 Countries", description: "A quarter-century of borders.", metric: "countries", threshold: 25, tier: "silver" },
  { code: "countries-50", title: "50 Countries", description: "Fifty countries together.", metric: "countries", threshold: 50, tier: "silver" },
  { code: "countries-100", title: "100 Countries", description: "Into the Travelers' Century Club.", metric: "countries", threshold: 100, tier: "gold" },
  { code: "countries-195", title: "195 Countries", description: "Every country on Earth. The world is ours.", metric: "countries", threshold: 195, tier: "platinum" },
  { code: "first-continent", title: "First Continent Completed", description: "Every country of one continent visited.", metric: "continents", threshold: 1, tier: "gold" },
  { code: "all-continents", title: "Six Continents", description: "Every inhabited continent completed.", metric: "continents", threshold: 6, tier: "platinum" },
  { code: "bucket-10", title: "10 Experiences", description: "Ten bucket-list moments lived.", metric: "bucket", threshold: 10, tier: "bronze" },
  { code: "bucket-100", title: "100 Bucket List Experiences", description: "A hundred stories to tell.", metric: "bucket", threshold: 100, tier: "gold" },
  { code: "dishes-50", title: "50 Traditional Dishes", description: "Fifty national dishes tasted.", metric: "dishes", threshold: 50, tier: "silver" },
  { code: "dishes-500", title: "500 Traditional Dishes", description: "Five hundred dishes from the world's kitchens.", metric: "dishes", threshold: 500, tier: "platinum" },
  { code: "journal-100", title: "100 Journal Pages", description: "A hundred days written down.", metric: "journal", threshold: 100, tier: "silver" },
  { code: "years-10", title: "10 Years Together", description: "A decade on the road, side by side.", metric: "years", threshold: 10, tier: "platinum" },
];

export type Progress = Record<Metric, number>;

export function evaluate(progress: Progress) {
  return ACHIEVEMENTS.map((a) => {
    const value = progress[a.metric];
    return { ...a, value, earned: value >= a.threshold, ratio: Math.min(1, value / a.threshold) };
  });
}

/** Number of continents (with countries) where every country is visited. */
export function completedContinents(countryContinent: Record<string, string>, visited: Set<string>): number {
  const totals = new Map<string, { all: number; seen: number }>();
  for (const [iso3, cont] of Object.entries(countryContinent)) {
    const t = totals.get(cont) ?? { all: 0, seen: 0 };
    t.all += 1;
    if (visited.has(iso3)) t.seen += 1;
    totals.set(cont, t);
  }
  return [...totals.values()].filter((t) => t.all > 0 && t.seen === t.all).length;
}
