import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireWorkspace } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { Photo } from "@/components/ui/photo";
import { stopCost, overlaps } from "@/lib/domain/itinerary";
import { fmtDate, yearLabel } from "@/lib/utils";
import { YearPlanner, type StopView } from "./planner";

export default async function YearPage({ params }: { params: Promise<{ year: string }> }) {
  const { user, workspaceId } = await requireWorkspace();
  const year = Number((await params).year);
  if (!Number.isInteger(year) || year < 1 || year > 10) notFound();
  const [it, allStops, countries] = await Promise.all([
    db.itinerary.findUnique({
      where: { workspaceId_yearNumber: { workspaceId, yearNumber: year } },
      include: {
        stops: {
          orderBy: { position: "asc" },
          include: {
            country: { select: { iso3: true, name: true, flag: true, dailyBudgetUsd: true, capital: true, bestTime: true } },
            days: { orderBy: [{ date: "asc" }, { city: "asc" }] },
            bookings: { orderBy: { departAt: "asc" } },
            accommodations: { orderBy: { checkIn: "asc" } },
            comments: { orderBy: { createdAt: "asc" }, select: { id: true, body: true, createdAt: true, author: { select: { name: true, avatarUrl: true } } } },
          },
        },
      },
    }),
    db.itineraryStop.findMany({ where: { itinerary: { workspaceId }, countryId: { not: null } }, select: { country: { select: { iso3: true } }, itinerary: { select: { yearNumber: true } } } }),
    db.country.findMany({ select: { iso3: true, name: true, flag: true }, orderBy: { name: "asc" } }),
  ]);
  if (!it) notFound();
  const plannedIn: Record<string, number[]> = {};
  for (const s of allStops) (plannedIn[s.country!.iso3] ??= []).push(s.itinerary.yearNumber);
  const overlap = overlaps(it.stops.map((s) => ({ id: s.id, arrival: s.arrivalDate, departure: s.departureDate })));

  const stops: StopView[] = it.stops.map((s) => {
    const c = stopCost({
      arrival: s.arrivalDate, departure: s.departureDate, dailyBudgetUsd: s.country?.dailyBudgetUsd ?? 600,
      bookingsUsd: s.bookings.reduce((a, b) => a + b.costUsd, 0), staysUsd: s.accommodations.reduce((a, b) => a + b.costUsd, 0), activitiesUsd: s.days.reduce((a, b) => a + b.costUsd, 0),
    });
    return {
      id: s.id, name: s.country?.name ?? s.label ?? "Stop", flag: s.country?.flag ?? "❄", iso3: s.country?.iso3 ?? null, capital: s.country?.capital ?? "", bestTime: s.country?.bestTime ?? "Nov–Mar",
      arrival: s.arrivalDate?.toISOString().slice(0, 10) ?? "", departure: s.departureDate?.toISOString().slice(0, 10) ?? "", notes: s.notes ?? "", completed: s.completed,
      days: s.days.map((d) => ({ id: d.id, city: d.city, date: d.date?.toISOString().slice(0, 10) ?? "", activities: d.activities ?? "", costUsd: d.costUsd })),
      bookings: s.bookings.map((b) => ({ id: b.id, type: b.type, provider: b.provider, reference: b.reference, from: b.fromPlace, to: b.toPlace, departAt: b.departAt?.toISOString() ?? null, costUsd: b.costUsd })),
      stays: s.accommodations.map((a) => ({ id: a.id, name: a.name, address: a.address, checkIn: a.checkIn?.toISOString().slice(0, 10) ?? "", checkOut: a.checkOut?.toISOString().slice(0, 10) ?? "", costUsd: a.costUsd, confirmation: a.confirmation, url: a.url })),
      comments: s.comments.map((cm) => ({ ...cm, createdAt: cm.createdAt.toISOString() })),
      cost: c, overlap: overlap.has(s.id), otherYears: s.country ? (plannedIn[s.country.iso3] ?? []).filter((y) => y !== year) : [],
    };
  });
  const total = stops.reduce((a, s) => a + s.cost.estimate, 0);
  const done = stops.filter((s) => s.completed).length;

  return (
    <div>
      <section className="relative h-[38svh] min-h-[280px] overflow-hidden bg-ocean text-ivory">
        <Photo src={it.imageUrl} alt={it.region} label="" seed={it.region} priority />
        <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 px-5 pb-7 sm:px-8 lg:px-12">
          <Link href="/itinerary" className="mb-3 inline-flex items-center gap-1.5 text-[14px] text-ivory/75 hover:text-gold"><ArrowLeft className="size-4" /> All ten years</Link>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[14px] text-gold">Year {year} · {yearLabel(year)} · {fmtDate(it.startDate, "long")} – {fmtDate(it.endDate, "long")}</p>
              <h1 className="text-[clamp(40px,6vw,72px)]">{it.title}</h1>
              <p className="text-ivory/75">{it.region}</p>
            </div>
            <div className="flex gap-8 text-right">
              <div><div className="num text-[36px] leading-none">{done}/{stops.length}</div><div className="text-[13px] text-ivory/65">stops complete</div></div>
              <div><div className="num text-[36px] leading-none">${Math.round(total / 1000)}K</div><div className="text-[13px] text-ivory/65">estimated for two</div></div>
            </div>
          </div>
          <div className="mt-4 h-1 rounded-full bg-white/15"><div className="h-full rounded-full bg-gold" style={{ width: `${stops.length ? (done / stops.length) * 100 : 0}%` }} /></div>
        </div>
      </section>
      <YearPlanner
        year={year}
        meta={{ title: it.title, summary: it.summary, startDate: it.startDate.toISOString().slice(0, 10), endDate: it.endDate.toISOString().slice(0, 10) }}
        stops={stops}
        myName={user.name}
        countries={countries.map((c) => ({ iso3: c.iso3, name: c.name, flag: c.flag, years: plannedIn[c.iso3] ?? [] }))}
      />
    </div>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }) {
  return { title: `Year ${(await params).year} · Itinerary · The World Is Ours` };
}
