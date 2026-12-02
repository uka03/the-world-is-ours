"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/server/db";
import { requireWorkspace } from "@/lib/server/auth";
import { storeUpload } from "@/lib/server/storage";
import { fail, ok, type ActionResult } from "@/lib/action-result";

const Iso3 = z.string().regex(/^[A-Z]{3}$/);
const Status = z.enum(["DREAM", "PLANNED", "VISITED"]).nullable();

async function countryId(iso3: string) {
  const c = await db.country.findUnique({ where: { iso3: Iso3.parse(iso3) }, select: { id: true } });
  if (!c) throw new Error("Unknown country");
  return c.id;
}

function refresh() {
  for (const p of ["/map", "/countries", "/overview", "/achievements", "/itinerary"]) revalidatePath(p);
}

/** Set (or clear, with null) a country's status for the couple. Visited defaults the date to today. */
export async function setCountryStatus(iso3: string, status: "DREAM" | "PLANNED" | "VISITED" | null, visitedAt?: string) {
  const { workspaceId } = await requireWorkspace();
  const s = Status.parse(status);
  const id = await countryId(iso3);
  if (s === null) {
    await db.countryVisit.deleteMany({ where: { workspaceId, countryId: id } });
  } else {
    const date = s === "VISITED" ? (visitedAt ? new Date(`${z.string().date().parse(visitedAt)}T00:00:00Z`) : new Date(new Date().toISOString().slice(0, 10))) : null;
    await db.countryVisit.upsert({
      where: { workspaceId_countryId: { workspaceId, countryId: id } },
      create: { workspaceId, countryId: id, status: s, visitedAt: date },
      update: { status: s, visitedAt: s === "VISITED" ? date : null },
    });
  }
  refresh();
  return { ok: true };
}

const Notes = z.object({
  iso3: Iso3,
  notes: z.string().max(5000).optional(),
  visitedAt: z.union([z.literal(""), z.string().date()]).optional(),
  budgetUsd: z.union([z.literal(""), z.coerce.number().int().min(0).max(10_000_000)]).optional(),
});

export async function saveCountryNotes(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { workspaceId } = await requireWorkspace();
  const p = Notes.safeParse(Object.fromEntries(fd));
  if (!p.success) return fail("Check the date and budget.");
  const id = await countryId(p.data.iso3);
  const existing = await db.countryVisit.findUnique({ where: { workspaceId_countryId: { workspaceId, countryId: id } } });
  const visitedAt = p.data.visitedAt ? new Date(`${p.data.visitedAt}T00:00:00Z`) : null;
  const budgetUsd = p.data.budgetUsd === "" || p.data.budgetUsd === undefined ? null : p.data.budgetUsd;
  if (existing) {
    if (existing.status === "VISITED" && !visitedAt) return fail("A visited country needs a visit date.");
    await db.countryVisit.update({ where: { id: existing.id }, data: { notes: p.data.notes || null, visitedAt: existing.status === "VISITED" ? visitedAt : null, budgetUsd } });
  } else {
    await db.countryVisit.create({ data: { workspaceId, countryId: id, status: visitedAt ? "VISITED" : "DREAM", visitedAt, notes: p.data.notes || null, budgetUsd } });
  }
  refresh();
  return ok();
}

export async function uploadCountryPhoto(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { user, workspaceId } = await requireWorkspace();
  const iso3 = Iso3.safeParse(fd.get("iso3"));
  const files = fd.getAll("file").filter((f): f is File => f instanceof File && f.size > 0);
  if (!iso3.success || !files.length) return fail("Choose at least one photo or video.");
  const id = await countryId(iso3.data);
  const visit = await db.countryVisit.upsert({
    where: { workspaceId_countryId: { workspaceId, countryId: id } },
    create: { workspaceId, countryId: id, status: "DREAM" },
    update: {},
  });
  try {
    for (const file of files) {
      const stored = await storeUpload(workspaceId, file);
      await db.media.create({ data: { workspaceId, uploadedById: user.id, kind: stored.kind, url: stored.url, storageKey: stored.key, caption: (fd.get("caption") as string) || null, countryVisitId: visit.id } });
    }
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Upload failed");
  }
  refresh();
  return ok();
}

/** Everything the country panel needs, scoped to the couple. */
export async function loadCountry(iso3: string) {
  const { user, workspaceId } = await requireWorkspace();
  const country = await db.country.findUnique({
    where: { iso3: Iso3.parse(iso3) },
    include: {
      continent: { select: { name: true, code: true } },
      landmarks: { orderBy: { position: "asc" }, select: { name: true } },
      destinations: { where: { OR: [{ workspaceId: null }, { workspaceId }] }, select: { slug: true, name: true, imageUrl: true, category: true } },
      visits: { where: { workspaceId }, include: { media: { orderBy: { createdAt: "desc" }, select: { id: true, url: true, kind: true, caption: true } } } },
      comments: { where: { workspaceId }, orderBy: { createdAt: "asc" }, select: { id: true, body: true, createdAt: true, author: { select: { name: true, avatarUrl: true } } } },
      votes: { where: { user: { workspaceId } }, select: { value: true, userId: true, user: { select: { name: true } } } },
      stops: { where: { itinerary: { workspaceId } }, select: { arrivalDate: true, departureDate: true, itinerary: { select: { yearNumber: true } } } },
      _count: { select: { experiences: true } },
    },
  });
  if (!country) throw new Error("Unknown country");
  const visit = country.visits[0];
  return {
    iso3: country.iso3,
    name: country.name,
    officialName: country.officialName,
    flag: country.flag,
    capital: country.capital,
    continent: country.continent.name,
    subregion: country.subregion,
    languages: country.languages,
    currencies: country.currencies,
    landmarks: country.landmarks.map((l) => l.name),
    foods: country.foods,
    localExperience: country.localExperience,
    bestTime: country.bestTime,
    dailyBudgetUsd: country.dailyBudgetUsd,
    experiences: country._count.experiences,
    destinations: country.destinations,
    status: (visit?.status ?? null) as "DREAM" | "PLANNED" | "VISITED" | null,
    visitedAt: visit?.visitedAt?.toISOString().slice(0, 10) ?? "",
    notes: visit?.notes ?? "",
    budgetUsd: visit?.budgetUsd ?? null,
    media: visit?.media ?? [],
    comments: country.comments.map((c) => ({ ...c, createdAt: c.createdAt.toISOString() })),
    votes: country.votes.map((v) => ({ name: v.user.name, value: v.value, mine: v.userId === user.id })),
    plannedStops: country.stops.map((s) => ({ year: s.itinerary.yearNumber, arrival: s.arrivalDate?.toISOString() ?? null, departure: s.departureDate?.toISOString() ?? null })),
  };
}
export type CountryDetail = Awaited<ReturnType<typeof loadCountry>>;
