"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/server/db";
import { requireWorkspace } from "@/lib/server/auth";
import { fail, ok, type ActionResult } from "@/lib/action-result";

const date = z.union([z.literal(""), z.string().date()]).optional().transform((v) => (v ? new Date(`${v}T00:00:00Z`) : null));

function refresh() {
  revalidatePath("/itinerary", "layout");
  revalidatePath("/overview");
}

async function ownStop(workspaceId: string, stopId: string) {
  const s = await db.itineraryStop.findFirst({ where: { id: stopId, itinerary: { workspaceId } }, select: { id: true, itineraryId: true, position: true } });
  if (!s) throw new Error("Stop not found");
  return s;
}

async function ownItinerary(workspaceId: string, year: number) {
  const it = await db.itinerary.findUnique({ where: { workspaceId_yearNumber: { workspaceId, yearNumber: year } } });
  if (!it) throw new Error("Year not found");
  return it;
}

export async function addStop(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { workspaceId } = await requireWorkspace();
  const p = z.object({ year: z.coerce.number().int().min(1).max(10), iso3: z.string().optional(), label: z.string().trim().max(120).optional() }).safeParse(Object.fromEntries(fd));
  if (!p.success || (!p.data.iso3 && !p.data.label)) return fail("Choose a country or name the stop.");
  const it = await ownItinerary(workspaceId, p.data.year);
  const country = p.data.iso3 ? await db.country.findUnique({ where: { iso3: p.data.iso3 }, select: { id: true } }) : null;
  if (p.data.iso3 && !country) return fail("Unknown country.");
  const last = await db.itineraryStop.aggregate({ where: { itineraryId: it.id }, _max: { position: true } });
  await db.itineraryStop.create({ data: { itineraryId: it.id, countryId: country?.id ?? null, label: country ? null : p.data.label, position: (last._max.position ?? -1) + 1 } });
  refresh();
  return ok();
}

/** Quick-add from the coverage validator. */
export async function addCountryToYear(iso3: string, year: number) {
  const fd = new FormData();
  fd.set("iso3", iso3);
  fd.set("year", String(year));
  return addStop({ ok: false }, fd);
}

export async function removeStop(stopId: string) {
  const { workspaceId } = await requireWorkspace();
  const s = await ownStop(workspaceId, stopId);
  await db.$transaction([
    db.itineraryStop.delete({ where: { id: s.id } }),
    db.itineraryStop.updateMany({ where: { itineraryId: s.itineraryId, position: { gt: s.position } }, data: { position: { decrement: 1 } } }),
  ]);
  refresh();
}

/** Move a stop to a new index within its year, keeping positions contiguous. */
export async function reorderStop(stopId: string, toIndex: number) {
  const { workspaceId } = await requireWorkspace();
  const s = await ownStop(workspaceId, stopId);
  const ids = (await db.itineraryStop.findMany({ where: { itineraryId: s.itineraryId }, orderBy: { position: "asc" }, select: { id: true } })).map((x) => x.id);
  const from = ids.indexOf(s.id);
  const to = Math.max(0, Math.min(ids.length - 1, toIndex));
  if (from === to) return;
  ids.splice(to, 0, ...ids.splice(from, 1));
  await db.$transaction(ids.map((id, position) => db.itineraryStop.update({ where: { id }, data: { position } })));
  refresh();
}

export async function moveStopToYear(stopId: string, year: number) {
  const { workspaceId } = await requireWorkspace();
  const s = await ownStop(workspaceId, stopId);
  const target = await ownItinerary(workspaceId, z.number().int().min(1).max(10).parse(year));
  if (target.id === s.itineraryId) return;
  const last = await db.itineraryStop.aggregate({ where: { itineraryId: target.id }, _max: { position: true } });
  await db.$transaction([
    db.itineraryStop.update({ where: { id: s.id }, data: { itineraryId: target.id, position: (last._max.position ?? -1) + 1, arrivalDate: null, departureDate: null } }),
    db.itineraryStop.updateMany({ where: { itineraryId: s.itineraryId, position: { gt: s.position } }, data: { position: { decrement: 1 } } }),
  ]);
  refresh();
}

const StopForm = z.object({ id: z.string(), arrivalDate: date, departureDate: date, notes: z.string().max(4000).optional() });

export async function updateStop(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { workspaceId } = await requireWorkspace();
  const p = StopForm.safeParse(Object.fromEntries(fd));
  if (!p.success) return fail("Check the dates.");
  if (p.data.arrivalDate && p.data.departureDate && p.data.departureDate < p.data.arrivalDate) return fail("Departure must be on or after arrival.");
  const s = await ownStop(workspaceId, p.data.id);
  await db.itineraryStop.update({ where: { id: s.id }, data: { arrivalDate: p.data.arrivalDate, departureDate: p.data.departureDate, notes: p.data.notes || null } });
  refresh();
  return ok();
}

export async function setStopCompleted(stopId: string, completed: boolean) {
  const { workspaceId } = await requireWorkspace();
  const s = await ownStop(workspaceId, stopId);
  await db.itineraryStop.update({ where: { id: s.id }, data: { completed } });
  refresh();
}

/** Spread the year's stops evenly across its dates, in their current order. */
export async function autoSchedule(year: number) {
  const { workspaceId } = await requireWorkspace();
  const it = await ownItinerary(workspaceId, year);
  const stops = await db.itineraryStop.findMany({ where: { itineraryId: it.id }, orderBy: { position: "asc" }, select: { id: true } });
  if (!stops.length) return;
  const totalDays = Math.round((it.endDate.getTime() - it.startDate.getTime()) / 864e5) + 1;
  const per = Math.max(1, Math.floor(totalDays / stops.length));
  await db.$transaction(
    stops.map((s, i) => {
      const arrival = new Date(it.startDate.getTime() + i * per * 864e5);
      const departure = new Date(Math.min(arrival.getTime() + (per - 1) * 864e5, it.endDate.getTime()));
      return db.itineraryStop.update({ where: { id: s.id }, data: { arrivalDate: arrival, departureDate: departure } });
    }),
  );
  refresh();
}

const YearForm = z.object({ year: z.coerce.number().int().min(1).max(10), title: z.string().trim().min(1).max(120), summary: z.string().trim().max(1000), startDate: z.string().date(), endDate: z.string().date() });

export async function updateItinerary(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { workspaceId } = await requireWorkspace();
  const p = YearForm.safeParse(Object.fromEntries(fd));
  if (!p.success) return fail("Check the title and dates.");
  if (p.data.endDate < p.data.startDate) return fail("The year must end after it starts.");
  const it = await ownItinerary(workspaceId, p.data.year);
  await db.itinerary.update({ where: { id: it.id }, data: { title: p.data.title, summary: p.data.summary, startDate: new Date(`${p.data.startDate}T00:00:00Z`), endDate: new Date(`${p.data.endDate}T00:00:00Z`) } });
  refresh();
  return ok();
}

// ---- cities, transport, stays

export async function addDay(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { workspaceId } = await requireWorkspace();
  const p = z.object({ stopId: z.string(), city: z.string().trim().min(1).max(120), date, activities: z.string().max(2000).optional(), costUsd: z.coerce.number().int().min(0).max(1_000_000).default(0) }).safeParse(Object.fromEntries(fd));
  if (!p.success) return fail("Add a city or location.");
  const s = await ownStop(workspaceId, p.data.stopId);
  await db.itineraryDay.create({ data: { stopId: s.id, city: p.data.city, date: p.data.date, activities: p.data.activities || null, costUsd: p.data.costUsd } });
  refresh();
  return ok();
}

export async function removeDay(id: string) {
  const { workspaceId } = await requireWorkspace();
  await db.itineraryDay.deleteMany({ where: { id, stop: { itinerary: { workspaceId } } } });
  refresh();
}

const dt = z.union([z.literal(""), z.string()]).optional().transform((v) => (v ? new Date(v) : null)).refine((d) => d === null || !Number.isNaN(d.getTime()), "Invalid date");

export async function addBooking(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { workspaceId } = await requireWorkspace();
  const p = z.object({
    stopId: z.string(), type: z.enum(["FLIGHT", "TRAIN", "BUS", "FERRY", "CAR", "OTHER"]), provider: z.string().trim().min(1).max(120),
    fromPlace: z.string().trim().min(1).max(120), toPlace: z.string().trim().min(1).max(120), departAt: dt, arriveAt: dt,
    reference: z.string().trim().max(60).optional(), costUsd: z.coerce.number().int().min(0).max(1_000_000).default(0),
  }).safeParse(Object.fromEntries(fd));
  if (!p.success) return fail("Fill in the provider, from and to.");
  const s = await ownStop(workspaceId, p.data.stopId);
  const { stopId: _s, ...data } = p.data;
  await db.travelBooking.create({ data: { ...data, reference: data.reference || null, workspaceId, stopId: s.id } });
  refresh();
  return ok();
}

export async function removeBooking(id: string) {
  const { workspaceId } = await requireWorkspace();
  await db.travelBooking.deleteMany({ where: { id, workspaceId } });
  refresh();
}

export async function addAccommodation(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { workspaceId } = await requireWorkspace();
  const p = z.object({
    stopId: z.string(), name: z.string().trim().min(1).max(160), address: z.string().trim().max(240).optional(), checkIn: date, checkOut: date,
    costUsd: z.coerce.number().int().min(0).max(1_000_000).default(0), confirmation: z.string().trim().max(60).optional(),
    url: z.union([z.literal(""), z.string().url()]).optional(),
  }).safeParse(Object.fromEntries(fd));
  if (!p.success) return fail("Add the place's name; check the link.");
  if (p.data.checkIn && p.data.checkOut && p.data.checkOut < p.data.checkIn) return fail("Check-out must be after check-in.");
  const s = await ownStop(workspaceId, p.data.stopId);
  await db.accommodation.create({
    data: { workspaceId, stopId: s.id, name: p.data.name, address: p.data.address || null, checkIn: p.data.checkIn, checkOut: p.data.checkOut, costUsd: p.data.costUsd, confirmation: p.data.confirmation || null, url: p.data.url || null },
  });
  refresh();
  return ok();
}

export async function removeAccommodation(id: string) {
  const { workspaceId } = await requireWorkspace();
  await db.accommodation.deleteMany({ where: { id, workspaceId } });
  refresh();
}
