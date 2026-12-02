"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronUp, ChevronDown, GripVertical, Trash2, Plus, Plane, Train, Bus, Ship, Car, MapPin, BedDouble, Wand2, CheckCircle2, Circle, AlertTriangle, Settings2 } from "lucide-react";
import { ActionForm, Field, Submit } from "@/components/ui/form";
import { Dialog } from "@/components/ui/dialog";
import { Comments, type CommentView } from "@/components/social/comments";
import { addAccommodation, addBooking, addDay, addStop, autoSchedule, moveStopToYear, removeAccommodation, removeBooking, removeDay, removeStop, reorderStop, setStopCompleted, updateItinerary, updateStop } from "@/app/actions/itinerary";
import { cn, fmtDate } from "@/lib/utils";

export type StopView = {
  id: string; name: string; flag: string; iso3: string | null; capital: string; bestTime: string; arrival: string; departure: string; notes: string; completed: boolean;
  days: { id: string; city: string; date: string; activities: string; costUsd: number }[];
  bookings: { id: string; type: string; provider: string; reference: string | null; from: string; to: string; departAt: string | null; costUsd: number }[];
  stays: { id: string; name: string; address: string | null; checkIn: string; checkOut: string; costUsd: number; confirmation: string | null; url: string | null }[];
  comments: CommentView[];
  cost: { days: number; baseline: number; booked: number; estimate: number };
  overlap: boolean; otherYears: number[];
};

const TRANSPORT_ICON = { FLIGHT: Plane, TRAIN: Train, BUS: Bus, FERRY: Ship, CAR: Car, OTHER: MapPin } as const;
const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export function YearPlanner({ year, meta, stops, countries, myName }: { year: number; meta: { title: string; summary: string; startDate: string; endDate: string }; stops: StopView[]; countries: { iso3: string; name: string; flag: string; years: number[] }[]; myName: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const run = (fn: () => Promise<unknown>) => start(async () => { await fn(); router.refresh(); });

  return (
    <div className="grid gap-10 px-5 py-8 sm:px-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:px-12">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[32px]">Route</h2>
          <div className="flex flex-wrap gap-2">
            <button disabled={pending} onClick={() => { if (confirm("Spread all stops evenly across this year's dates? Existing dates will be replaced.")) run(() => autoSchedule(year)); }} className="btn-ghost"><Wand2 className="size-4" /> Auto-schedule</button>
            <button onClick={() => setEditing(true)} className="btn-ghost"><Settings2 className="size-4" /> Year details</button>
          </div>
        </div>
        <p className="mt-1 text-[14px] text-muted">Drag stops or use the arrows to reorder. Tap a stop to add cities, transport and stays.</p>

        <ol className="mt-5 space-y-2">
          {stops.map((s, i) => (
            <li key={s.id} id={`stop-${s.id}`} draggable onDragStart={() => setDragId(s.id)} onDragOver={(e) => e.preventDefault()}
              onDrop={() => { if (dragId && dragId !== s.id) run(() => reorderStop(dragId, i)); setDragId(null); }}
              className={cn("scroll-mt-24 rounded-[6px] border bg-white transition", dragId === s.id ? "opacity-40" : "", open === s.id ? "border-gold" : "border-sand")}>
              <div className="grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-3 px-3 py-3">
                <GripVertical className="size-4 cursor-grab text-muted" aria-hidden />
                <button aria-label={s.completed ? "Mark not complete" : "Mark complete"} onClick={() => run(() => setStopCompleted(s.id, !s.completed))}>
                  {s.completed ? <CheckCircle2 className="size-6 text-gold-deep" strokeWidth={1.7} /> : <Circle className="size-6 text-sand" strokeWidth={1.7} />}
                </button>
                <button onClick={() => setOpen(open === s.id ? null : s.id)} className="min-w-0 text-left">
                  <span className="flex items-center gap-2">
                    <span className="text-[22px] leading-none">{s.flag}</span>
                    <span className={cn("truncate font-display text-[22px] leading-tight", s.completed && "text-muted line-through decoration-gold/60")}>{s.name}</span>
                    {s.otherYears.length ? <span className="shrink-0 rounded-full bg-[#fbf3e9] px-2 py-0.5 text-[11px] font-semibold text-[#9a5a14]">Also Y{s.otherYears.join(", ")}</span> : null}
                  </span>
                  <span className="block truncate text-[13px] text-muted">
                    {s.arrival ? `${fmtDate(s.arrival)} – ${fmtDate(s.departure)} · ${s.cost.days} days` : "No dates yet"} · ≈ {usd(s.cost.estimate)}
                    {s.days.length ? ` · ${s.days.map((d) => d.city).join(", ")}` : ""}
                  </span>
                  {s.overlap ? <span className="mt-0.5 flex items-center gap-1 text-[12px] text-[#9a5a14]"><AlertTriangle className="size-3.5" /> Overlaps the previous stop</span> : null}
                </button>
                <div className="flex items-center">
                  <button disabled={i === 0 || pending} onClick={() => run(() => reorderStop(s.id, i - 1))} className="grid size-9 place-items-center rounded-full text-muted hover:bg-ivory disabled:opacity-30" aria-label="Move up"><ChevronUp className="size-4" /></button>
                  <button disabled={i === stops.length - 1 || pending} onClick={() => run(() => reorderStop(s.id, i + 1))} className="grid size-9 place-items-center rounded-full text-muted hover:bg-ivory disabled:opacity-30" aria-label="Move down"><ChevronDown className="size-4" /></button>
                </div>
              </div>

              {open === s.id ? (
                <div className="space-y-8 border-t border-sand px-4 py-5 sm:px-6">
                  <ActionForm action={updateStop} onSuccess={() => router.refresh()} className="grid gap-3 sm:grid-cols-[1fr_1fr_2fr_auto] sm:items-end">
                    <input type="hidden" name="id" value={s.id} />
                    <Field label="Arrival" name={`a-${s.id}`}><input id={`a-${s.id}`} type="date" name="arrivalDate" defaultValue={s.arrival} className="field" /></Field>
                    <Field label="Departure" name={`d-${s.id}`}><input id={`d-${s.id}`} type="date" name="departureDate" defaultValue={s.departure} className="field" /></Field>
                    <Field label="Notes" name={`n-${s.id}`}><input id={`n-${s.id}`} name="notes" defaultValue={s.notes} className="field" placeholder={`Best time: ${s.bestTime}`} /></Field>
                    <Submit variant="navy">Save</Submit>
                  </ActionForm>

                  <dl className="grid grid-cols-3 gap-3 rounded-[4px] bg-ivory p-3 text-[13px]">
                    <div><dt className="text-muted">Daily-budget baseline</dt><dd className="num text-[20px]">{usd(s.cost.baseline)}</dd></div>
                    <div><dt className="text-muted">Booked so far</dt><dd className="num text-[20px]">{usd(s.cost.booked)}</dd></div>
                    <div><dt className="text-muted">Estimate</dt><dd className="num text-[20px]">{usd(s.cost.estimate)}</dd></div>
                  </dl>

                  <SubList title="Cities & activities" icon={<MapPin className="size-4" />} items={s.days.map((d) => ({ id: d.id, main: `${d.city}${d.date ? ` · ${fmtDate(d.date)}` : ""}`, sub: d.activities, cost: d.costUsd }))} onRemove={(id) => run(() => removeDay(id))}>
                    <ActionForm action={addDay} resetOnSuccess onSuccess={() => router.refresh()} className="grid gap-2 sm:grid-cols-[1.2fr_1fr_2fr_0.8fr_auto] sm:items-end">
                      <input type="hidden" name="stopId" value={s.id} />
                      <Field label="City or place" name={`c-${s.id}`}><input id={`c-${s.id}`} name="city" required className="field" placeholder={s.capital || "City"} /></Field>
                      <Field label="Date" name={`cd-${s.id}`}><input id={`cd-${s.id}`} type="date" name="date" className="field" /></Field>
                      <Field label="Activities" name={`ca-${s.id}`}><input id={`ca-${s.id}`} name="activities" className="field" /></Field>
                      <Field label="Cost $" name={`cc-${s.id}`}><input id={`cc-${s.id}`} name="costUsd" type="number" min={0} defaultValue={0} className="field" /></Field>
                      <Submit variant="ghost"><Plus className="size-4" /> Add</Submit>
                    </ActionForm>
                  </SubList>

                  <SubList title="Transportation" icon={<Plane className="size-4" />} items={s.bookings.map((b) => { const Icon = TRANSPORT_ICON[b.type as keyof typeof TRANSPORT_ICON] ?? MapPin; return { id: b.id, main: <span className="inline-flex items-center gap-1.5"><Icon className="size-3.5" /> {b.from} → {b.to}</span>, sub: `${b.provider}${b.reference ? ` · ${b.reference}` : ""}${b.departAt ? ` · ${new Date(b.departAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}` : ""}`, cost: b.costUsd }; })} onRemove={(id) => run(() => removeBooking(id))}>
                    <ActionForm action={addBooking} resetOnSuccess onSuccess={() => router.refresh()} className="grid gap-2 sm:grid-cols-3">
                      <input type="hidden" name="stopId" value={s.id} />
                      <Field label="Type" name={`bt-${s.id}`}><select id={`bt-${s.id}`} name="type" className="field">{Object.keys(TRANSPORT_ICON).map((t) => <option key={t} value={t}>{t[0] + t.slice(1).toLowerCase()}</option>)}</select></Field>
                      <Field label="Provider" name={`bp-${s.id}`}><input id={`bp-${s.id}`} name="provider" required className="field" placeholder="Airline, rail, ferry" /></Field>
                      <Field label="Reference" name={`br-${s.id}`}><input id={`br-${s.id}`} name="reference" className="field" /></Field>
                      <Field label="From" name={`bf-${s.id}`}><input id={`bf-${s.id}`} name="fromPlace" required className="field" /></Field>
                      <Field label="To" name={`bto-${s.id}`}><input id={`bto-${s.id}`} name="toPlace" required className="field" /></Field>
                      <Field label="Departs" name={`bd-${s.id}`}><input id={`bd-${s.id}`} type="datetime-local" name="departAt" className="field" /></Field>
                      <Field label="Cost $" name={`bc-${s.id}`}><input id={`bc-${s.id}`} name="costUsd" type="number" min={0} defaultValue={0} className="field" /></Field>
                      <div className="flex items-end sm:col-span-2"><Submit variant="ghost"><Plus className="size-4" /> Add transport</Submit></div>
                    </ActionForm>
                  </SubList>

                  <SubList title="Accommodation" icon={<BedDouble className="size-4" />} items={s.stays.map((a) => ({ id: a.id, main: a.url ? <a href={a.url} target="_blank" rel="noreferrer" className="underline decoration-gold underline-offset-4">{a.name}</a> : a.name, sub: [a.checkIn && `${fmtDate(a.checkIn)} – ${fmtDate(a.checkOut)}`, a.address, a.confirmation && `Conf. ${a.confirmation}`].filter(Boolean).join(" · "), cost: a.costUsd }))} onRemove={(id) => run(() => removeAccommodation(id))}>
                    <ActionForm action={addAccommodation} resetOnSuccess onSuccess={() => router.refresh()} className="grid gap-2 sm:grid-cols-3">
                      <input type="hidden" name="stopId" value={s.id} />
                      <Field label="Name" name={`an-${s.id}`}><input id={`an-${s.id}`} name="name" required className="field" /></Field>
                      <Field label="Check-in" name={`ai-${s.id}`}><input id={`ai-${s.id}`} type="date" name="checkIn" className="field" /></Field>
                      <Field label="Check-out" name={`ao-${s.id}`}><input id={`ao-${s.id}`} type="date" name="checkOut" className="field" /></Field>
                      <Field label="Address" name={`aa-${s.id}`}><input id={`aa-${s.id}`} name="address" className="field" /></Field>
                      <Field label="Confirmation" name={`ac-${s.id}`}><input id={`ac-${s.id}`} name="confirmation" className="field" /></Field>
                      <Field label="Total cost $" name={`ap-${s.id}`}><input id={`ap-${s.id}`} name="costUsd" type="number" min={0} defaultValue={0} className="field" /></Field>
                      <Field label="Link" name={`au-${s.id}`}><input id={`au-${s.id}`} name="url" type="url" className="field" /></Field>
                      <div className="flex items-end sm:col-span-2"><Submit variant="ghost"><Plus className="size-4" /> Add stay</Submit></div>
                    </ActionForm>
                  </SubList>

                  <div>
                    <h4 className="mb-3 text-[18px] font-display">Discussion</h4>
                    <Comments kind="stop" id={s.id} comments={s.comments} myName={myName} />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-sand pt-4">
                    <label htmlFor={`mv-${s.id}`} className="text-[13px] text-muted">Move to</label>
                    <select id={`mv-${s.id}`} defaultValue="" onChange={(e) => { const y = Number(e.target.value); if (y) run(() => moveStopToYear(s.id, y)); }} className="field w-auto">
                      <option value="">another year…</option>
                      {Array.from({ length: 10 }, (_, k) => k + 1).filter((y) => y !== year).map((y) => <option key={y} value={y}>Year {y}</option>)}
                    </select>
                    <button onClick={() => { if (confirm(`Remove ${s.name} from Year ${year}?`)) run(() => removeStop(s.id)); }} className="btn-ghost ml-auto text-[#8a3b22]"><Trash2 className="size-4" /> Remove stop</button>
                  </div>
                </div>
              ) : null}
            </li>
          ))}
        </ol>
      </div>

      <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
        <div className="panel p-5">
          <h3 className="text-[24px]">Add a stop</h3>
          <ActionForm action={addStop} resetOnSuccess onSuccess={() => router.refresh()} className="mt-3 space-y-3">
            <input type="hidden" name="year" value={year} />
            <Field label="Country" name="add-iso3">
              <select id="add-iso3" name="iso3" className="field" defaultValue="">
                <option value="">Choose a country</option>
                {countries.map((c) => <option key={c.iso3} value={c.iso3}>{c.flag} {c.name}{c.years.length ? ` (Year ${c.years.join(", ")})` : " (unplanned)"}</option>)}
              </select>
            </Field>
            <Field label="…or a special stop" name="add-label"><input id="add-label" name="label" className="field" placeholder="Antarctic expedition" /></Field>
            <Submit className="w-full"><Plus className="size-4" /> Add to Year {year}</Submit>
          </ActionForm>
          <p className="mt-3 text-[13px] text-muted">Adding a country already planned in another year shows up in the coverage check as a duplicate.</p>
        </div>
        <div className="panel p-5">
          <h3 className="text-[24px]">This year</h3>
          <p className="mt-2 text-[14px] text-muted">{meta.summary}</p>
          <p className="mt-3 text-[14px]">{fmtDate(meta.startDate, "long")} – {fmtDate(meta.endDate, "long")}</p>
        </div>
      </aside>

      <Dialog open={editing} onOpenChange={setEditing} title={`Year ${year} details`}>
        <ActionForm action={updateItinerary} onSuccess={() => { setEditing(false); router.refresh(); }} className="space-y-4">
          <input type="hidden" name="year" value={year} />
          <Field label="Title" name="title"><input id="title" name="title" defaultValue={meta.title} className="field" required /></Field>
          <Field label="Summary" name="summary"><textarea id="summary" name="summary" defaultValue={meta.summary} rows={3} className="field" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Starts" name="startDate"><input id="startDate" type="date" name="startDate" defaultValue={meta.startDate} className="field" required /></Field>
            <Field label="Ends" name="endDate"><input id="endDate" type="date" name="endDate" defaultValue={meta.endDate} className="field" required /></Field>
          </div>
          <Submit>Save</Submit>
        </ActionForm>
      </Dialog>
    </div>
  );
}

function SubList({ title, icon, items, onRemove, children }: { title: string; icon: React.ReactNode; items: { id: string; main: React.ReactNode; sub?: string | null; cost: number }[]; onRemove: (id: string) => void; children: React.ReactNode }) {
  const [adding, setAdding] = useState(false);
  return (
    <div>
      <div className="flex items-center justify-between">
        <h4 className="flex items-center gap-2 font-display text-[18px]">{icon} {title}</h4>
        <button onClick={() => setAdding((v) => !v)} className="text-[13px] font-semibold text-gold-deep">{adding ? "Close" : "+ Add"}</button>
      </div>
      {items.length ? (
        <ul className="mt-2 divide-y divide-sand rounded-[4px] border border-sand">
          {items.map((it) => (
            <li key={it.id} className="group flex items-center gap-3 px-3 py-2.5 text-[14px]">
              <div className="min-w-0 flex-1"><div className="truncate">{it.main}</div>{it.sub ? <div className="truncate text-[13px] text-muted">{it.sub}</div> : null}</div>
              {it.cost ? <span className="shrink-0 tabular-nums">{usd(it.cost)}</span> : null}
              <button onClick={() => onRemove(it.id)} aria-label="Remove" className="text-muted opacity-60 hover:text-ink group-hover:opacity-100"><Trash2 className="size-3.5" /></button>
            </li>
          ))}
        </ul>
      ) : <p className="mt-1 text-[13px] text-muted">Nothing yet.</p>}
      {adding ? <div className="mt-3">{children}</div> : null}
    </div>
  );
}
