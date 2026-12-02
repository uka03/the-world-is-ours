import worldCountries from "world-countries";
import { COUNTRY_META } from "./country-meta";

export type ContinentCode = "AF" | "AS" | "EU" | "NA" | "SA" | "OC" | "AN";

export const CONTINENTS: { code: ContinentCode; name: string; sortOrder: number }[] = [
  { code: "AS", name: "Asia", sortOrder: 1 },
  { code: "EU", name: "Europe", sortOrder: 2 },
  { code: "AF", name: "Africa", sortOrder: 3 },
  { code: "NA", name: "North America", sortOrder: 4 },
  { code: "SA", name: "South America", sortOrder: 5 },
  { code: "OC", name: "Oceania", sortOrder: 6 },
  { code: "AN", name: "Antarctica", sortOrder: 7 },
];

export interface CountrySeed {
  iso3: string;
  iso2: string;
  ccn3: string;
  name: string;
  officialName: string;
  capital: string;
  flag: string;
  continent: ContinentCode;
  subregion: string;
  lat: number;
  lng: number;
  areaKm2: number;
  languages: string[];
  currencies: string[];
  landmarks: string[];
  foods: string[];
  localExperience: string;
  bestTime: string;
  dailyBudgetUsd: number;
  isUnMember: boolean;
}

/** The 195 countries: 193 UN member states plus the two UN observer states (Holy See, Palestine). */
export const COUNTED_EXTRAS = ["VAT", "PSE"];

function continentFor(region: string, subregion: string): ContinentCode {
  if (region === "Americas") return subregion === "South America" ? "SA" : "NA";
  if (region === "Africa") return "AF";
  if (region === "Asia") return "AS";
  if (region === "Europe") return "EU";
  if (region === "Oceania") return "OC";
  return "AN";
}

export const COUNTRIES: CountrySeed[] = worldCountries
  .filter((c) => c.unMember || COUNTED_EXTRAS.includes(c.cca3))
  .map((c) => {
    const meta = COUNTRY_META[c.cca3];
    if (!meta) throw new Error(`Missing metadata for ${c.cca3}`);
    const [landmarks, foods, localExperience, bestTime, dailyBudgetUsd] = meta;
    return {
      iso3: c.cca3,
      iso2: c.cca2,
      ccn3: c.ccn3,
      name: c.name.common,
      officialName: c.name.official,
      capital: c.capital?.[0] ?? "",
      flag: c.flag,
      continent: continentFor(c.region, c.subregion),
      subregion: c.subregion,
      lat: c.latlng[0],
      lng: c.latlng[1],
      areaKm2: Math.round(c.area),
      languages: Object.values(c.languages ?? {}),
      currencies: Object.keys(c.currencies ?? {}),
      landmarks: landmarks.split(";"),
      foods: foods.split(";"),
      localExperience,
      bestTime,
      dailyBudgetUsd,
      // The source data flags the Holy See as a member; it is a UN observer state, like Palestine.
      isUnMember: c.unMember && !COUNTED_EXTRAS.includes(c.cca3),
    };
  })
  .sort((a, b) => a.name.localeCompare(b.name));

/** Areas that appear on the map but are not counted among the 195. Shown neutrally, never as a "country". */
export const NON_COUNTED_NOTE =
  "Not counted among the 195. Shown on the map for geography only; status and sovereignty are contested or it is a dependent territory.";

// ---------- Default 10-year plan ----------

export interface YearPlan {
  year: number;
  calendarYear: number;
  title: string;
  region: string;
  subregions: string[];
  image: string;
  summary: string;
  highlights: string[];
}

/** Countries moved to Year 10 by default. Check current government travel advisories before planning any of these. */
export const POSTPONED_DEFAULT = ["AFG", "PRK", "YEM", "SYR", "LBY", "SOM", "SSD", "SDN"];

export const YEAR_PLANS: YearPlan[] = [
  { year: 1, calendarYear: 2027, title: "Temples, Islands & Neon", region: "East & Southeast Asia", subregions: ["Eastern Asia", "South-Eastern Asia"], image: "photo-1493976040374-85c8e12f0c0e", summary: "We begin where the sun rises: cherry blossom in Kyoto, the steppe of Mongolia and the islands of the Philippines.", highlights: ["Sakura season in Kyoto", "Naadam in Mongolia", "Sunrise at Angkor Wat", "Ha Long Bay cruise"] },
  { year: 2, calendarYear: 2028, title: "Spice Roads & Silk Roads", region: "South, Central & West Asia", subregions: ["Southern Asia", "Central Asia", "Western Asia"], image: "photo-1524492412937-b28074a5d7da", summary: "From the Himalaya to the Silk Road cities and the deserts of Arabia.", highlights: ["Everest Base Camp", "Holi in India", "Samarkand's Registan", "Petra by night"] },
  { year: 3, calendarYear: 2029, title: "Castles & Old Towns", region: "Eastern & Central Europe", subregions: ["Eastern Europe", "Central Europe", "Southeast Europe"], image: "photo-1519677100203-a0e668c92439", summary: "Baroque capitals, Balkan coastlines and the long summer evenings of the east.", highlights: ["Prague at dawn", "Lake Bled", "Dubrovnik walls", "Transfăgărășan road trip"] },
  { year: 4, calendarYear: 2030, title: "The Grand Tour", region: "Western, Southern & Northern Europe", subregions: ["Western Europe", "Southern Europe", "Northern Europe"], image: "photo-1523906834658-6e24ef2386f9", summary: "The classic grand tour, then north for fjords and the aurora.", highlights: ["Venice anniversary", "Sunset in Santorini", "Northern Lights in Norway", "Swiss Alps skydive"] },
  { year: 5, calendarYear: 2031, title: "Deserts & the Great Rift", region: "North & East Africa", subregions: ["Northern Africa", "Eastern Africa"], image: "photo-1516426122078-c23e76319801", summary: "Pyramids and medinas, then the savannahs, gorillas and spice islands of the east.", highlights: ["Pyramids of Giza", "Great Migration safari", "Gorilla trek in Rwanda", "Kilimanjaro summit"] },
  { year: 6, calendarYear: 2032, title: "Rhythm of the Continent", region: "West, Central & Southern Africa", subregions: ["Western Africa", "Middle Africa", "Southern Africa"], image: "photo-1547471080-7cc2caa01a7e", summary: "Music and markets in the west, rainforest in the centre and the wild south.", highlights: ["Okavango by mokoro", "Sossusvlei dunes", "Table Mountain", "Victoria Falls"] },
  { year: 7, calendarYear: 2033, title: "Road Trips & Reefs", region: "North America & Caribbean", subregions: ["North America", "Central America", "Caribbean"], image: "photo-1501594907352-04cda38ebc29", summary: "National parks, Mayan ruins and island-hopping through the Caribbean.", highlights: ["Grand Canyon", "Día de Muertos", "Great Blue Hole", "Sailing the Grenadines"] },
  { year: 8, calendarYear: 2034, title: "Andes to Amazon", region: "South America", subregions: ["South America"], image: "photo-1526392060635-9d6019884377", summary: "Machu Picchu, Patagonia, the Amazon and Carnival in Rio.", highlights: ["Inca Trail", "Rio Carnival", "Torres del Paine", "Galápagos cruise"] },
  { year: 9, calendarYear: 2035, title: "The Far Pacific", region: "Australia, New Zealand & Pacific Islands", subregions: ["Australia and New Zealand", "Melanesia", "Micronesia", "Polynesia"], image: "photo-1507699622108-4be3abd695ad", summary: "Reefs, fjords and the scattered island nations of the Pacific.", highlights: ["Great Barrier Reef", "Milford Sound", "Whales in Tonga", "Kava in Fiji"] },
  { year: 10, calendarYear: 2036, title: "The Last Horizon", region: "Antarctica, postponed countries & favourites", subregions: [], image: "photo-1517783999520-f068d7431a60", summary: "An Antarctic expedition, the countries we had to postpone, and a return to the places we loved most.", highlights: ["Antarctic Peninsula expedition", "Postponed countries", "Revisit our favourites", "Anniversary in Venice"] },
];

/** Default plan: country -> year. Each of the 195 countries appears exactly once. */
export function defaultYearFor(c: Pick<CountrySeed, "iso3" | "subregion">): number {
  if (POSTPONED_DEFAULT.includes(c.iso3)) return 10;
  const plan = YEAR_PLANS.find((p) => p.subregions.includes(c.subregion));
  return plan ? plan.year : 10;
}

export function unsplash(id: string, w = 1600) {
  return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=75`;
}
