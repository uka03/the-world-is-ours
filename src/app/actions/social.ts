"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/server/db";
import { requireWorkspace } from "@/lib/server/auth";
import { fail, ok, type ActionResult } from "@/lib/action-result";

const Target = z.object({
  kind: z.enum(["country", "destination", "bucket", "journal", "stop"]),
  id: z.string().min(1).max(64),
});

/** Resolve a comment target, making sure it belongs to (or is visible to) this workspace. */
async function resolveTarget(workspaceId: string, kind: string, id: string) {
  switch (kind) {
    case "country": {
      const c = await db.country.findUnique({ where: { iso3: id }, select: { id: true } });
      return c ? { countryId: c.id } : null;
    }
    case "destination": {
      const d = await db.destination.findFirst({ where: { OR: [{ id }, { slug: id }], AND: { OR: [{ workspaceId: null }, { workspaceId }] } }, select: { id: true } });
      return d ? { destinationId: d.id } : null;
    }
    case "bucket": {
      const b = await db.bucketListItem.findFirst({ where: { id, workspaceId }, select: { id: true } });
      return b ? { bucketListItemId: b.id } : null;
    }
    case "journal": {
      const j = await db.journalEntry.findFirst({ where: { id, workspaceId }, select: { id: true } });
      return j ? { journalEntryId: j.id } : null;
    }
    case "stop": {
      const s = await db.itineraryStop.findFirst({ where: { id, itinerary: { workspaceId } }, select: { id: true } });
      return s ? { itineraryStopId: s.id } : null;
    }
  }
  return null;
}

export async function addComment(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { user, workspaceId } = await requireWorkspace();
  const t = Target.safeParse({ kind: fd.get("kind"), id: fd.get("id") });
  const body = z.string().trim().min(1).max(2000).safeParse(fd.get("body"));
  if (!t.success || !body.success) return fail("Write a comment first.");
  const target = await resolveTarget(workspaceId, t.data.kind, t.data.id);
  if (!target) return fail("Not found.");
  const c = await db.comment.create({ data: { workspaceId, authorId: user.id, body: body.data, ...target } });
  revalidatePath("/", "layout");
  return ok(c.id);
}

export async function deleteComment(id: string) {
  const { user, workspaceId } = await requireWorkspace();
  await db.comment.deleteMany({ where: { id, workspaceId, authorId: user.id } });
  revalidatePath("/", "layout");
}

/** +1, -1, or 0 to clear. */
export async function vote(kind: "country" | "destination", id: string, value: -1 | 0 | 1) {
  const { user, workspaceId } = await requireWorkspace();
  const target = await resolveTarget(workspaceId, kind, id);
  if (!target || !("countryId" in target || "destinationId" in target)) throw new Error("Not found");
  const where = "countryId" in target ? { userId_countryId: { userId: user.id, countryId: target.countryId! } } : { userId_destinationId: { userId: user.id, destinationId: (target as { destinationId: string }).destinationId } };
  if (value === 0) {
    await db.vote.deleteMany({ where: { userId: user.id, ...target } });
  } else {
    await db.vote.upsert({ where, create: { userId: user.id, value, ...target }, update: { value } });
  }
  revalidatePath("/", "layout");
}
