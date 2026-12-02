# The World Is Ours

**195 Countries. 10 Years. One Lifetime of Memories.**

A private, shared planning and memory companion for a couple travelling to all 195 countries between 2027 and 2037.

## What's inside

| Area | What it does |
| --- | --- |
| **Overview** | Cinematic hero with both travelers, live statistics (195 countries, 6 continents, 3,653 days, 1,300+ experiences), and ten editorial year cards with progress. |
| **World Map** | MapLibre GL map of every country (Natural Earth 1:50m). Gold = visited, ocean blue = planned, green = dream, grey = not planned. Hover cards with flag, continent and status; click for a detail panel with capital, landmarks, food, local experiences, best season, budget, notes, visit date, photos, votes and comments. Continent filters, search, globe/flat toggle. Small island nations are drawn as clickable dots. Disputed areas are dashed and marked "not counted". |
| **Countries** | All 195 (193 UN members plus the Holy See and Palestine), filterable by continent and status, sortable by name, year or budget. Each country has its own page. |
| **Destinations** | 60+ curated places across 11 categories, with search, continent, budget, sort, "on our list" filter, votes and custom destinations. |
| **Itinerary** | 10 years, each a reorderable route (drag or arrows) with dates, cities and activities, transport, accommodation, notes, comments, completion and cost estimates. Timeline view at true scale and a month calendar. A **coverage validator** lists countries missing from the plan or planned more than once, with one-click fixes. |
| **Bucket List** | The couple's own list with planned/completed status, completion date, notes, photo and video uploads, comments and per-category progress. |
| **Experiences** | A catalogue of 1,300+ experiences: every country's landmarks, dishes and signature local experience, plus curated highlights. Search, filters and custom experiences. |
| **Budget** | Plan vs actual by category, monthly chart, spending by journey year, cost per country, per-person split with "who owes whom", 10-year forecast, multi-currency expenses (stored in each currency's minor units and converted at entry), an editable rates table with live refresh (ECB via frankfurter.app) and a converter. Every figure is editable. |
| **Travel Journal** | Scrapbook-style entries with photos/videos, location tagging (with "use my location"), mood, favourites, search, a gallery and a memory map. |
| **Documents** | Passport expiry checks against the journey dates, a visa and entry-requirement tracker that links to **official sources** (nothing is hardcoded), insurance, flights, reservations, packing, health and pre-departure checklists, and emergency contacts. |
| **Achievements** | Collectible badges (1 → 195 countries, continents, 100 experiences, 500 dishes, 10 years together), a milestone timeline built from real visit dates, and a dish log. |
| **Settings** | Couple profiles with shared and individual statistics, own-profile editing, passport, invite code, password. |

## Stack

Next.js 16 (App Router, server actions) · React 19 · TypeScript · Tailwind CSS 4 · PostgreSQL · Prisma 6 · MapLibre GL 5 · Recharts · Zod · Radix Dialog · Lucide · Cormorant Garamond and Manrope (self-hosted via Fontsource).

UI primitives are written in the shadcn/ui style (Radix + Tailwind) under `src/components/ui`, so there's no generated component tree to maintain.

## Getting started

Requires Node 20+ and PostgreSQL 14+.

```bash
npm install
cp .env.example .env    # set DATABASE_URL, and ENCRYPTION_KEY from: openssl rand -base64 32
npx prisma migrate deploy
npm run db:seed         # 195 countries, catalogue, achievements and a demo couple
npm run dev
```

Sign in as the demo couple with `aria@example.com` or `leo@example.com` and the password `worldisours`. To seed reference data only, without the demo couple, run `SEED_DEMO=false npm run db:seed`.

To start your own journey, choose **Start your journey → Create our workspace**. Your partner then chooses **Join my partner** and enters the invite code shown in Settings. Each new workspace starts with a complete 10-year plan covering all 195 countries exactly once.

## Data model

There are 20+ Prisma models in `prisma/schema.prisma`: User, Session, CoupleWorkspace, Continent, Country, Landmark, Destination, Experience, BucketListItem, CountryVisit, Itinerary, ItineraryStop, ItineraryDay, TravelBooking, Accommodation, Budget, BudgetAllocation, Expense, ExchangeRate, JournalEntry, Media, DishLog, TravelDocument, Checklist, ChecklistItem, EmergencyContact, Achievement, WorkspaceAchievement, Comment and Vote.

Every couple-owned row carries a `workspaceId` with cascading deletes. The migration adds CHECK constraints Prisma can't express:
- A bucket item targets exactly one experience or destination.
- A vote is exactly +1 or -1, on exactly one target.
- A visited country or completed experience has a date.
- Departure dates are on or after arrival dates.
- Amounts and rates are positive.

## Security & privacy

- **Sessions:** random tokens in httpOnly, SameSite=Lax cookies. Only a SHA-256 hash of the token is stored. Passwords use bcrypt (cost 12). Sign-in is throttled per email, and failed lookups take the same time as real ones.
- **Workspace isolation:** every server action and query is scoped to the signed-in user's workspace, and inputs are validated with Zod.
- **Passport and document numbers:** encrypted with AES-256-GCM (`ENCRYPTION_KEY`). They are never selected into pages; only the last 4 characters are shown. A traveler's partner sees passport country and expiry, not the number.
- **Photos and videos:** private. They are stored on local disk (`./storage/uploads`) or in a private Cloudflare R2 bucket, and served only through `/media/…`, which checks the viewer belongs to the owning workspace. Images are re-encoded to WebP on upload, which strips EXIF and GPS data.
- **Visa and entry rules:** not stored. The Documents page links to the travelers' own government advisories, IATA, WHO and CDC, and records what the couple read and when they checked it.

## Map data and sensitivities

Borders come from Natural Earth 1:50m via `world-atlas` and are prebuilt into `public/geo/countries.geojson` by `npm run geo`.

The 195 counted countries are the 193 UN member states plus the two UN observer states. Kosovo, Taiwan, Western Sahara, Northern Cyprus, Somaliland and Siachen are drawn with dashed outlines and labelled as not counted. Dependent territories (Greenland, Puerto Rico, Hong Kong…) are shown neutrally. Drawing a border implies no endorsement. Russia and Fiji, which cross the antimeridian, are unwrapped so they don't smear across the map.

Eight countries (Afghanistan, North Korea, Yemen, Syria, Libya, Somalia, South Sudan, Sudan) start in Year 10 as "postponed". Move them freely, and check current advisories first.

## Testing

```bash
npm test            # unit tests: data integrity, plan coverage, validator, money, forecast, achievements, itinerary
npm run test:e2e    # needs a running, freshly seeded app (BASE_URL, default http://localhost:3000) and Playwright
```

The end-to-end suites check that:
- Passport numbers never reach the browser.
- A second couple can't see the first couple's data.
- Media is private.
- Uploaded photos lose their GPS data.
- Expenses convert correctly.
- Reordering keeps positions contiguous.
- The coverage validator flags duplicates.

## Deployment

The app deploys to Vercel or any Node host with PostgreSQL (Neon, Supabase, RDS…):

1. Set `DATABASE_URL` and `ENCRYPTION_KEY`.
2. Run `npx prisma migrate deploy && npm run db:seed` once.
3. Deploy.

On serverless hosts with a read-only filesystem (Vercel), set the `R2_*` variables so uploads go to a private R2 bucket.

Back up `ENCRYPTION_KEY` securely. Losing it makes stored passport and document numbers unreadable.

## Notes on sample data

Country budgets are rough mid-range daily figures for two, for planning only. Destination photos are hotlinked from Unsplash; if one fails to load, the UI shows an illustrated postcard instead of a broken image. Exchange rates are seeded samples until you press **Refresh**.
