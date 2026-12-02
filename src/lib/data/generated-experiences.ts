// Builds the 1,000+ experience catalogue: curated experiences plus, for every country,
// its landmarks, traditional dishes and signature local experience.
import { COUNTRIES } from "./countries";
import { CURATED_EXPERIENCES, type Diff, type ExpCat } from "./catalog";

export interface ExperienceSeed {
  title: string;
  destination: string;
  iso3: string | null;
  category: ExpCat;
  image: string | null;
  estCostUsd: number;
  difficulty: Diff;
  bestSeason: string;
  isCurated: boolean;
}

const NATURE = /falls|lake|mount|national park|desert|island|reef|bay|valley|canyon|glacier|forest|dunes|lagoon|crater|gorge|delta|pans|archipelago|coast|beach|sands|trench|springs|cave|grotto|plateau|atoll|fjord|wetlands|savannah|peak|hills|rock|pass|trail|sound|reserve|sanctuary|wildlife|river/i;
const ADVENTURE = /trek|hike|climb|dive|diving|surf|raft|balloon|zipline|bungee|skydiv|kayak|canoe|sail|ski|volcano|swim|safari|tracking|expedition|camp|ride|horse|pony|jeep|drive|road trip|boat/i;
const ROMANCE = /sunset|sunrise|honeymoon|picnic|aperitif|onsen|ryokan|igloo|stars/i;

function difficultyFor(text: string): Diff {
  if (/everest|kilimanjaro|roraima|nyiragongo|summit|kokoda/i.test(text)) return "EXTREME";
  if (/trek|climb|hike|dive|raft|canyon|volcano|tracking/i.test(text)) return "CHALLENGING";
  if (ADVENTURE.test(text)) return "MODERATE";
  return "EASY";
}

export function buildExperiences(): ExperienceSeed[] {
  const out: ExperienceSeed[] = CURATED_EXPERIENCES.map(([title, destination, iso3, category, image, estCostUsd, difficulty, bestSeason]) => ({
    title, destination, iso3, category, image, estCostUsd, difficulty, bestSeason, isCurated: true,
  }));
  const seen = new Set(out.map((e) => e.title.toLowerCase()));
  const push = (e: ExperienceSeed) => {
    const k = e.title.toLowerCase();
    if (seen.has(k)) return;
    seen.add(k);
    out.push(e);
  };

  for (const c of COUNTRIES) {
    const dayCost = c.dailyBudgetUsd;
    for (const l of c.landmarks) {
      push({
        title: `Visit ${l}`,
        destination: c.name,
        iso3: c.iso3,
        category: NATURE.test(l) ? "NATURE" : "CULTURE",
        image: null,
        estCostUsd: Math.round(dayCost * 0.6 / 10) * 10 + 40,
        difficulty: difficultyFor(l),
        bestSeason: c.bestTime,
        isCurated: false,
      });
    }
    for (const f of c.foods) {
      push({
        title: `Taste ${f} in ${c.name}`,
        destination: c.capital || c.name,
        iso3: c.iso3,
        category: "FOOD",
        image: null,
        estCostUsd: Math.max(15, Math.round(dayCost * 0.15 / 5) * 5),
        difficulty: "EASY",
        bestSeason: "Year-round",
        isCurated: false,
      });
    }
    const x = c.localExperience;
    push({
      title: x,
      destination: c.name,
      iso3: c.iso3,
      category: ROMANCE.test(x) ? "ROMANCE" : ADVENTURE.test(x) ? "ADVENTURE" : "CULTURE",
      image: null,
      estCostUsd: Math.round(dayCost * 1.2 / 10) * 10,
      difficulty: difficultyFor(x),
      bestSeason: c.bestTime,
      isCurated: false,
    });
  }
  return out;
}
