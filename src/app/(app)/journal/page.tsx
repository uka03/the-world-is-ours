import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { Plus, Star } from "lucide-react";
import { requireWorkspace } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { getCountries } from "@/lib/server/queries";
import { PageHeader, Section } from "@/components/shell/page-header";
import { Postcard } from "@/components/ui/photo";
import { MOODS, type MoodKey } from "@/components/journal-meta";
import { JournalFilters } from "./filters";
import { MemoryMap } from "./memory-map";
import { cn, fmtDate } from "@/lib/utils";

export const metadata = { title: "Travel Journal · The World Is Ours" };

export default async function JournalPage({ searchParams }: { searchParams: Promise<{ q?: string; country?: string; mood?: string; fav?: string }> }) {
  const { workspaceId } = await requireWorkspace();
  const sp = await searchParams;
  const where: Prisma.JournalEntryWhereInput = {
    workspaceId,
    ...(sp.q ? { OR: [{ title: { contains: sp.q, mode: "insensitive" } }, { body: { contains: sp.q, mode: "insensitive" } }, { locationName: { contains: sp.q, mode: "insensitive" } }] } : {}),
    ...(sp.country ? { country: { iso3: sp.country } } : {}),
    ...(sp.mood && sp.mood in MOODS ? { mood: sp.mood as MoodKey } : {}),
    ...(sp.fav ? { isFavorite: true } : {}),
  };
  const [entries, photos, countries, all] = await Promise.all([
    db.journalEntry.findMany({ where, orderBy: { date: "desc" }, include: { country: { select: { name: true, flag: true, iso3: true } }, author: { select: { name: true } }, media: { take: 3, orderBy: { createdAt: "asc" }, select: { url: true, kind: true } }, _count: { select: { comments: true, media: true } } } }),
    db.media.findMany({ where: { workspaceId, kind: "IMAGE" }, orderBy: { createdAt: "desc" }, take: 12, select: { id: true, url: true, caption: true, journalEntryId: true } }),
    getCountries(),
    db.journalEntry.findMany({ where: { workspaceId, lat: { not: null } }, select: { id: true, title: true, lat: true, lng: true, date: true, isFavorite: true } }),
  ]);
  const favorites = entries.filter((e) => e.isFavorite);

  return (
    <>
      <PageHeader eyebrow="Our scrapbook" title="Travel Journal" intro="The days we want to remember, in our own words.">
        <Link href="/journal/new" className="btn-gold"><Plus className="size-4" /> New entry</Link>
      </PageHeader>
      <Section>
        <JournalFilters countries={countries.map((c) => ({ iso3: c.iso3, name: c.name, flag: c.flag }))} />
      </Section>

      {favorites.length && !sp.fav ? (
        <Section className="mt-10">
          <h2 className="text-[28px]">Favourite moments</h2>
          <ul className="mt-4 flex snap-x gap-5 overflow-x-auto pb-4">
            {favorites.map((e, i) => (
              <li key={e.id} className="w-[250px] shrink-0 snap-start" style={{ transform: `rotate(${i % 2 ? 1.2 : -1.2}deg)` }}>
                <Link href={`/journal/${e.id}`} className="block bg-white p-3 pb-4 shadow-[0_10px_30px_-12px_rgba(16,28,44,.35)] transition hover:rotate-0">
                  <div className="aspect-square overflow-hidden bg-ocean">
                    {e.media[0]?.kind === "IMAGE"
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={e.media[0].url} alt="" className="h-full w-full object-cover" />
                      : <Postcard label="" seed={e.title} />}
                  </div>
                  <p className="mt-3 font-display text-[20px] italic leading-tight">{e.title}</p>
                  <p className="mt-1 text-[12px] text-muted">{e.country?.flag} {e.locationName} · {fmtDate(e.date, "long")}</p>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      <Section className="mt-10 grid gap-10 pb-16 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div>
          <h2 className="text-[28px]">{sp.q || sp.country || sp.mood || sp.fav ? `${entries.length} matching memories` : "Every entry"}</h2>
          <ol className="mt-4 space-y-6">
            {entries.map((e) => (
              <li key={e.id}>
                <Link href={`/journal/${e.id}`} className="group grid gap-5 border-t border-sand pt-6 sm:grid-cols-[150px_minmax(0,1fr)]">
                  <div className="flex gap-4 sm:block">
                    <div className="num text-[56px] leading-none text-gold-deep">{e.date.getUTCDate()}</div>
                    <div className="text-[13px] text-muted">{fmtDate(e.date, "month")}<br />{e.country ? `${e.country.flag} ${e.country.name}` : e.locationName}</div>
                  </div>
                  <div className="min-w-0">
                    <h3 className="flex items-center gap-2 text-[28px] group-hover:text-gold-deep">{e.title}{e.isFavorite ? <Star className="size-4 fill-gold text-gold" /> : null}</h3>
                    <p className="mt-1 text-[13px] text-muted">{MOODS[e.mood].mark} {MOODS[e.mood].label} · {e.locationName} · by {e.author?.name ?? "us"}{e._count.media ? ` · ${e._count.media} photos` : ""}{e._count.comments ? ` · ${e._count.comments} comments` : ""}</p>
                    <p className="mt-2 line-clamp-3 max-w-2xl font-display text-[19px] leading-snug text-ink/85">{e.body}</p>
                    {e.media.length ? (
                      <div className="mt-3 flex gap-2">
                        {e.media.map((m, i) => m.kind === "IMAGE"
                          // eslint-disable-next-line @next/next/no-img-element
                          ? <img key={i} src={m.url} alt="" className="h-20 w-28 rounded-[3px] object-cover" />
                          : <video key={i} src={m.url} className="h-20 w-28 rounded-[3px] bg-navy object-cover" muted />)}
                      </div>
                    ) : null}
                  </div>
                </Link>
              </li>
            ))}
            {!entries.length ? <li className="py-16 text-center text-muted">No entries match. <Link href="/journal/new" className="underline">Write one</Link>.</li> : null}
          </ol>
        </div>
        <aside className="space-y-8 xl:sticky xl:top-6 xl:self-start">
          <div>
            <h2 className="text-[24px]">Memory map</h2>
            <p className="text-[13px] text-muted">Every tagged entry. Gold pins are favourites.</p>
            <div className="mt-3 h-[300px] overflow-hidden rounded-[6px] border border-sand">
              <MemoryMap points={all.map((p) => ({ id: p.id, title: p.title, lat: p.lat!, lng: p.lng!, fav: p.isFavorite, date: fmtDate(p.date, "long") }))} />
            </div>
          </div>
          <div>
            <h2 className="text-[24px]">Gallery</h2>
            {photos.length ? (
              <div className="mt-3 grid grid-cols-3 gap-1.5">
                {photos.map((p, i) => (
                  <Link key={p.id} href={p.journalEntryId ? `/journal/${p.journalEntryId}` : "/journal"} className={cn("overflow-hidden rounded-[3px]", i === 0 && "col-span-2 row-span-2")}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.url} alt={p.caption ?? ""} className="aspect-square h-full w-full object-cover transition hover:scale-105" />
                  </Link>
                ))}
              </div>
            ) : <p className="mt-2 text-[14px] text-muted">Photos you upload to entries, countries and experiences gather here.</p>}
          </div>
        </aside>
      </Section>
    </>
  );
}
