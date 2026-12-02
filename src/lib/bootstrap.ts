// Creates the default structure for a new couple workspace: 10 itineraries covering all 195
// countries, the budget, exchange rates and starter checklists. Used by registration and the seed.
import type { PrismaClient, BudgetCategory, ChecklistKind } from "@prisma/client";
import { POSTPONED_DEFAULT, YEAR_PLANS, unsplash } from "./data/countries";

export const JOURNEY_START = new Date(Date.UTC(2027, 2, 1)); // 1 March 2027
export const JOURNEY_END = new Date(Date.UTC(2037, 1, 28)); // 28 February 2037

export function yearStart(year: number) {
  return new Date(Date.UTC(2026 + year, 2, 1));
}
export function yearEnd(year: number) {
  return new Date(Date.UTC(2027 + year, 1, 28));
}

const ALLOCATION_SHARE: Record<BudgetCategory, number> = {
  ACCOMMODATION: 0.3,
  FOOD: 0.15,
  TRANSPORTATION: 0.08,
  FLIGHTS: 0.14,
  ACTIVITIES: 0.12,
  VISAS: 0.02,
  INSURANCE: 0.04,
  SHOPPING: 0.03,
  EMERGENCY: 0.06,
  SPECIAL: 0.06,
};

/** Sample rates (units per 1 USD). Editable in Budget → Currencies; refresh from a live source there. */
export const DEFAULT_RATES: Record<string, number> = {
  EUR: 0.92, GBP: 0.79, JPY: 150, CNY: 7.2, KRW: 1380, THB: 35, VND: 25000, IDR: 16000, INR: 84, NPR: 134,
  MNT: 3400, AED: 3.67, TRY: 34, CHF: 0.88, NOK: 10.8, SEK: 10.6, ISK: 138, MAD: 10, EGP: 49, KES: 129,
  TZS: 2600, ZAR: 18.3, MXN: 18, CAD: 1.37, BRL: 5.4, ARS: 1000, PEN: 3.75, CLP: 950, COP: 4000,
  AUD: 1.52, NZD: 1.68, FJD: 2.25,
};

const CHECKLISTS: { title: string; kind: ChecklistKind; items: string[] }[] = [
  {
    title: "Pre-departure",
    kind: "PRE_DEPARTURE",
    items: [
      "Passports valid 6+ months beyond Year 1 return",
      "Long-term travel insurance purchased",
      "Banks notified; two cards with no foreign fees",
      "Cloud backup of all documents",
      "Wills and power of attorney updated",
      "Home rented out or stored",
      "Mail forwarding service set up",
      "Driving permits (IDP) issued",
    ],
  },
  {
    title: "Health & vaccinations",
    kind: "HEALTH",
    items: [
      "Travel clinic consultation booked",
      "Routine vaccinations up to date",
      "Destination-specific vaccines discussed with clinic (e.g. yellow fever, typhoid, rabies)",
      "Malaria prevention plan for relevant regions",
      "Dental check-up",
      "Prescription supply and generic names written down",
      "First-aid kit packed",
    ],
  },
  {
    title: "Packing",
    kind: "PACKING",
    items: [
      "Two 40 L carry-on backpacks",
      "Merino base layers ×3 each",
      "Packable down jacket",
      "Rain shells",
      "Universal adapters ×2",
      "Camera, spare batteries, 2 × 256 GB cards",
      "Laptop and power bank",
      "Water filter bottle",
      "Swimwear and quick-dry towels",
      "Headlamps",
    ],
  },
];

type CountryRow = { id: string; iso3: string; lng: number; defaultYear: number; dailyBudgetUsd: number };

export async function bootstrapWorkspace(db: PrismaClient, workspaceId: string) {
  const countries: CountryRow[] = await db.country.findMany({
    select: { id: true, iso3: true, lng: true, defaultYear: true, dailyBudgetUsd: true },
  });

  for (const plan of YEAR_PLANS) {
    const start = yearStart(plan.year);
    const end = yearEnd(plan.year);
    const itinerary = await db.itinerary.create({
      data: {
        workspaceId,
        yearNumber: plan.year,
        title: plan.title,
        region: plan.region,
        summary: plan.summary,
        imageUrl: unsplash(plan.image),
        startDate: start,
        endDate: end,
      },
    });

    let inYear = countries.filter((c) => c.defaultYear === plan.year).sort((a, b) => a.lng - b.lng);
    if (plan.year === 1) inYear = inYear.reverse(); // start in Japan, travel west
    if (plan.year === 10) inYear.sort((a, b) => POSTPONED_DEFAULT.indexOf(a.iso3) - POSTPONED_DEFAULT.indexOf(b.iso3));

    const extraStops = plan.year === 10 ? ["Revisit our favourites", "Antarctic Peninsula expedition"] : [];
    const totalStops = inYear.length + extraStops.length;
    const totalDays = Math.round((end.getTime() - start.getTime()) / 864e5) + 1;
    const per = Math.max(3, Math.floor(totalDays / Math.max(totalStops, 1)));

    let cursor = start.getTime();
    const stops = [
      ...inYear.map((c) => ({ countryId: c.id as string | null, label: null as string | null })),
      ...extraStops.map((label) => ({ countryId: null, label })),
    ];
    await db.itineraryStop.createMany({
      data: stops.map((s, i) => {
        const arrival = new Date(cursor);
        const departure = new Date(Math.min(cursor + (per - 1) * 864e5, end.getTime()));
        cursor += per * 864e5;
        return { itineraryId: itinerary.id, countryId: s.countryId, label: s.label, position: i, arrivalDate: arrival, departureDate: departure };
      }),
    });
  }

  const target = 800_000_00;
  await db.budget.create({
    data: {
      workspaceId,
      currency: "USD",
      totalMinCents: BigInt(600_000_00),
      totalMaxCents: BigInt(1_000_000_00),
      targetCents: BigInt(target),
      allocations: {
        create: Object.entries(ALLOCATION_SHARE).map(([category, share]) => ({
          category: category as BudgetCategory,
          plannedCents: BigInt(Math.round(target * share)),
        })),
      },
    },
  });

  await db.exchangeRate.createMany({
    data: Object.entries(DEFAULT_RATES).map(([currency, perUsd]) => ({ workspaceId, currency, perUsd })),
  });

  for (const [i, list] of CHECKLISTS.entries()) {
    await db.checklist.create({
      data: {
        workspaceId,
        title: list.title,
        kind: list.kind,
        position: i,
        items: { create: list.items.map((label, position) => ({ label, position })) },
      },
    });
  }
}
