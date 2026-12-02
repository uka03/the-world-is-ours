import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil, Star } from "lucide-react";
import { requireWorkspace } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { getCountries } from "@/lib/server/queries";
import { Comments } from "@/components/social/comments";
import { MOODS } from "@/components/journal-meta";
import { EntryForm } from "../entry-form";
import { EntryActions } from "./entry-actions";
import { fmtDate } from "@/lib/utils";

export default async function EntryPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ edit?: string }> }) {
  const { user, workspaceId } = await requireWorkspace();
  const { id } = await params;
  const { edit } = await searchParams;
  const e = await db.journalEntry.findFirst({
    where: { id, workspaceId },
    include: {
      country: { select: { iso3: true, name: true, flag: true } },
      author: { select: { name: true } },
      media: { orderBy: { createdAt: "asc" } },
      comments: { orderBy: { createdAt: "asc" }, select: { id: true, body: true, createdAt: true, author: { select: { name: true, avatarUrl: true } } } },
    },
  });
  if (!e) notFound();

  if (edit) {
    const countries = await getCountries();
    return (
      <div className="max-w-3xl px-5 py-10 sm:px-8 lg:px-12">
        <Link href={`/journal/${e.id}`} className="mb-6 inline-flex items-center gap-1.5 text-[14px] text-muted hover:text-ink"><ArrowLeft className="size-4" /> Back to entry</Link>
        <h1 className="mb-6 text-[44px]">Edit entry</h1>
        <EntryForm countries={countries.map((c) => ({ iso3: c.iso3, name: c.name, flag: c.flag }))}
          defaults={{ id: e.id, date: e.date.toISOString().slice(0, 10), title: e.title, body: e.body, iso3: e.country?.iso3 ?? "", locationName: e.locationName ?? "", lat: e.lat?.toString() ?? "", lng: e.lng?.toString() ?? "", mood: e.mood, isFavorite: e.isFavorite }} />
      </div>
    );
  }

  return (
    <article className="px-5 pb-20 pt-8 sm:px-8 lg:px-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/journal" className="inline-flex items-center gap-1.5 text-[14px] text-muted hover:text-ink"><ArrowLeft className="size-4" /> Journal</Link>
        <div className="flex gap-2">
          <Link href={`/journal/${e.id}?edit=1`} className="btn-ghost"><Pencil className="size-4" /> Edit</Link>
          <EntryActions id={e.id} favorite={e.isFavorite} />
        </div>
      </div>
      <header className="mx-auto mt-10 max-w-2xl text-center">
        <p className="text-[14px] text-gold-deep">{fmtDate(e.date, "long")} · {e.country ? `${e.country.flag} ${e.country.name}` : ""}{e.locationName ? ` · ${e.locationName}` : ""}</p>
        <h1 className="mt-3 flex items-center justify-center gap-3 text-[clamp(40px,6vw,68px)]">{e.title}{e.isFavorite ? <Star className="size-6 shrink-0 fill-gold text-gold" /> : null}</h1>
        <p className="mt-3 text-[14px] text-muted">{MOODS[e.mood].mark} {MOODS[e.mood].label} · written by {e.author?.name ?? "us"}</p>
      </header>
      {e.media.length ? (
        <div className="mx-auto mt-10 grid max-w-5xl gap-3 sm:grid-cols-2">
          {e.media.map((m, i) => (
            <figure key={m.id} className={i === 0 && e.media.length % 2 ? "sm:col-span-2" : ""}>
              {m.kind === "VIDEO"
                ? <video src={m.url} controls className="w-full rounded-[4px] bg-navy" />
                // eslint-disable-next-line @next/next/no-img-element
                : <img src={m.url} alt={m.caption ?? e.title} className="w-full rounded-[4px] object-cover" />}
              {m.caption ? <figcaption className="mt-1.5 text-[13px] text-muted">{m.caption}</figcaption> : null}
            </figure>
          ))}
        </div>
      ) : null}
      <div className="mx-auto mt-10 max-w-2xl whitespace-pre-wrap font-display text-[22px] leading-[1.6] first-letter:float-left first-letter:mr-2 first-letter:text-[64px] first-letter:leading-[0.9] first-letter:text-gold-deep">{e.body}</div>
      <section className="mx-auto mt-14 max-w-2xl border-t border-sand pt-8">
        <h2 className="mb-4 text-[26px]">Notes to each other</h2>
        <Comments kind="journal" id={e.id} comments={e.comments.map((c) => ({ ...c, createdAt: c.createdAt.toISOString() }))} myName={user.name} />
      </section>
    </article>
  );
}
