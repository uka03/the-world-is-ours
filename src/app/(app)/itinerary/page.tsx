import Link from "next/link";
import { ArrowRight, CalendarDays, GanttChart, AlertTriangle, CheckCircle2 } from "lucide-react";
import { requireWorkspace } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { PageHeader, Section } from "@/components/shell/page-header";
import { validateCoverage } from "@/lib/domain/coverage";
import { stopCost } from "@/lib/domain/itinerary";
import { QuickAdd } from "./quick-add";
import { cn, fmtDate, yearLabel } from "@/lib/utils";

export const metadata = { title: "Itinerary · The World Is Ours" };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default async function ItineraryPage({ searchParams }: { searchParams: Promise<{ view?: string; month?: string }> }) {
  const { workspaceId } = await requireWorkspace();
  const sp = await searchParams;
  const view = sp.view === "calendar" ? "calendar" : "timeline";
  const [itineraries, countries] = await Promise.all([
    db.itinerary.findMany({
      where: { workspaceId },
      orderBy: { yearNumber: "asc" },
      include: {
        stops: {
          orderBy: { position: "asc" },
          include: {
            country: { select: { iso3: true, name: true, flag: true, dailyBudgetUsd: true, continent: { select: { code: true } } } },
            bookings: { select: { costUsd: true, type: true, provider: true, fromPlace: true, toPlace: true, departAt: true } },
            accommodations: { select: { costUsd: true } },
            days: { select: { costUsd: true } },
          },
        },
      },
    }),
    db.country.findMany({ select: { iso3: true, name: true, flag: true, defaultYear: true }, orderBy: { name: "asc" } }),
  ]);

  const coverage = validateCoverage(countries.map((c) => c.iso3), itineraries.flatMap((it) => it.stops.filter((s) => s.country).map((s) => ({ iso3: s.country!.iso3, year: it.yearNumber }))));
  const nameOf = Object.fromEntries(countries.map((c) => [c.iso3, `${c.flag} ${c.name}`]));
  const defaultYear = Object.fromEntries(countries.map((c) => [c.iso3, c.defaultYear]));

  const years = itineraries.map((it) => {
    const costs = it.stops.map((s) => stopCost({
      arrival: s.arrivalDate, departure: s.departureDate, dailyBudgetUsd: s.country?.dailyBudgetUsd ?? 600,
      bookingsUsd: s.bookings.reduce((a, b) => a + b.costUsd, 0), staysUsd: s.accommodations.reduce((a, b) => a + b.costUsd, 0), activitiesUsd: s.days.reduce((a, b) => a + b.costUsd, 0),
    }));
    return {
      it,
      estimate: costs.reduce((a, c) => a + c.estimate, 0),
      booked: costs.reduce((a, c) => a + c.booked, 0),
      done: it.stops.filter((s) => s.completed).length,
      dated: it.stops.filter((s) => s.arrivalDate && s.departureDate).length,
    };
  });
  const grand = years.reduce((a, y) => a + y.estimate, 0);
  const allDone = years.reduce((a, y) => a + y.done, 0);
  const allStops = years.reduce((a, y) => a + y.it.stops.length, 0);

  // calendar month
  const firstStart = itineraries[0]?.startDate ?? new Date(Date.UTC(2027, 2, 1));
  const [my, mm] = (sp.month ?? `${firstStart.getUTCFullYear()}-${firstStart.getUTCMonth() + 1}`).split("-").map(Number);
  const monthStart = new Date(Date.UTC(my, mm - 1, 1));
  const monthEnd = new Date(Date.UTC(my, mm, 0));
  const prev = new Date(Date.UTC(my, mm - 2, 1));
  const next = new Date(Date.UTC(my, mm, 1));
  const stopsFlat = itineraries.flatMap((it) => it.stops.map((s) => ({ ...s, year: it.yearNumber })));
  const lead = (monthStart.getUTCDay() + 6) % 7;
  const cells = Array.from({ length: Math.ceil((lead + monthEnd.getUTCDate()) / 7) * 7 }, (_, i) => {
    const day = i - lead + 1;
    if (day < 1 || day > monthEnd.getUTCDate()) return null;
    const d = new Date(Date.UTC(my, mm - 1, day));
    return {
      day,
      stops: stopsFlat.filter((s) => s.arrivalDate && s.departureDate && s.arrivalDate <= d && s.departureDate >= d),
      moves: stopsFlat.flatMap((s) => s.bookings.filter((b) => b.departAt && b.departAt.toISOString().slice(0, 10) === d.toISOString().slice(0, 10))),
    };
  });

  return (
    <>
      <PageHeader eyebrow="2027 — 2037" title="The 10-Year Itinerary" intro={`${allStops} stops across ten chapters. ${allDone} complete. Estimated ${grand.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })} for two at today's daily budgets.`}>
        <div className="flex rounded-[4px] border border-sand bg-white p-1">
          <Link href="/itinerary?view=timeline" className={cn("flex items-center gap-1.5 rounded-[3px] px-3 py-2 text-[13px] font-semibold", view === "timeline" ? "bg-navy text-ivory" : "text-muted")}><GanttChart className="size-4" /> Timeline</Link>
          <Link href="/itinerary?view=calendar" className={cn("flex items-center gap-1.5 rounded-[3px] px-3 py-2 text-[13px] font-semibold", view === "calendar" ? "bg-navy text-ivory" : "text-muted")}><CalendarDays className="size-4" /> Calendar</Link>
        </div>
      </PageHeader>

      {/* Coverage validator */}
      <Section>
        <div className={cn("rounded-[6px] border p-5", coverage.isComplete ? "border-[#cfd9d1] bg-[#f0f4f0]" : "border-[#ecd3b8] bg-[#fbf3e9]")}>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
            <div className="flex items-center gap-2 font-semibold">
              {coverage.isComplete ? <CheckCircle2 className="size-5 text-sage" /> : <AlertTriangle className="size-5 text-[#b86e1d]" />}
              Country coverage
            </div>
            <div className="text-[14px]"><span className="num text-[24px]">{coverage.coveredOnce}</span> <span className="text-muted">of {coverage.total} planned exactly once</span></div>
            <div className="text-[14px]"><span className="num text-[24px]">{coverage.missing.length}</span> <span className="text-muted">missing</span></div>
            <div className="text-[14px]"><span className="num text-[24px]">{coverage.duplicates.length}</span> <span className="text-muted">in more than one year</span></div>
          </div>
          {coverage.isComplete ? <p className="mt-2 text-[14px] text-muted">Every one of the 195 countries appears in exactly one year. Revisits can be added as extra stops in Year 10.</p> : null}
          {coverage.missing.length ? (
            <div className="mt-4">
              <p className="text-[14px] font-semibold">Not in any year</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {coverage.missing.map((iso) => <li key={iso}><QuickAdd iso3={iso} label={nameOf[iso]} suggested={defaultYear[iso]} /></li>)}
              </ul>
            </div>
          ) : null}
          {coverage.duplicates.length ? (
            <div className="mt-4">
              <p className="text-[14px] font-semibold">Planned more than once</p>
              <ul className="mt-2 flex flex-wrap gap-2 text-[14px]">
                {coverage.duplicates.map((d) => (
                  <li key={d.iso3} className="chip">{nameOf[d.iso3]} <span className="text-muted">Years {d.years.map((y) => <Link key={y} className="underline" href={`/itinerary/${y}`}>{y}</Link>).reduce<React.ReactNode[]>((a, l, i) => (i ? [...a, ", ", l] : [l]), [])}</span></li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </Section>

      {view === "timeline" ? (
        <Section className="py-10">
          <h2 className="text-[32px]">Chronological timeline</h2>
          <p className="mt-1 text-[14px] text-muted">Each band is one year at true scale; each block is a stop, sized by days. Gold blocks are complete.</p>
          <ol className="mt-6 space-y-6">
            {years.map(({ it, estimate, done, dated }) => {
              const span = it.endDate.getTime() - it.startDate.getTime() + 864e5;
              return (
                <li key={it.id} className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-[220px_minmax(0,1fr)_150px] lg:items-center">
                  <Link href={`/itinerary/${it.yearNumber}`} className="group">
                    <div className="flex items-baseline gap-3">
                      <span className="num text-[40px] leading-none text-gold-deep">{String(it.yearNumber).padStart(2, "0")}</span>
                      <span className="min-w-0">
                        <span className="block truncate font-display text-[20px] leading-tight group-hover:text-gold-deep">{it.title}</span>
                        <span className="block truncate text-[13px] text-muted">{yearLabel(it.yearNumber)} · {it.region}</span>
                      </span>
                    </div>
                  </Link>
                  <div>
                    <div className="relative h-11 overflow-hidden rounded-[4px] bg-sand/60">
                      {it.stops.filter((s) => s.arrivalDate && s.departureDate).map((s, i) => {
                        const left = ((s.arrivalDate!.getTime() - it.startDate.getTime()) / span) * 100;
                        const width = ((s.departureDate!.getTime() - s.arrivalDate!.getTime() + 864e5) / span) * 100;
                        return (
                          <Link key={s.id} href={`/itinerary/${it.yearNumber}#stop-${s.id}`} title={`${s.country?.name ?? s.label}: ${fmtDate(s.arrivalDate)} – ${fmtDate(s.departureDate)}`}
                            className={cn("absolute inset-y-0 flex items-center justify-center overflow-hidden border-r border-ivory text-[15px] transition hover:brightness-125", s.completed ? "bg-gold" : i % 2 ? "bg-ocean" : "bg-navy")}
                            style={{ left: `${Math.max(0, left)}%`, width: `${Math.max(0.4, width)}%` }}>
                            {width > 2.2 ? <span>{s.country?.flag ?? "❄"}</span> : null}
                          </Link>
                        );
                      })}
                    </div>
                    <div className="mt-1 flex justify-between text-[11px] text-muted">
                      {Array.from({ length: 12 }, (_, k) => <span key={k} className={k % 2 ? "hidden sm:inline" : ""}>{MONTHS[(it.startDate.getUTCMonth() + k) % 12]}</span>)}
                    </div>
                  </div>
                  <div className="flex justify-between gap-3 text-[13px] lg:block lg:text-right">
                    <div className="num text-[20px] leading-none">{estimate.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })}</div>
                    <div className="text-muted">{done}/{it.stops.length} done{dated < it.stops.length ? ` · ${it.stops.length - dated} undated` : ""}</div>
                  </div>
                </li>
              );
            })}
          </ol>
        </Section>
      ) : (
        <Section className="py-10">
          <div className="flex items-center justify-between">
            <h2 className="text-[32px]">{MONTHS[mm - 1]} {my}</h2>
            <div className="flex gap-2">
              <Link className="btn-ghost" href={`/itinerary?view=calendar&month=${prev.getUTCFullYear()}-${prev.getUTCMonth() + 1}`}>← {MONTHS[prev.getUTCMonth()]}</Link>
              <Link className="btn-ghost" href={`/itinerary?view=calendar&month=${next.getUTCFullYear()}-${next.getUTCMonth() + 1}`}>{MONTHS[next.getUTCMonth()]} →</Link>
            </div>
          </div>
          <div className="mt-4 overflow-x-auto">
            <div className="grid min-w-[640px] grid-cols-7 border-l border-t border-sand">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="border-b border-r border-sand bg-white px-2 py-2 text-[12px] font-semibold text-muted">{d}</div>)}
              {cells.map((c, i) => (
                <div key={i} className={cn("min-h-[104px] border-b border-r border-sand p-1.5", c ? "bg-white" : "bg-ivory")}>
                  {c ? (
                    <>
                      <div className="text-[12px] text-muted">{c.day}</div>
                      <div className="mt-1 space-y-1">
                        {c.stops.map((s) => (
                          <Link key={s.id} href={`/itinerary/${s.year}#stop-${s.id}`} className={cn("block truncate rounded-[3px] px-1.5 py-0.5 text-[12px]", s.completed ? "bg-gold text-navy" : "bg-navy text-ivory")}>
                            {s.country?.flag ?? "❄"} {s.country?.name ?? s.label}
                          </Link>
                        ))}
                        {c.moves.map((b, k) => <div key={k} className="truncate rounded-[3px] border border-sand px-1.5 py-0.5 text-[11px] text-muted">✈ {b.fromPlace.split(" (")[0]} → {b.toPlace.split(" (")[0]}</div>)}
                      </div>
                    </>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </Section>
      )}

      <Section className="pb-16">
        <h2 className="text-[32px]">Plan by year</h2>
        <ul className="mt-4 grid gap-px overflow-hidden rounded-[6px] border border-sand bg-sand sm:grid-cols-2 xl:grid-cols-5">
          {years.map(({ it, estimate, done }) => (
            <li key={it.id}>
              <Link href={`/itinerary/${it.yearNumber}`} className="flex h-full flex-col bg-white p-4 transition hover:bg-ivory">
                <span className="text-[13px] text-gold-deep">Year {it.yearNumber} · {fmtDate(it.startDate, "month")}</span>
                <span className="mt-1 font-display text-[20px] leading-tight">{it.region}</span>
                <span className="mt-auto pt-3 text-[13px] text-muted">{it.stops.length} stops · {done} done · ≈ ${Math.round(estimate / 1000)}K <ArrowRight className="inline size-3.5" /></span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
