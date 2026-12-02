"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/server/db";
import { requireWorkspace } from "@/lib/server/auth";
import { storeUpload } from "@/lib/server/storage";
import { fail, type ActionResult } from "@/lib/action-result";

const coord = (min: number, max: number) => z.union([z.literal(""), z.coerce.number().min(min).max(max)]).optional().transform((v) => (v === "" || v === undefined ? null : v));

const Entry = z.object({
  id: z.string().optional(),
  date: z.string().date(),
  title: z.string().trim().min(1, "Give the day a title").max(160),
  body: z.string().trim().min(1, "Write a few lines").max(20000),
  iso3: z.union([z.literal(""), z.string().regex(/^[A-Z]{3}$/)]).optional(),
  locationName: z.string().trim().max(160).optional(),
  lat: coord(-90, 90),
  lng: coord(-180, 180),
  mood: z.enum(["BLISSFUL", "ADVENTUROUS", "PEACEFUL", "ROMANTIC", "CURIOUS", "TIRED", "HOMESICK"]),
  isFavorite: z.literal("on").optional(),
  caption: z.string().max(300).optional(),
});

export async function saveJournalEntry(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { user, workspaceId } = await requireWorkspace();
  const p = Entry.safeParse(Object.fromEntries([...fd.entries()].filter(([k]) => k !== "file")));
  if (!p.success) return fail(p.error.issues[0].message);
  const d = p.data;
  const country = d.iso3 ? await db.country.findUnique({ where: { iso3: d.iso3 }, select: { id: true, lat: true, lng: true } }) : null;
  const data = {
    date: new Date(`${d.date}T00:00:00Z`), title: d.title, body: d.body, countryId: country?.id ?? null, locationName: d.locationName || null,
    lat: d.lat ?? (d.lng === null && country ? country.lat : null), lng: d.lng ?? (d.lat === null && country ? country.lng : null),
    mood: d.mood, isFavorite: d.isFavorite === "on",
  };
  let id = d.id;
  if (id) {
    const r = await db.journalEntry.updateMany({ where: { id, workspaceId }, data });
    if (!r.count) return fail("Entry not found.");
  } else {
    id = (await db.journalEntry.create({ data: { ...data, workspaceId, authorId: user.id } })).id;
  }
  const files = fd.getAll("file").filter((f): f is File => f instanceof File && f.size > 0);
  try {
    for (const file of files) {
      const s = await storeUpload(workspaceId, file);
      await db.media.create({ data: { workspaceId, uploadedById: user.id, kind: s.kind, url: s.url, storageKey: s.key, caption: d.caption || null, journalEntryId: id } });
    }
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Upload failed");
  }
  revalidatePath("/journal", "layout");
  redirect(`/journal/${id}`);
}

export async function toggleFavorite(id: string) {
  const { workspaceId } = await requireWorkspace();
  const e = await db.journalEntry.findFirst({ where: { id, workspaceId }, select: { isFavorite: true } });
  if (!e) return;
  await db.journalEntry.update({ where: { id }, data: { isFavorite: !e.isFavorite } });
  revalidatePath("/journal", "layout");
}

export async function deleteJournalEntry(id: string) {
  const { workspaceId } = await requireWorkspace();
  await db.journalEntry.deleteMany({ where: { id, workspaceId } });
  revalidatePath("/journal", "layout");
  redirect("/journal");
}

export async function deleteMedia(id: string) {
  const { workspaceId } = await requireWorkspace();
  await db.media.deleteMany({ where: { id, workspaceId } });
  revalidatePath("/", "layout");
}
