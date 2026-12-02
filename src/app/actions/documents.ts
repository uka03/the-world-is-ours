"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/server/db";
import { requireWorkspace } from "@/lib/server/auth";
import { encrypt, last4 } from "@/lib/server/crypto";
import { fail, ok, type ActionResult } from "@/lib/action-result";

const date = z.union([z.literal(""), z.string().date()]).optional().transform((v) => (v ? new Date(`${v}T00:00:00Z`) : null));
const refresh = () => revalidatePath("/documents");

const Doc = z.object({
  id: z.string().optional(),
  type: z.enum(["VISA", "INSURANCE", "FLIGHT", "RESERVATION", "VACCINATION", "ENTRY_REQUIREMENT", "OTHER"]),
  title: z.string().trim().min(1, "Give it a title").max(160),
  iso3: z.union([z.literal(""), z.string().regex(/^[A-Z]{3}$/)]).optional(),
  ownerId: z.string().optional(),
  status: z.enum(["TO_RESEARCH", "IN_PROGRESS", "READY", "NOT_REQUIRED", "EXPIRED"]),
  issuedAt: date,
  expiresAt: date,
  lastCheckedAt: date,
  reference: z.string().trim().max(80).optional(),
  sourceUrl: z.union([z.literal(""), z.string().url().startsWith("https://", "Use an https link")]).optional(),
  notes: z.string().max(4000).optional(),
});

export async function saveDocument(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { workspaceId } = await requireWorkspace();
  const p = Doc.safeParse(Object.fromEntries(fd));
  if (!p.success) return fail(p.error.issues[0].message);
  const d = p.data;
  const country = d.iso3 ? await db.country.findUnique({ where: { iso3: d.iso3 }, select: { id: true } }) : null;
  const owner = d.ownerId ? await db.user.findFirst({ where: { id: d.ownerId, workspaceId }, select: { id: true } }) : null;
  const data = {
    type: d.type, title: d.title, countryId: country?.id ?? null, ownerId: owner?.id ?? null, status: d.status, issuedAt: d.issuedAt, expiresAt: d.expiresAt,
    lastCheckedAt: d.lastCheckedAt, sourceUrl: d.sourceUrl || null, notes: d.notes || null,
    // Reference numbers are encrypted; leaving the field blank keeps the stored value.
    ...(d.reference ? { referenceEnc: encrypt(d.reference), referenceLast4: last4(d.reference) } : {}),
  };
  if (d.id) {
    const r = await db.travelDocument.updateMany({ where: { id: d.id, workspaceId }, data });
    if (!r.count) return fail("Not found.");
  } else {
    await db.travelDocument.create({ data: { ...data, workspaceId } });
  }
  refresh();
  return ok();
}

export async function deleteDocument(id: string) {
  const { workspaceId } = await requireWorkspace();
  await db.travelDocument.deleteMany({ where: { id, workspaceId } });
  refresh();
}

export async function toggleChecklistItem(id: string) {
  const { user, workspaceId } = await requireWorkspace();
  const item = await db.checklistItem.findFirst({ where: { id, checklist: { workspaceId } } });
  if (!item) return;
  await db.checklistItem.update({ where: { id }, data: { done: !item.done, doneById: item.done ? null : user.id } });
  refresh();
}

export async function addChecklistItem(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { workspaceId } = await requireWorkspace();
  const p = z.object({ checklistId: z.string(), label: z.string().trim().min(1).max(200) }).safeParse(Object.fromEntries(fd));
  if (!p.success) return fail("Write the item first.");
  const list = await db.checklist.findFirst({ where: { id: p.data.checklistId, workspaceId }, include: { _count: { select: { items: true } } } });
  if (!list) return fail("Not found.");
  await db.checklistItem.create({ data: { checklistId: list.id, label: p.data.label, position: list._count.items } });
  refresh();
  return ok();
}

export async function deleteChecklistItem(id: string) {
  const { workspaceId } = await requireWorkspace();
  await db.checklistItem.deleteMany({ where: { id, checklist: { workspaceId } } });
  refresh();
}

export async function addChecklist(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { workspaceId } = await requireWorkspace();
  const p = z.object({ title: z.string().trim().min(1).max(80), kind: z.enum(["PACKING", "HEALTH", "PRE_DEPARTURE", "CUSTOM"]).default("CUSTOM") }).safeParse(Object.fromEntries(fd));
  if (!p.success) return fail("Name the checklist.");
  const n = await db.checklist.count({ where: { workspaceId } });
  await db.checklist.create({ data: { workspaceId, title: p.data.title, kind: p.data.kind, position: n } });
  refresh();
  return ok();
}

export async function saveContact(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { workspaceId } = await requireWorkspace();
  const p = z.object({
    name: z.string().trim().min(1).max(120), relation: z.string().trim().min(1).max(120), phone: z.string().trim().min(3).max(40),
    email: z.union([z.literal(""), z.string().email()]).optional(), notes: z.string().max(500).optional(),
  }).safeParse(Object.fromEntries(fd));
  if (!p.success) return fail("Add a name, relation and phone number.");
  await db.emergencyContact.create({ data: { workspaceId, ...p.data, email: p.data.email || null, notes: p.data.notes || null } });
  refresh();
  return ok();
}

export async function deleteContact(id: string) {
  const { workspaceId } = await requireWorkspace();
  await db.emergencyContact.deleteMany({ where: { id, workspaceId } });
  refresh();
}
