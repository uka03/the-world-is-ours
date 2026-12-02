import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { requireWorkspace } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { getCountries } from "@/lib/server/queries";
import { PageHeader } from "@/components/shell/page-header";
import { Photo } from "@/components/ui/photo";
import { BucketToggle } from "@/components/catalog/bucket-toggle";
import { NewExperienceButton } from "@/components/catalog/experience-form";
import { CATEGORY_IMAGE, DIFFICULTY_LABEL, EXP_CATEGORY_LABEL } from "@/components/catalog/experience-meta";
import { ExperienceFilters } from "./filters";
import { unsplash } from "@/lib/data/countries";
import { cn } from "@/lib/utils";

export const metadata = { title: "Experiences · The World Is Ours" };
const PAGE = 24;

type SP = { q?: string; cat?: string; country?: string; diff?: string; sort?: string; page?: string };

export default async function ExperiencesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const { workspaceId } = await requireWorkspace();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.ExperienceWhereInput = {
    AND: [
      { OR: [{ workspaceId: null }, { workspaceId }] },
      sp.q ? { OR: [{ title: { contains: sp.q, mode: "insensitive" } }, { destination: { contains: sp.q, mode: "insensitive" } }, { country: { name: { contains: sp.q, mode: "insensitive" } } }] } : {},
      sp.cat && sp.cat in EXP_CATEGORY_LABEL ? { category: sp.cat as keyof typeof EXP_CATEGORY_LABEL } : {},
      sp.diff && sp.diff in DIFFICULTY_LABEL ? { difficulty: sp.diff as keyof typeof DIFFICULTY_LABEL } : {},
      sp.country ? { country: { iso3: sp.country.toUpperCase() } } : {},
    ],
  };
  const orderBy: Prisma.ExperienceOrderByWithRelationInput[] =
    sp.sort === "cost-asc" ? [{ estCostUsd: "asc" }] : sp.sort === "cost-desc" ? [{ estCostUsd: "desc" }] : sp.sort === "az" ? [{ title: "asc" }] : [{ isCurated: "desc" }, { workspaceId: "asc" }, { title: "asc" }];
  const [total, items, bucket, countries, totalAll] = await Promise.all([
    db.experience.count({ where }),
    db.experience.findMany({ where, orderBy, skip: (page - 1) * PAGE, take: PAGE, include: { country: { select: { name: true, flag: true, iso3: true } } } }),
    db.bucketListItem.findMany({ where: { workspaceId, experienceId: { not: null } }, select: { experienceId: true } }),
    getCountries(),
    db.experience.count({ where: { OR: [{ workspaceId: null }, { workspaceId }] } }),
  ]);
  const inBucket = new Set(bucket.map((b) => b.experienceId));
  const pages = Math.ceil(total / PAGE);
  const href = (p: number) => `/experiences?${new URLSearchParams({ ...Object.fromEntries(Object.entries(sp).filter(([, v]) => v)), page: String(p) })}`;
  const countryOptions = countries.map((c) => ({ iso3: c.iso3, name: c.name, flag: c.flag }));

  return (
    <>
      <PageHeader eyebrow={`${totalAll.toLocaleString()} ideas`} title="Experiences" intro="Every landmark, dish and local ritual across 195 countries, plus the ones we dream up ourselves.">
        <NewExperienceButton countries={countryOptions} />
      </PageHeader>
      <div className="px-5 pb-16 sm:px-8 lg:px-12">
        <ExperienceFilters countries={countryOptions} />
        <p className="mt-5 text-[14px] text-muted">{total.toLocaleString()} experiences{sp.country ? ` in ${countries.find((c) => c.iso3 === sp.country?.toUpperCase())?.name}` : ""}</p>
        <ul className="mt-4 grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {items.map((e) => (
            <li key={e.id} className="flex flex-col">
              <div className="relative aspect-[3/2] overflow-hidden rounded-[6px] bg-ocean">
                <Photo src={e.imageUrl ?? (e.isCurated ? unsplash(CATEGORY_IMAGE[e.category], 800) : null)} alt={e.title} label={e.destination} seed={e.title} />
                <span className="absolute left-3 top-3 rounded-full bg-ivory/95 px-2.5 py-1 text-[12px] font-semibold text-navy">{EXP_CATEGORY_LABEL[e.category]}</span>
                {e.workspaceId ? <span className="absolute right-3 top-3 rounded-full bg-gold px-2.5 py-1 text-[12px] font-semibold text-navy">Ours</span> : null}
              </div>
              <h3 className="mt-3 text-[22px] leading-tight">{e.title}</h3>
              <p className="mt-1 text-[13px] text-muted">{e.country ? `${e.country.flag} ` : ""}{e.destination}{e.country && e.country.name !== e.destination ? `, ${e.country.name}` : ""}</p>
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[13px]">
                <span className="tabular-nums">${e.estCostUsd.toLocaleString()} for two</span>
                <span className="text-muted">{DIFFICULTY_LABEL[e.difficulty]}</span>
                <span className="text-muted">{e.bestSeason}</span>
              </div>
              <div className="mt-auto pt-3"><BucketToggle kind="experience" id={e.id} initial={inBucket.has(e.id)} /></div>
            </li>
          ))}
        </ul>
        {!items.length ? <p className="py-16 text-center text-muted">No experiences match. Create your own above.</p> : null}
        {pages > 1 ? (
          <nav className="mt-12 flex items-center justify-center gap-2" aria-label="Pagination">
            <Link aria-disabled={page <= 1} href={href(Math.max(1, page - 1))} className={cn("btn-ghost", page <= 1 && "pointer-events-none opacity-40")}>Previous</Link>
            <span className="px-3 text-[14px] text-muted">Page {page} of {pages}</span>
            <Link aria-disabled={page >= pages} href={href(Math.min(pages, page + 1))} className={cn("btn-ghost", page >= pages && "pointer-events-none opacity-40")}>Next</Link>
          </nav>
        ) : null}
      </div>
    </>
  );
}
