import { describe, expect, it } from "vitest";
import { validateCoverage } from "./coverage";
import { byCategory, forecastTotal, formatMinor, formatMoney, fromUsdCents, minorDigits, monthlyTotals, perPerson, toMinor, toUsdCents } from "./money";
import { completedContinents, evaluate } from "./achievements";
import { nights, overlaps, stopCost } from "./itinerary";
import { COUNTRIES, defaultYearFor, POSTPONED_DEFAULT, YEAR_PLANS } from "../data/countries";
import { buildExperiences } from "../data/generated-experiences";
import { DESTINATIONS } from "../data/catalog";

const d = (s: string) => new Date(`${s}T00:00:00Z`);

describe("country data", () => {
  it("has exactly 195 countries: 193 UN members plus Holy See and Palestine", () => {
    expect(COUNTRIES).toHaveLength(195);
    expect(COUNTRIES.filter((c) => c.isUnMember)).toHaveLength(193);
    expect(COUNTRIES.map((c) => c.iso3)).toEqual(expect.arrayContaining(["VAT", "PSE"]));
    expect(new Set(COUNTRIES.map((c) => c.iso3)).size).toBe(195);
  });
  it("does not count disputed or dependent territories", () => {
    const codes = COUNTRIES.map((c) => c.iso3);
    for (const t of ["TWN", "UNK", "ESH", "GRL", "PRI", "HKG"]) expect(codes).not.toContain(t);
  });
  it("gives every country landmarks, foods, a budget and a continent", () => {
    for (const c of COUNTRIES) {
      expect(c.landmarks.length, c.iso3).toBeGreaterThan(0);
      expect(c.foods.length, c.iso3).toBeGreaterThan(0);
      expect(c.dailyBudgetUsd, c.iso3).toBeGreaterThan(0);
      expect(c.continent, c.iso3).not.toBe("AN");
    }
  });
  it("catalogue destinations reference real countries", () => {
    const codes = new Set(COUNTRIES.map((c) => c.iso3));
    for (const dest of DESTINATIONS) expect(codes.has(dest[2]), dest[0]).toBe(true);
  });
  it("builds a 1,000+ experience catalogue with unique titles", () => {
    const e = buildExperiences();
    expect(e.length).toBeGreaterThanOrEqual(1000);
    expect(new Set(e.map((x) => x.title.toLowerCase())).size).toBe(e.length);
  });
});

describe("default 10-year plan", () => {
  it("places every country in exactly one year", () => {
    const stops = COUNTRIES.map((c) => ({ iso3: c.iso3, year: defaultYearFor(c) }));
    const r = validateCoverage(COUNTRIES.map((c) => c.iso3), stops);
    expect(r.isComplete).toBe(true);
    expect(r.coveredOnce).toBe(195);
  });
  it("puts postponed countries in year 10 and every other year has countries", () => {
    for (const iso of POSTPONED_DEFAULT) expect(defaultYearFor(COUNTRIES.find((c) => c.iso3 === iso)!)).toBe(10);
    for (const p of YEAR_PLANS) expect(COUNTRIES.some((c) => defaultYearFor(c) === p.year), `year ${p.year}`).toBe(true);
  });
});

describe("coverage validator", () => {
  const all = ["AAA", "BBB", "CCC", "DDD"];
  it("reports missing, duplicated and unknown countries", () => {
    const r = validateCoverage(all, [
      { iso3: "AAA", year: 1 },
      { iso3: "BBB", year: 2 },
      { iso3: "BBB", year: 7 },
      { iso3: "ZZZ", year: 3 },
    ]);
    expect(r.missing).toEqual(["CCC", "DDD"]);
    expect(r.duplicates).toEqual([{ iso3: "BBB", years: [2, 7] }]);
    expect(r.unknown).toEqual(["ZZZ"]);
    expect(r.coveredOnce).toBe(1);
    expect(r.isComplete).toBe(false);
  });
  it("treats a country twice in the same year as a duplicate", () => {
    const r = validateCoverage(["AAA"], [{ iso3: "AAA", year: 4 }, { iso3: "AAA", year: 4 }]);
    expect(r.duplicates).toEqual([{ iso3: "AAA", years: [4, 4] }]);
  });
  it("passes a perfect plan", () => {
    expect(validateCoverage(all, all.map((iso3, i) => ({ iso3, year: i + 1 }))).isComplete).toBe(true);
  });
});

describe("money", () => {
  const rates = { EUR: 0.9, JPY: 150, KWD: 0.307 };
  it("knows minor units per currency", () => {
    expect(minorDigits("USD")).toBe(2);
    expect(minorDigits("JPY")).toBe(0);
    expect(minorDigits("KWD")).toBe(3);
    expect(toMinor(12.5, "USD")).toBe(1250);
    expect(toMinor(1500, "JPY")).toBe(1500);
  });
  it("converts to and from USD cents", () => {
    expect(toUsdCents(1500, "USD", rates)).toBe(1500);
    expect(toUsdCents(15000, "JPY", rates)).toBe(10000); // ¥15,000 = $100
    expect(toUsdCents(9000, "EUR", rates)).toBe(10000); // €90 = $100
    expect(fromUsdCents(10000, "JPY", rates)).toBe(15000);
    expect(() => toUsdCents(100, "XYZ", rates)).toThrow();
  });
  it("formats amounts", () => {
    expect(formatMoney(123456)).toBe("$1,235");
    expect(formatMoney(98000)).toBe("$980");
    expect(formatMoney(61765)).toBe("$617.65");
    expect(formatMinor(165000, "JPY")).toBe("¥165,000");
  });
  it("splits shared costs without losing a cent", () => {
    expect(perPerson(1001)).toEqual([501, 500]);
    expect(perPerson(1000).reduce((a, b) => a + b)).toBe(1000);
  });
  it("groups by month and category", () => {
    const ex = [
      { date: d("2027-03-02"), amountUsdCents: 100, category: "FOOD" as const },
      { date: d("2027-03-30"), amountUsdCents: 50, category: "FLIGHTS" as const },
      { date: d("2027-04-01"), amountUsdCents: 25, category: "FOOD" as const },
    ];
    expect(monthlyTotals(ex)).toEqual([{ month: "2027-03", cents: 150 }, { month: "2027-04", cents: 25 }]);
    expect(byCategory(ex).FOOD).toBe(125);
  });
  it("forecasts with the plan until three months of journey data, then the run-rate", () => {
    const start = d("2027-03-01");
    const end = d("2037-03-01");
    const early = forecastTotal({ expenses: [{ date: d("2026-10-01"), amountUsdCents: 1000, category: "FLIGHTS" }], start, end, today: d("2026-12-01"), plannedMonthlyCents: 500 });
    expect(early.runRateCents).toBe(500);
    expect(early.forecastCents).toBe(1000 + 500 * 120);
    const later = forecastTotal({
      expenses: [{ date: d("2027-03-10"), amountUsdCents: 600, category: "FOOD" }, { date: d("2027-05-10"), amountUsdCents: 600, category: "FOOD" }],
      start, end, today: d("2027-07-01"), plannedMonthlyCents: 500,
    });
    expect(later.monthsElapsed).toBe(4);
    expect(later.runRateCents).toBe(300);
    expect(later.forecastCents).toBe(1200 + 300 * 116);
  });
});

describe("achievements", () => {
  it("earns milestones at their thresholds", () => {
    const r = evaluate({ countries: 10, continents: 0, bucket: 0, dishes: 0, journal: 0, years: 0 });
    expect(r.find((a) => a.code === "countries-10")!.earned).toBe(true);
    expect(r.find((a) => a.code === "countries-25")!.earned).toBe(false);
    expect(r.find((a) => a.code === "countries-25")!.ratio).toBeCloseTo(0.4);
  });
  it("counts a continent only when every country in it is visited", () => {
    const map = { A: "EU", B: "EU", C: "OC" };
    expect(completedContinents(map, new Set(["A", "C"]))).toBe(1);
    expect(completedContinents(map, new Set(["A", "B", "C"]))).toBe(2);
  });
});

describe("itinerary", () => {
  it("counts nights and stop costs", () => {
    expect(nights(d("2027-03-01"), d("2027-03-05"))).toBe(4);
    const c = stopCost({ arrival: d("2027-03-01"), departure: d("2027-03-10"), dailyBudgetUsd: 100, bookingsUsd: 500, staysUsd: 300, activitiesUsd: 0 });
    expect(c.days).toBe(10);
    expect(c.baseline).toBe(1000);
    expect(c.estimate).toBe(1500); // baseline covers the stay; transport on top
  });
  it("flags stops that overlap the previous one", () => {
    const s = overlaps([
      { id: "a", arrival: d("2027-03-01"), departure: d("2027-03-10") },
      { id: "b", arrival: d("2027-03-08"), departure: d("2027-03-12") },
      { id: "c", arrival: d("2027-03-12"), departure: d("2027-03-20") },
    ]);
    expect([...s]).toEqual(["b"]);
  });
});
