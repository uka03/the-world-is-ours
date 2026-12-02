import { requireWorkspace } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { getCountries } from "@/lib/server/queries";
import { PageHeader } from "@/components/shell/page-header";
import { DestinationExplorer } from "./explorer";

export const metadata = { title: "Destinations · The World Is Ours" };

export default async function DestinationsPage({ searchParams }: { searchParams: Promise<{ q?: string; cat?: string }> }) {
  const { user, workspaceId } = await requireWorkspace();
  const sp = await searchParams;
  const [dests, bucket, countries] = await Promise.all([
    db.destination.findMany({
      where: { OR: [{ workspaceId: null }, { workspaceId }] },
      include: { country: { select: { iso3: true, name: true, flag: true, continent: { select: { code: true, name: true } } } }, votes: { where: { user: { workspaceId } }, select: { value: true, userId: true } } },
      orderBy: { name: "asc" },
    }),
    db.bucketListItem.findMany({ where: { workspaceId, destinationId: { not: null } }, select: { destinationId: true } }),
    getCountries(),
  ]);
  const inBucket = new Set(bucket.map((b) => b.destinationId));
  return (
    <>
      <PageHeader eyebrow="Discover" title="Destinations" intro="Landmarks, natural wonders, festivals and hidden corners. Add the ones that move you to our bucket list." />
      <DestinationExplorer
        initialQuery={sp.q ?? ""}
        initialCategory={sp.cat ?? "ALL"}
        countries={countries.map((c) => ({ iso3: c.iso3, name: c.name, flag: c.flag }))}
        items={dests.map((d) => ({
          id: d.id, slug: d.slug, name: d.name, category: d.category, tags: d.tags, description: d.description, imageUrl: d.imageUrl,
          bestSeason: d.bestSeason, durationDays: d.durationDays, budgetUsd: d.budgetUsd, custom: !!d.workspaceId,
          country: { iso3: d.country.iso3, name: d.country.name, flag: d.country.flag }, continent: d.country.continent.code, continentName: d.country.continent.name,
          inBucket: inBucket.has(d.id), score: d.votes.reduce((s, v) => s + v.value, 0), myVote: d.votes.find((v) => v.userId === user.id)?.value ?? 0,
        }))}
      />
    </>
  );
}
