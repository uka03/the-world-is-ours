import Link from "next/link";
import { requireWorkspace } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { getCountries } from "@/lib/server/queries";
import { PageHeader } from "@/components/shell/page-header";
import { NewExperienceButton } from "@/components/catalog/experience-form";
import { BucketBoard, type BucketView } from "./board";
import { EXP_CATEGORY_LABEL } from "@/components/catalog/experience-meta";
import { DEST_CATEGORY_LABEL } from "@/lib/data/catalog";

export const metadata = { title: "Bucket List · The World Is Ours" };

export default async function BucketListPage() {
  const { user, workspaceId } = await requireWorkspace();
  const [items, countries] = await Promise.all([
    db.bucketListItem.findMany({
      where: { workspaceId },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      include: {
        experience: { include: { country: { select: { name: true, flag: true } } } },
        destination: { include: { country: { select: { name: true, flag: true } } } },
        addedBy: { select: { name: true } },
        media: { select: { id: true, url: true, kind: true }, orderBy: { createdAt: "desc" } },
        comments: { orderBy: { createdAt: "asc" }, select: { id: true, body: true, createdAt: true, author: { select: { name: true, avatarUrl: true } } } },
      },
    }),
    getCountries(),
  ]);
  const view: BucketView[] = items.map((i) => {
    const e = i.experience;
    const d = i.destination;
    return {
      id: i.id,
      title: e?.title ?? d!.name,
      destination: e ? e.destination : d!.name,
      country: (e?.country ?? d?.country) ? `${(e?.country ?? d!.country)!.flag} ${(e?.country ?? d!.country)!.name}` : "",
      category: e ? EXP_CATEGORY_LABEL[e.category] : DEST_CATEGORY_LABEL[d!.category],
      group: e ? e.category : d!.category === "ROMANTIC" ? "ROMANCE" : d!.category === "FOOD" ? "FOOD" : d!.category === "ADVENTURE" || d!.category === "MOUNTAIN_HIKING" ? "ADVENTURE" : d!.category === "CULTURE" || d!.category === "FESTIVAL" ? "CULTURE" : "NATURE",
      image: e?.imageUrl ?? d?.imageUrl ?? null,
      cost: e?.estCostUsd ?? d!.budgetUsd,
      difficulty: e?.difficulty ?? null,
      season: e?.bestSeason ?? d!.bestSeason,
      status: i.status,
      completedAt: i.completedAt?.toISOString().slice(0, 10) ?? "",
      notes: i.notes ?? "",
      addedBy: i.addedBy?.name ?? null,
      media: i.media,
      comments: i.comments.map((c) => ({ ...c, createdAt: c.createdAt.toISOString() })),
    };
  });
  const done = view.filter((v) => v.status === "COMPLETED");
  const cost = view.filter((v) => v.status === "PLANNED").reduce((s, v) => s + v.cost, 0);
  return (
    <>
      <PageHeader eyebrow="Collecting moments" title="Our Bucket List" intro={`${done.length} lived, ${view.length - done.length} still ahead, about $${cost.toLocaleString()} of experiences to go.`}>
        <NewExperienceButton countries={countries.map((c) => ({ iso3: c.iso3, name: c.name, flag: c.flag }))} />
        <Link href="/experiences" className="btn-ghost">Browse all experiences</Link>
      </PageHeader>
      <BucketBoard items={view} myName={user.name} />
    </>
  );
}
