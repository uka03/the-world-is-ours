/* Seeds reference data (idempotent) and a demo couple workspace.
   Demo sign-in: aria@example.com / leo@example.com, password "worldisours". */
import { PrismaClient, type BudgetCategory, type Mood } from "@prisma/client";
import bcrypt from "bcryptjs";
import { CONTINENTS, COUNTRIES, defaultYearFor, unsplash } from "../src/lib/data/countries";
import { DESTINATIONS } from "../src/lib/data/catalog";
import { buildExperiences } from "../src/lib/data/generated-experiences";
import { ACHIEVEMENTS } from "../src/lib/domain/achievements";
import { toUsdCents } from "../src/lib/domain/money";
import { bootstrapWorkspace, DEFAULT_RATES, JOURNEY_END, JOURNEY_START } from "../src/lib/bootstrap";

const db = new PrismaClient();
const d = (s: string) => new Date(`${s}T00:00:00Z`);

async function reference() {
  for (const c of CONTINENTS) {
    await db.continent.upsert({ where: { code: c.code }, update: { name: c.name, sortOrder: c.sortOrder }, create: c });
  }
  const continentId = Object.fromEntries((await db.continent.findMany()).map((c) => [c.code, c.id]));

  for (const c of COUNTRIES) {
    const data = {
      iso2: c.iso2, ccn3: c.ccn3, name: c.name, officialName: c.officialName, capital: c.capital, flag: c.flag,
      continentId: continentId[c.continent], subregion: c.subregion, lat: c.lat, lng: c.lng, areaKm2: c.areaKm2,
      languages: c.languages, currencies: c.currencies, foods: c.foods, localExperience: c.localExperience,
      bestTime: c.bestTime, dailyBudgetUsd: c.dailyBudgetUsd, defaultYear: defaultYearFor(c), isUnMember: c.isUnMember,
    };
    const row = await db.country.upsert({ where: { iso3: c.iso3 }, update: data, create: { iso3: c.iso3, ...data } });
    await db.landmark.deleteMany({ where: { countryId: row.id } });
    await db.landmark.createMany({ data: c.landmarks.map((name, position) => ({ countryId: row.id, name, position })) });
  }
  const countryId = Object.fromEntries((await db.country.findMany({ select: { iso3: true, id: true } })).map((c) => [c.iso3, c.id]));

  for (const [slug, name, iso3, category, tags, description, image, bestSeason, durationDays, budgetUsd] of DESTINATIONS) {
    const data = {
      name, countryId: countryId[iso3], category, tags: [category, ...tags], description,
      imageUrl: image ? unsplash(image, 1200) : "", bestSeason, durationDays, budgetUsd,
    };
    await db.destination.upsert({ where: { slug }, update: data, create: { slug, ...data } });
  }

  await db.experience.deleteMany({ where: { workspaceId: null, bucketItems: { none: {} } } });
  const existing = new Set((await db.experience.findMany({ where: { workspaceId: null }, select: { title: true } })).map((e) => e.title));
  const exps = buildExperiences().filter((e) => !existing.has(e.title));
  await db.experience.createMany({
    data: exps.map((e) => ({
      title: e.title, destination: e.destination, countryId: e.iso3 ? countryId[e.iso3] : null, category: e.category,
      imageUrl: e.image ? unsplash(e.image, 1000) : null, estCostUsd: e.estCostUsd, difficulty: e.difficulty,
      bestSeason: e.bestSeason, isCurated: e.isCurated,
    })),
  });

  for (const a of ACHIEVEMENTS) {
    const data = { title: a.title, description: a.description, metric: a.metric, threshold: a.threshold, tier: a.tier };
    await db.achievement.upsert({ where: { code: a.code }, update: data, create: { code: a.code, ...data } });
  }
  return countryId;
}

async function demo(countryId: Record<string, string>) {
  const emails = ["aria@example.com", "leo@example.com"];
  const old = await db.user.findMany({ where: { email: { in: emails } }, select: { workspaceId: true } });
  const oldIds = [...new Set(old.map((o) => o.workspaceId).filter((x): x is string => !!x))];
  await db.coupleWorkspace.deleteMany({ where: { id: { in: oldIds } } });
  await db.user.deleteMany({ where: { email: { in: emails } } });

  const ws = await db.coupleWorkspace.create({
    data: { name: "Aria & Leo", inviteCode: "DEMO-2027", startDate: JOURNEY_START, endDate: JOURNEY_END },
  });
  const passwordHash = await bcrypt.hash("worldisours", 12);
  const aria = await db.user.create({
    data: {
      email: emails[0], passwordHash, name: "Aria", workspaceId: ws.id, nationality: "Canadian",
      avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=75",
      travelStyle: "Slow travel, boutique stays, early mornings", favoriteDestinations: "Kyoto, Lisbon, Iceland",
      foodPreferences: "Pescatarian; adventurous with street food", adventurePreferences: "Diving, long hikes; no bungee",
    },
  });
  const leo = await db.user.create({
    data: {
      email: emails[1], passwordHash, name: "Leo", workspaceId: ws.id, nationality: "Italian",
      avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=75",
      travelStyle: "Road trips, local markets, photography", favoriteDestinations: "Patagonia, Marrakech, Tokyo",
      foodPreferences: "Eats everything; collects hot sauces", adventurePreferences: "Skydiving, surfing, volcano hikes",
    },
  });

  await bootstrapWorkspace(db, ws.id);

  // Countries already visited on trips before the journey begins
  const visited: [string, string, string][] = [
    ["JPN", "2023-04-02", "Our honeymoon. Cherry blossoms in Kyoto and our first ryokan."],
    ["ITA", "2022-09-14", "Leo's family in Bologna; we learned tagliatelle from Nonna."],
    ["FRA", "2021-06-20", "Paris on a long weekend; we got engaged on Pont des Arts."],
    ["ISL", "2024-02-11", "Ring Road in winter. Aurora on night three."],
    ["MAR", "2024-10-05", "Marrakech, the Atlas, and a night in the Sahara at Merzouga."],
    ["THA", "2025-01-18", "Bangkok street food and a cooking school in Chiang Mai."],
    ["PRT", "2022-05-03", "Lisbon trams and pastel de nata, then the Douro by train."],
    ["ESP", "2022-05-10", "Seville in May: orange blossom and flamenco."],
    ["GRC", "2023-09-22", "Athens and a week island-hopping in the Cyclades."],
    ["MEX", "2025-11-01", "Día de Muertos in Oaxaca."],
    ["USA", "2020-08-12", "Pacific Coast Highway road trip."],
    ["CAN", "2019-07-01", "Aria's home: Banff and Lake Louise."],
    ["GBR", "2021-12-18", "Christmas in Edinburgh."],
    ["TUR", "2024-05-16", "Istanbul and a balloon over Cappadocia."],
  ];
  for (const [iso, date, notes] of visited) {
    await db.countryVisit.create({ data: { workspaceId: ws.id, countryId: countryId[iso], status: "VISITED", visitedAt: d(date), notes } });
  }
  for (const iso of ["KOR", "MNG", "VNM", "KHM", "LAO", "IDN", "PHL", "MYS", "SGP"]) {
    await db.countryVisit.create({ data: { workspaceId: ws.id, countryId: countryId[iso], status: "PLANNED", notes: "Year 1 route" } });
  }
  for (const iso of ["MDV", "NZL", "PER", "NOR", "BTN", "NAM", "CHL"]) {
    await db.countryVisit.create({ data: { workspaceId: ws.id, countryId: countryId[iso], status: "DREAM" } });
  }

  // Year 1 stops already completed? None yet — the journey starts March 2027. Add detail to the first stops.
  const y1 = await db.itinerary.findUniqueOrThrow({ where: { workspaceId_yearNumber: { workspaceId: ws.id, yearNumber: 1 } }, include: { stops: { orderBy: { position: "asc" }, include: { country: true } } } });
  const japan = y1.stops.find((s) => s.country?.iso3 === "JPN");
  if (japan) {
    await db.itineraryStop.update({ where: { id: japan.id }, data: { arrivalDate: d("2027-03-01"), departureDate: d("2027-04-10"), notes: "Sakura forecast usually peaks in Kyoto late March." } });
    await db.itineraryDay.createMany({
      data: [
        { stopId: japan.id, date: d("2027-03-01"), city: "Tokyo", activities: "Arrive Haneda; Shibuya and Omoide Yokocho", costUsd: 320 },
        { stopId: japan.id, date: d("2027-03-05"), city: "Hakone", activities: "Ryokan with private onsen; Fuji views", costUsd: 900 },
        { stopId: japan.id, date: d("2027-03-20"), city: "Kyoto", activities: "Fushimi Inari at dawn, tea ceremony in Uji", costUsd: 380 },
        { stopId: japan.id, date: d("2027-04-02"), city: "Hiroshima & Miyajima", activities: "Peace Park; Itsukushima at high tide", costUsd: 260 },
      ],
    });
    await db.travelBooking.create({ data: { workspaceId: ws.id, stopId: japan.id, type: "FLIGHT", provider: "Air Canada", reference: "AC5", fromPlace: "Vancouver (YVR)", toPlace: "Tokyo Haneda (HND)", departAt: new Date("2027-02-28T13:05:00-08:00"), arriveAt: new Date("2027-03-01T15:35:00+09:00"), costUsd: 2860, notes: "Premium economy, seats 21A/21C" } });
    await db.travelBooking.create({ data: { workspaceId: ws.id, stopId: japan.id, type: "TRAIN", provider: "JR Pass (14 days)", fromPlace: "Tokyo", toPlace: "Hiroshima", departAt: new Date("2027-03-18T09:00:00+09:00"), costUsd: 1100 } });
    await db.accommodation.create({ data: { workspaceId: ws.id, stopId: japan.id, name: "Hakone Ginyu", address: "Miyanoshita, Hakone", checkIn: d("2027-03-05"), checkOut: d("2027-03-07"), costUsd: 1450, confirmation: "HG-88214" } });
    await db.accommodation.create({ data: { workspaceId: ws.id, stopId: japan.id, name: "Machiya townhouse, Higashiyama", checkIn: d("2027-03-20"), checkOut: d("2027-04-01"), costUsd: 2100 } });
  }

  // Bucket list
  const exp = async (title: string) => (await db.experience.findFirstOrThrow({ where: { title, workspaceId: null } })).id;
  const bucket: [string, "PLANNED" | "COMPLETED", string | null, string | null][] = [
    ["Hot-air balloon in Cappadocia", "COMPLETED", "2024-05-18", "Pilot Mehmet let Leo help with the burner."],
    ["Japanese tea ceremony", "COMPLETED", "2023-04-06", "Uji, matcha whisked by a 4th-generation master."],
    ["Thai street food", "COMPLETED", "2025-01-19", "Jay Fai's crab omelette: worth the 3-hour wait."],
    ["Italian pasta-making", "COMPLETED", "2022-09-16", null],
    ["Día de Muertos in Oaxaca", "COMPLETED", "2025-11-01", null],
    ["Moroccan cooking class", "COMPLETED", "2024-10-07", null],
    ["Sunset in Santorini", "COMPLETED", "2023-09-25", null],
    ["Northern Lights in Norway", "PLANNED", null, "Tromsø, Year 4 winter."],
    ["Everest Base Camp trek", "PLANNED", null, "Train from 2027: stairs and long weekend hikes."],
    ["Scuba diving in the Maldives", "PLANNED", null, "Get Advanced Open Water in Year 1 (Philippines)."],
    ["Traditional Mongolian Naadam", "PLANNED", null, "July 2027."],
    ["Rio Carnival", "PLANNED", null, null],
    ["Venice anniversary", "PLANNED", null, "10th anniversary, Year 4."],
    ["Antarctica", "PLANNED", null, "Book 18 months ahead for a small ship."],
    ["Skydiving in Switzerland", "PLANNED", null, "Leo only. Aria will hold the camera."],
    ["Mountain gorilla trek", "PLANNED", null, null],
  ];
  for (const [title, status, date, notes] of bucket) {
    await db.bucketListItem.create({ data: { workspaceId: ws.id, experienceId: await exp(title), status, completedAt: date ? d(date) : null, notes, addedById: Math.random() > 0.5 ? aria.id : leo.id } });
  }
  for (const slug of ["machu-picchu", "galapagos", "kyoto", "dubrovnik-sail"]) {
    const dest = await db.destination.findUniqueOrThrow({ where: { slug } });
    await db.bucketListItem.create({ data: { workspaceId: ws.id, destinationId: dest.id, addedById: aria.id } });
  }

  // Expenses: preparation year 2026 plus first bookings
  const exps: [string, string, BudgetCategory, number, string, string | null, "A" | "L"][] = [
    ["2026-01-12", "Travel clinic consultation", "INSURANCE", 18000, "USD", null, "A"],
    ["2026-02-03", "Hepatitis A/B + typhoid vaccines (both)", "INSURANCE", 64000, "USD", null, "L"],
    ["2026-03-20", "Two 40 L backpacks", "SHOPPING", 46000, "USD", null, "L"],
    ["2026-04-08", "Passport renewals", "VISAS", 32000, "USD", null, "A"],
    ["2026-05-15", "Merino layers and rain shells", "SHOPPING", 52000, "USD", null, "A"],
    ["2026-06-01", "Camera body and lens", "SHOPPING", 189000, "USD", null, "L"],
    ["2026-07-22", "Yellow fever vaccine (both)", "INSURANCE", 38000, "USD", null, "A"],
    ["2026-09-10", "Open Water diving course", "ACTIVITIES", 98000, "USD", null, "L"],
    ["2026-10-05", "Year 1 long-term insurance", "INSURANCE", 742000, "USD", null, "A"],
    ["2026-10-28", "Vancouver → Tokyo premium economy ×2", "FLIGHTS", 286000, "USD", "JPN", "A"],
    ["2026-11-03", "JR Pass 14 days ×2", "TRANSPORTATION", 165000, "JPY", "JPN", "L"],
    ["2026-11-14", "Hakone Ginyu ryokan deposit", "ACCOMMODATION", 108000, "JPY", "JPN", "A"],
    ["2026-11-20", "Kyoto machiya, 12 nights", "ACCOMMODATION", 315000, "JPY", "JPN", "L"],
    ["2026-11-24", "Naadam festival tickets and ger camp", "SPECIAL", 210000000, "MNT", "MNG", "A"],
    ["2026-11-28", "Emergency fund top-up", "EMERGENCY", 1500000, "USD", null, "L"],
  ];
  for (const [date, description, category, amountMinor, currency, iso, who] of exps) {
    const usdCents = toUsdCents(amountMinor, currency, DEFAULT_RATES);
    await db.expense.create({
      data: { workspaceId: ws.id, date: d(date), description, category, amountMinor, currency, amountUsdCents: usdCents, countryId: iso ? countryId[iso] : null, paidById: who === "A" ? aria.id : leo.id },
    });
  }

  // Journal
  const journal: [string, string, string, string, string, Mood, boolean, number, number, "A" | "L"][] = [
    ["2023-04-03", "Under the petals", "JPN", "Maruyama Park, Kyoto", "We sat on a blue tarp with strangers who shared sake and a bento. Nobody spoke the same language and nobody needed to. The petals came down like slow snow until the lanterns came on.", "ROMANTIC", true, 35.0037, 135.7808, "A"],
    ["2024-02-13", "Green fire", "ISL", "Jökulsárlón", "Minus twelve, a thermos of hot chocolate and the sky tearing open in green and violet over the icebergs. Leo forgot to take a single photo.", "BLISSFUL", true, 64.0784, -16.2306, "L"],
    ["2024-10-06", "Night in the Erg Chebbi", "MAR", "Merzouga", "Camels at sunset, tagine by firelight, drums, then a silence so complete we could hear sand moving.", "PEACEFUL", true, 31.0996, -4.0127, "A"],
    ["2025-01-19", "The crab omelette", "THA", "Raan Jay Fai, Bangkok", "Three hours in line. Goggles on, wok roaring. Worth every minute.", "ADVENTUROUS", false, 13.7525, 100.5045, "L"],
    ["2024-05-18", "Floating at 5am", "TUR", "Göreme, Cappadocia", "A hundred balloons lifting at once over the valleys. The basket landed perfectly on a trailer, and there was champagne.", "BLISSFUL", true, 38.6431, 34.8289, "A"],
    ["2025-11-01", "Marigolds", "MEX", "Xoxocotlán cemetery, Oaxaca", "Families sitting all night with their dead, candles and mezcal and music. Not sad at all. We felt welcome.", "CURIOUS", false, 17.0258, -96.7395, "L"],
    ["2023-09-25", "Oia, finally", "GRC", "Oia, Santorini", "We came for the sunset and found a quiet roof two streets away from the crowd. The sea went copper.", "ROMANTIC", false, 36.4618, 25.3753, "A"],
    ["2026-11-29", "Ninety days to go", null as unknown as string, "Vancouver", "Packed the bags as a test run. Too heavy. Took out three shirts and a book each. The countdown on the fridge says 90.", "CURIOUS", false, 49.2827, -123.1207, "A"],
  ];
  for (const [date, title, iso, locationName, body, mood, isFavorite, lat, lng, who] of journal) {
    await db.journalEntry.create({
      data: { workspaceId: ws.id, authorId: who === "A" ? aria.id : leo.id, date: d(date), title, body, countryId: iso ? countryId[iso] : null, locationName, lat, lng, mood, isFavorite },
    });
  }

  // Documents
  const docs = [
    { type: "INSURANCE" as const, title: "Long-term travel insurance, Year 1", status: "READY" as const, issuedAt: d("2026-10-05"), expiresAt: d("2028-02-29"), notes: "Covers diving to 30 m and trekking to 6,000 m. Claims line in Emergency contacts." },
    { type: "VISA" as const, title: "Japan entry", iso: "JPN", status: "TO_RESEARCH" as const, sourceUrl: "https://www.mofa.go.jp/j_info/visit/visa/index.html", notes: "Check visa-exemption rules for our passports before booking stays beyond the exemption period." },
    { type: "VISA" as const, title: "Mongolia entry", iso: "MNG", status: "TO_RESEARCH" as const, sourceUrl: "https://consul.mn/", notes: "Confirm current rules for Canadian and Italian passports." },
    { type: "VISA" as const, title: "Vietnam e-visa", iso: "VNM", status: "TO_RESEARCH" as const, sourceUrl: "https://evisa.gov.vn/", notes: "Official portal only; ignore look-alike agency sites." },
    { type: "VISA" as const, title: "Indonesia entry", iso: "IDN", status: "TO_RESEARCH" as const, sourceUrl: "https://evisa.imigrasi.go.id/", notes: null },
    { type: "VACCINATION" as const, title: "Yellow fever certificate (ICVP)", status: "READY" as const, issuedAt: d("2026-07-22"), notes: "Carry the yellow card with passports." },
    { type: "FLIGHT" as const, title: "AC5 Vancouver → Tokyo", iso: "JPN", status: "READY" as const, issuedAt: d("2026-10-28"), notes: "28 Feb 2027, seats 21A/21C." },
  ];
  for (const doc of docs) {
    await db.travelDocument.create({
      data: { workspaceId: ws.id, type: doc.type, title: doc.title, countryId: "iso" in doc && doc.iso ? countryId[doc.iso] : null, status: doc.status, issuedAt: "issuedAt" in doc ? doc.issuedAt : null, expiresAt: "expiresAt" in doc ? doc.expiresAt : null, notes: doc.notes, sourceUrl: "sourceUrl" in doc ? doc.sourceUrl : null, lastCheckedAt: "sourceUrl" in doc ? d("2026-11-15") : null },
    });
  }
  await db.user.update({ where: { id: aria.id }, data: { passportCountry: "Canada", passportExpiry: d("2034-04-01"), passportLast4: "4821" } });
  await db.user.update({ where: { id: leo.id }, data: { passportCountry: "Italy", passportExpiry: d("2030-09-15"), passportLast4: "7305" } });

  await db.emergencyContact.createMany({
    data: [
      { workspaceId: ws.id, name: "Insurance 24/7 assistance", relation: "Medical & evacuation", phone: "+1 555 0100", notes: "Policy number in Documents" },
      { workspaceId: ws.id, name: "Margaret Chen", relation: "Aria's mother", phone: "+1 555 0142", email: "margaret@example.com" },
      { workspaceId: ws.id, name: "Paolo Rossi", relation: "Leo's brother", phone: "+39 555 0199" },
    ],
  });

  const dishes = ["Sushi", "Ramen", "Kaiseki", "Pasta", "Pizza napoletana", "Gelato", "Croissant", "Coq au vin", "Lamb soup", "Skyr", "Tagine", "Couscous", "Pastilla", "Pad thai", "Tom yum", "Mango sticky rice", "Pastel de nata", "Bacalhau", "Paella", "Tapas", "Moussaka", "Souvlaki", "Tacos", "Mole", "Tamales", "Burgers", "Poutine", "Fish and chips", "Kebab", "Baklava"];
  const dishCountry: Record<string, string> = { Sushi: "JPN", Ramen: "JPN", Kaiseki: "JPN", Pasta: "ITA", "Pizza napoletana": "ITA", Gelato: "ITA", Croissant: "FRA", "Coq au vin": "FRA", "Lamb soup": "ISL", Skyr: "ISL", Tagine: "MAR", Couscous: "MAR", Pastilla: "MAR", "Pad thai": "THA", "Tom yum": "THA", "Mango sticky rice": "THA", "Pastel de nata": "PRT", Bacalhau: "PRT", Paella: "ESP", Tapas: "ESP", Moussaka: "GRC", Souvlaki: "GRC", Tacos: "MEX", Mole: "MEX", Tamales: "MEX", Burgers: "USA", Poutine: "CAN", "Fish and chips": "GBR", Kebab: "TUR", Baklava: "TUR" };
  await db.dishLog.createMany({ data: dishes.map((name, i) => ({ workspaceId: ws.id, name, countryId: countryId[dishCountry[name]], triedAt: d("2025-01-01"), rating: 3 + (i % 3) })) });

  // Collaboration
  await db.comment.createMany({
    data: [
      { workspaceId: ws.id, authorId: leo.id, countryId: countryId.MNG, body: "Can we do the Gobi before Naadam? Heat is easier in June." },
      { workspaceId: ws.id, authorId: aria.id, countryId: countryId.MNG, body: "Yes, and the ger camp has a free week from June 28." },
      { workspaceId: ws.id, authorId: aria.id, countryId: countryId.NZL, body: "Milford Sound by kayak, not the cruise!" },
    ],
  });
  for (const [uid, iso, v] of [[aria.id, "NZL", 1], [leo.id, "NZL", 1], [aria.id, "MDV", 1], [leo.id, "MDV", -1], [leo.id, "NAM", 1], [aria.id, "PER", 1], [leo.id, "PER", 1]] as const) {
    await db.vote.create({ data: { userId: uid, countryId: countryId[iso], value: v } });
  }

  console.log(`Demo workspace "${ws.name}" ready. Sign in as aria@example.com / worldisours`);
}

async function main() {
  const countryId = await reference();
  const counts = await Promise.all([db.country.count(), db.destination.count(), db.experience.count()]);
  console.log(`Reference data: ${counts[0]} countries, ${counts[1]} destinations, ${counts[2]} experiences`);
  if (process.env.SEED_DEMO !== "false") await demo(countryId);
}

main().finally(() => db.$disconnect());
