"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/server/db";
import { requireWorkspace } from "@/lib/server/auth";
import { storeUpload } from "@/lib/server/storage";
import { fail, ok, type ActionResult } from "@/lib/action-result";

function refresh() {
  for (const p of ["/bucket-list", "/experiences", "/destinations", "/overview", "/achievements"]) revalidatePath(p);
}

/** Add or remove a catalogue destination or experience from the couple's bucket list. */
export async function toggleBucket(kind: "destination" | "experience", id: string) {
  const { user, workspaceId } = await requireWorkspace();
  const key = kind === "destination" ? "destinationId" : "experienceId";
  const visible = kind === "destination"
    ? await db.destination.findFirst({ where: { id, OR: [{ workspaceId: null }, { workspaceId }] }, select: { id: true } })
    : await db.experience.findFirst({ where: { id, OR: [{ workspaceId: null }, { workspaceId }] }, select: { id: true } });
  if (!visible) throw new Error("Not found");
  const existing = await db.bucketListItem.findFirst({ where: { workspaceId, [key]: id } });
  if (existing) await db.bucketListItem.delete({ where: { id: existing.id } });
  else await db.bucketListItem.create({ data: { workspaceId, [key]: id, addedById: user.id } });
  refresh();
  return { added: !existing };
}

export async function setBucketStatus(itemId: string, status: "PLANNED" | "COMPLETED", completedAt?: string) {
  const { workspaceId } = await requireWorkspace();
  const date = status === "COMPLETED" ? new Date(`${completedAt ? z.string().date().parse(completedAt) : new Date().toISOString().slice(0, 10)}T00:00:00Z`) : null;
  await db.bucketListItem.updateMany({ where: { id: itemId, workspaceId }, data: { status, completedAt: date } });
  refresh();
}

const Notes = z.object({ id: z.string(), notes: z.string().max(5000).optional(), completedAt: z.union([z.literal(""), z.string().date()]).optional() });

export async function saveBucketItem(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { workspaceId } = await requireWorkspace();
  const p = Notes.safeParse(Object.fromEntries(fd));
  if (!p.success) return fail("Check the date.");
  const item = await db.bucketListItem.findFirst({ where: { id: p.data.id, workspaceId } });
  if (!item) return fail("Not found.");
  const completedAt = p.data.completedAt ? new Date(`${p.data.completedAt}T00:00:00Z`) : null;
  await db.bucketListItem.update({
    where: { id: item.id },
    data: { notes: p.data.notes || null, status: completedAt ? "COMPLETED" : item.status === "COMPLETED" ? "PLANNED" : item.status, completedAt },
  });
  const files = fd.getAll("file").filter((f): f is File => f instanceof File && f.size > 0);
  try {
    for (const file of files) {
      const s = await storeUpload(workspaceId, file);
      await db.media.create({ data: { workspaceId, kind: s.kind, url: s.url, storageKey: s.key, bucketListItemId: item.id } });
    }
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Upload failed");
  }
  refresh();
  return ok();
}

export async function removeBucketItem(itemId: string) {
  const { workspaceId } = await requireWorkspace();
  await db.bucketListItem.deleteMany({ where: { id: itemId, workspaceId } });
  refresh();
}

const Custom = z.object({
  title: z.string().trim().min(2).max(140),
  destination: z.string().trim().min(1).max(140),
  iso3: z.union([z.literal(""), z.string().regex(/^[A-Z]{3}$/)]).optional(),
  category: z.enum(["NATURE", "ADVENTURE", "CULTURE", "FOOD", "ROMANCE"]),
  estCostUsd: z.coerce.number().int().min(0).max(1_000_000),
  difficulty: z.enum(["EASY", "MODERATE", "CHALLENGING", "EXTREME"]),
  bestSeason: z.string().trim().max(60).optional(),
  imageUrl: z.union([z.literal(""), z.string().url().startsWith("https://")]).optional(),
});

export async function createExperience(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { user, workspaceId } = await requireWorkspace();
  const p = Custom.safeParse(Object.fromEntries(fd));
  if (!p.success) return fail(p.error.issues[0].message);
  const country = p.data.iso3 ? await db.country.findUnique({ where: { iso3: p.data.iso3 }, select: { id: true } }) : null;
  const e = await db.experience.create({
    data: {
      workspaceId, title: p.data.title, destination: p.data.destination, countryId: country?.id ?? null, category: p.data.category,
      estCostUsd: p.data.estCostUsd, difficulty: p.data.difficulty, bestSeason: p.data.bestSeason || "Any time", imageUrl: p.data.imageUrl || null,
    },
  });
  await db.bucketListItem.create({ data: { workspaceId, experienceId: e.id, addedById: user.id } });
  refresh();
  return ok(e.id);
}

const Dest = z.object({
  name: z.string().trim().min(2).max(120),
  iso3: z.string().regex(/^[A-Z]{3}$/),
  category: z.enum(["LANDMARK", "NATURAL_WONDER", "UNESCO", "BEACH_ISLAND", "MOUNTAIN_HIKING", "ADVENTURE", "CULTURE", "FOOD", "FESTIVAL", "ROMANTIC", "HIDDEN_GEM"]),
  description: z.string().trim().max(600).optional(),
  bestSeason: z.string().trim().max(60).optional(),
  durationDays: z.coerce.number().int().min(1).max(365),
  budgetUsd: z.coerce.number().int().min(0).max(1_000_000),
  imageUrl: z.union([z.literal(""), z.string().url().startsWith("https://")]).optional(),
});

export async function createDestination(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { user, workspaceId } = await requireWorkspace();
  const p = Dest.safeParse(Object.fromEntries(fd));
  if (!p.success) return fail(p.error.issues[0].message);
  const country = await db.country.findUnique({ where: { iso3: p.data.iso3 }, select: { id: true } });
  if (!country) return fail("Pick a country.");
  const slug = `${p.data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${Date.now().toString(36)}`;
  const d = await db.destination.create({
    data: {
      slug, workspaceId, name: p.data.name, countryId: country.id, category: p.data.category, tags: [p.data.category],
      description: p.data.description || "", imageUrl: p.data.imageUrl || "", bestSeason: p.data.bestSeason || "Any time",
      durationDays: p.data.durationDays, budgetUsd: p.data.budgetUsd,
    },
  });
  await db.bucketListItem.create({ data: { workspaceId, destinationId: d.id, addedById: user.id } });
  refresh();
  return ok(d.id);
}
