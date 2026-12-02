import { requireWorkspace } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { getCountries, getVisitMap } from "@/lib/server/queries";
import { PageHeader } from "@/components/shell/page-header";
import { CountryTable } from "./country-table";
import { CONTINENTS } from "@/lib/data/countries";

export const metadata = { title: "Countries · The World Is Ours" };

export default async function CountriesPage() {
  const { workspaceId } = await requireWorkspace();
  const [countries, visits, stops] = await Promise.all([
    getCountries(),
    getVisitMap(workspaceId),
    db.itineraryStop.findMany({ where: { itinerary: { workspaceId }, countryId: { not: null } }, select: { country: { select: { iso3: true } }, itinerary: { select: { yearNumber: true } } } }),
  ]);
  const yearOf: Record<string, number[]> = {};
  for (const s of stops) (yearOf[s.country!.iso3] ??= []).push(s.itinerary.yearNumber);
  const rows = countries.map((c) => ({
    iso3: c.iso3, name: c.name, flag: c.flag, capital: c.capital, continent: c.continent.name, continentCode: c.continent.code,
    bestTime: c.bestTime, dailyBudgetUsd: c.dailyBudgetUsd, years: (yearOf[c.iso3] ?? []).sort(), status: visits[c.iso3]?.status ?? null,
    visitedAt: visits[c.iso3]?.visitedAt?.toISOString() ?? null, landmark: c.landmarks[0]?.name ?? "",
  }));
  const visited = rows.filter((r) => r.status === "VISITED").length;
  return (
    <>
      <PageHeader eyebrow="All 195" title="Countries" intro={`The 193 UN member states plus the Holy See and Palestine. ${visited} visited, ${195 - visited} to go.`} />
      <CountryTable rows={rows} continents={CONTINENTS.filter((c) => c.code !== "AN").map((c) => ({ code: c.code, name: c.name }))} />
    </>
  );
}
