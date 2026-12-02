import { Suspense } from "react";
import { requireWorkspace } from "@/lib/server/auth";
import { getCountries, getVisitMap } from "@/lib/server/queries";
import { WorldMap } from "@/components/country/world-map";
import { CONTINENTS } from "@/lib/data/countries";

export const metadata = { title: "World Map · The World Is Ours" };

export default async function MapPage() {
  const { user, workspaceId } = await requireWorkspace();
  const [countries, visits] = await Promise.all([getCountries(), getVisitMap(workspaceId)]);
  const statuses = Object.fromEntries(Object.entries(visits).map(([k, v]) => [k, v.status]));
  return (
    <Suspense>
      <WorldMap
        myName={user.name}
        initialStatuses={statuses}
        continents={CONTINENTS.filter((c) => c.code !== "AN").map((c) => ({ code: c.code, name: c.name }))}
        countries={countries.map((c) => ({ iso3: c.iso3, name: c.name, flag: c.flag, continent: c.continent.name, continentCode: c.continent.code, lat: c.lat, lng: c.lng, areaKm2: c.areaKm2, capital: c.capital }))}
      />
    </Suspense>
  );
}
