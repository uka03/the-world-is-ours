import Link from "next/link";
import { ArrowRight, ArrowDown, Map as MapIcon } from "lucide-react";
import { db } from "@/lib/server/db";
import { requireWorkspace } from "@/lib/server/auth";
import { getProgress, getVisitMap, getWorkspace, syncAchievements } from "@/lib/server/queries";
import { Photo } from "@/components/ui/photo";
import { Avatar } from "@/components/shell/app-shell";
import { unsplash, YEAR_PLANS } from "@/lib/data/countries";
import { daysBetween, fmtDate, plural, yearLabel } from "@/lib/utils";
import { formatMoney } from "@/lib/domain/money";

export const metadata = { title: "Overview · The World Is Ours" };

export default async function OverviewPage() {
  const { workspaceId } = await requireWorkspace();
  await syncAchievements(workspaceId);
  const [ws, visits, { progress, achievements }, itineraries, experienceCount, bucketTotal, spend, budget, members] = await Promise.all([
    getWorkspace(workspaceId),
    getVisitMap(workspaceId),
    getProgress(workspaceId),
    db.itinerary.findMany({
      where: { workspaceId },
      orderBy: { yearNumber: "asc" },
      include: { stops: { orderBy: { position: "asc" }, select: { completed: true, label: true, arrivalDate: true, departureDate: true, country: { select: { iso3: true, flag: true, name: true } } } } },
    }),
    db.experience.count({ where: { OR: [{ workspaceId: null }, { workspaceId }] } }),
    db.bucketListItem.count({ where: { workspaceId } }),
    db.expense.aggregate({ where: { workspaceId }, _sum: { amountUsdCents: true } }),
    db.budget.findUnique({ where: { workspaceId } }),
    db.user.findMany({ where: { workspaceId }, select: { id: true, name: true, avatarUrl: true, nationality: true, favoriteDestinations: true }, orderBy: { createdAt: "asc" } }),
  ]);

  const today = new Date();
  const toDeparture = daysBetween(today, ws.startDate);
  const totalDays = daysBetween(ws.startDate, ws.endDate) + 1;
  const dayOfJourney = toDeparture > 0 ? 0 : Math.min(totalDays, 1 - toDeparture);
  const planned = Object.values(visits).filter((v) => v.status === "PLANNED").length;
  const earned = achievements.filter((a) => a.earned);
  const nextStop = itineraries.flatMap((i) => i.stops.map((s) => ({ ...s, year: i.yearNumber }))).find((s) => !s.completed && s.departureDate && s.departureDate >= today);

  const stats = [
    { value: "195", label: "Countries", sub: `${progress.countries} visited · ${planned} planned` },
    { value: "6", label: "Continents", sub: `${progress.continents} completed` },
    { value: totalDays.toLocaleString("en-US"), label: "Days", sub: toDeparture > 0 ? `Departure in ${plural(toDeparture, "day")}` : `Day ${dayOfJourney.toLocaleString("en-US")}` },
    { value: `${(Math.floor(experienceCount / 100) * 100).toLocaleString("en-US")}+`, label: "Experiences", sub: `${progress.bucket} lived · ${bucketTotal} on our list` },
  ];

  return (
    <div>
      {/* Hero */}
      <section className="relative isolate flex min-h-[min(92svh,900px)] flex-col justify-end overflow-hidden bg-navy text-ivory">
        <div className="absolute inset-0 -z-10">
          <Photo src={unsplash("photo-1451187580459-43490279c0fa", 2400)} alt="Earth seen from space" label="The world" className="ken-burns opacity-80" priority />
          <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/45 to-navy/10" />
        </div>
        <div className="px-5 pb-10 pt-24 sm:px-8 lg:px-12 lg:pb-14">
          <p className="fade-up text-[14px] font-medium tracking-[0.3em] text-gold">2027 — 2037</p>
          <h1 className="fade-up mt-4 max-w-5xl text-[clamp(48px,9vw,128px)] font-medium uppercase leading-[0.92] tracking-[0.02em]" style={{ animationDelay: "80ms" }}>
            The World<br />Is Ours
          </h1>
          <p className="fade-up mt-5 max-w-xl font-display text-[clamp(22px,2.6vw,30px)] italic text-ivory/85" style={{ animationDelay: "160ms" }}>
            195 Countries. 10 Years. One Lifetime of Memories.
          </p>
          <div className="fade-up mt-8 flex flex-wrap gap-3" style={{ animationDelay: "240ms" }}>
            <a href="#journey" className="btn-gold">Explore Our Journey <ArrowDown className="size-4" /></a>
            <Link href="/map" className="btn-ghost-light"><MapIcon className="size-4" /> View World Map</Link>
          </div>

          <div className="mt-12 grid gap-6 border-t border-white/15 pt-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
            <div className="flex flex-wrap gap-x-10 gap-y-4">
              {members.map((m) => (
                <div key={m.id} className="flex items-center gap-3">
                  <Avatar name={m.name} src={m.avatarUrl} className="size-14 ring-2 ring-gold/70" />
                  <div>
                    <div className="font-display text-2xl leading-none">{m.name}</div>
                    <div className="mt-1 text-[13px] text-ivory/60">{[m.nationality, m.favoriteDestinations && `loves ${m.favoriteDestinations.split(",")[0]}`].filter(Boolean).join(" · ")}</div>
                  </div>
                </div>
              ))}
              {members.length < 2 ? (
                <Link href="/settings" className="flex items-center gap-3 text-ivory/70 hover:text-gold">
                  <span className="grid size-14 place-items-center rounded-full border border-dashed border-white/40 font-display text-2xl">+</span>
                  Invite your partner
                </Link>
              ) : null}
            </div>
            <div className="text-[14px] text-ivory/70 sm:text-right">
              Departure <span className="text-ivory">{fmtDate(ws.startDate, "long")}</span>
              <br />Homecoming <span className="text-ivory">{fmtDate(ws.endDate, "long")}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Statistics */}
      <section className="grid grid-cols-2 border-b border-sand bg-ivory lg:grid-cols-4">
        {stats.map((s, i) => (
          <div key={s.label} className={`px-5 py-9 sm:px-8 lg:px-12 ${i % 2 ? "border-l" : ""} ${i > 1 ? "border-t lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""} border-sand`}>
            <div className="num text-[clamp(48px,6vw,84px)] leading-none text-navy">{s.value}</div>
            <div className="mt-2 text-[15px] font-semibold">{s.label}</div>
            <div className="mt-1 text-[13px] text-muted">{s.sub}</div>
          </div>
        ))}
      </section>

      {/* Now / next */}
      <section className="grid gap-px bg-sand sm:grid-cols-3">
        <Link href="/itinerary" className="group bg-white px-5 py-6 transition hover:bg-ivory sm:px-8 lg:px-12">
          <p className="eyebrow">Next stop</p>
          <p className="mt-1 font-display text-[28px] leading-tight">{nextStop ? `${nextStop.country?.flag ?? "❄"} ${nextStop.country?.name ?? nextStop.label}` : "Plan a stop"}</p>
          <p className="text-[14px] text-muted">{nextStop?.arrivalDate ? `${fmtDate(nextStop.arrivalDate, "long")} · Year ${nextStop.year}` : "Add dates in the itinerary"}</p>
        </Link>
        <Link href="/budget" className="bg-white px-5 py-6 transition hover:bg-ivory sm:px-8">
          <p className="eyebrow">Spent so far</p>
          <p className="mt-1 num text-[34px] leading-tight">{formatMoney(spend._sum.amountUsdCents ?? 0)}</p>
          <p className="text-[14px] text-muted">of a {budget ? formatMoney(Number(budget.targetCents), "USD", { compact: true }) : "$800K"} plan for two</p>
        </Link>
        <Link href="/achievements" className="bg-white px-5 py-6 transition hover:bg-ivory sm:px-8 lg:pr-12">
          <p className="eyebrow">Achievements</p>
          <p className="mt-1 num text-[34px] leading-tight">{earned.length}<span className="text-muted"> / {achievements.length}</span></p>
          <p className="truncate text-[14px] text-muted">Latest: {earned.at(-1)?.title ?? "First Country awaits"}</p>
        </Link>
      </section>

      {/* Timeline */}
      <section id="journey" className="scroll-mt-16 px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <p className="eyebrow">Ten chapters</p>
            <h2 className="mt-2 text-[clamp(38px,5vw,64px)]">Our Journey Through the Years</h2>
          </div>
          <Link href="/itinerary" className="btn-ghost self-start lg:self-auto">Open the planner <ArrowRight className="size-4" /></Link>
        </div>

        <ol className="mt-10 grid gap-x-8 gap-y-14 md:grid-cols-2">
          {itineraries.map((it) => {
            const plan = YEAR_PLANS.find((p) => p.year === it.yearNumber)!;
            const countries = it.stops.filter((s) => s.country);
            const visitedIn = countries.filter((s) => visits[s.country!.iso3]?.status === "VISITED").length;
            const done = it.stops.filter((s) => s.completed).length;
            const pct = it.stops.length ? Math.round(((done + visitedIn) / (it.stops.length * 2)) * 100) : 0;
            const months = Math.round(daysBetween(it.startDate, it.endDate) / 30.4);
            return (
              <li key={it.id} className={`group ${it.yearNumber % 2 === 0 ? "md:mt-20" : ""}`}>
                <Link href={`/itinerary/${it.yearNumber}`} className="block">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-[6px] bg-ocean">
                    <Photo src={it.imageUrl} alt={it.region} label={it.region} seed={it.region} className="transition duration-700 group-hover:scale-[1.04]" />
                    <div className="absolute inset-0 bg-gradient-to-t from-navy/85 via-navy/10 to-transparent" />
                    <div className="absolute left-5 top-4 num text-[clamp(72px,9vw,120px)] leading-none text-ivory/90">{String(it.yearNumber).padStart(2, "0")}</div>
                    <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-3 text-ivory">
                      <div>
                        <p className="text-[13px] text-gold">Year {it.yearNumber} · {yearLabel(it.yearNumber)}</p>
                        <p className="font-display text-[26px] leading-tight">{it.region}</p>
                      </div>
                    </div>
                  </div>
                </Link>
                <div className="mt-5 grid gap-4">
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="text-[30px]">{it.title}</h3>
                    <span className="shrink-0 whitespace-nowrap text-[14px] text-muted">≈ {months} months</span>
                  </div>
                  <p className="text-muted">{it.summary}</p>
                  <div className="flex flex-wrap items-center gap-1 text-[20px] leading-none" aria-label={`${countries.length} countries`}>
                    {countries.slice(0, 16).map((s) => <span key={s.country!.iso3} title={s.country!.name}>{s.country!.flag}</span>)}
                    {countries.length > 16 ? <span className="ml-1 text-[13px] text-muted">+{countries.length - 16}</span> : null}
                    <span className="ml-2 text-[13px] text-muted">{plural(countries.length, "country", "countries")}{it.stops.length > countries.length ? ` + ${it.stops.length - countries.length} special` : ""}</span>
                  </div>
                  <ul className="grid grid-cols-2 gap-x-4 gap-y-1 text-[14px]">
                    {plan.highlights.map((h) => (
                      <li key={h} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-gold" />{h}</li>
                    ))}
                  </ul>
                  <div>
                    <div className="mb-1.5 flex justify-between text-[13px] text-muted">
                      <span>{done} of {it.stops.length} stops complete · {visitedIn} countries already visited</span>
                      <span className="tabular-nums">{pct}%</span>
                    </div>
                    <div className="h-1 overflow-hidden rounded-full bg-sand"><div className="h-full rounded-full bg-gold" style={{ width: `${Math.max(pct, 1)}%` }} /></div>
                  </div>
                  <Link href={`/itinerary/${it.yearNumber}`} className="btn-ghost justify-self-start">View itinerary <ArrowRight className="size-4" /></Link>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="bg-navy px-5 py-16 text-ivory sm:px-8 lg:px-12">
        <p className="max-w-3xl font-display text-[clamp(28px,3.6vw,44px)] leading-[1.15]">
          We are not just visiting countries. We are collecting experiences, cultures, stories and memories <span className="italic text-gold">together.</span>
        </p>
      </section>
    </div>
  );
}
