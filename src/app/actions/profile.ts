"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { db } from "@/lib/server/db";
import { requireWorkspace } from "@/lib/server/auth";
import { encrypt, last4, randomToken } from "@/lib/server/crypto";
import { storeUpload } from "@/lib/server/storage";
import { fail, ok, type ActionResult } from "@/lib/action-result";

const Profile = z.object({
  name: z.string().trim().min(1).max(60),
  nationality: z.string().trim().max(60).optional(),
  travelStyle: z.string().trim().max(300).optional(),
  favoriteDestinations: z.string().trim().max(300).optional(),
  foodPreferences: z.string().trim().max(300).optional(),
  adventurePreferences: z.string().trim().max(300).optional(),
});

/** Each traveler edits only their own profile. */
export async function saveProfile(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { user } = await requireWorkspace();
  const p = Profile.safeParse(Object.fromEntries([...fd.entries()].filter(([k]) => k !== "avatar")));
  if (!p.success) return fail("Check your name.");
  const avatar = fd.get("avatar");
  let avatarUrl: string | undefined;
  if (avatar instanceof File && avatar.size > 0) {
    try {
      const s = await storeUpload(user.workspaceId!, avatar);
      if (s.kind !== "IMAGE") return fail("Profile photo must be an image.");
      avatarUrl = s.url;
    } catch (e) {
      return fail(e instanceof Error ? e.message : "Upload failed");
    }
  }
  await db.user.update({
    where: { id: user.id },
    data: { ...Object.fromEntries(Object.entries(p.data).map(([k, v]) => [k, v || null])), name: p.data.name, ...(avatarUrl ? { avatarUrl } : {}) },
  });
  revalidatePath("/", "layout");
  return ok();
}

const Passport = z.object({
  passportNumber: z.string().trim().max(30).optional(),
  passportCountry: z.string().trim().max(60).optional(),
  passportExpiry: z.union([z.literal(""), z.string().date()]).optional(),
});

/** The passport number is encrypted with AES-256-GCM; only its last 4 characters are stored in clear. */
export async function savePassport(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { user } = await requireWorkspace();
  const p = Passport.safeParse(Object.fromEntries(fd));
  if (!p.success) return fail("Check the expiry date.");
  await db.user.update({
    where: { id: user.id },
    data: {
      passportCountry: p.data.passportCountry || null,
      passportExpiry: p.data.passportExpiry ? new Date(`${p.data.passportExpiry}T00:00:00Z`) : null,
      ...(p.data.passportNumber ? { passportNumberEnc: encrypt(p.data.passportNumber), passportLast4: last4(p.data.passportNumber) } : {}),
    },
  });
  revalidatePath("/settings");
  revalidatePath("/documents");
  return ok();
}

export async function clearPassportNumber() {
  const { user } = await requireWorkspace();
  await db.user.update({ where: { id: user.id }, data: { passportNumberEnc: null, passportLast4: null } });
  revalidatePath("/settings");
}

export async function changePassword(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { user } = await requireWorkspace();
  const p = z.object({ current: z.string().min(1), next: z.string().min(10, "Use at least 10 characters").max(200) }).safeParse(Object.fromEntries(fd));
  if (!p.success) return fail(p.error.issues[0].message);
  const u = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { passwordHash: true } });
  if (!(await bcrypt.compare(p.data.current, u.passwordHash))) return fail("Your current password is wrong.");
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(p.data.next, 12) } });
  return ok();
}

export async function saveWorkspace(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { workspaceId } = await requireWorkspace();
  const p = z.object({ name: z.string().trim().min(1).max(80) }).safeParse(Object.fromEntries(fd));
  if (!p.success) return fail("Name your journey.");
  await db.coupleWorkspace.update({ where: { id: workspaceId }, data: { name: p.data.name } });
  revalidatePath("/", "layout");
  return ok();
}

export async function regenerateInvite() {
  const { workspaceId } = await requireWorkspace();
  await db.coupleWorkspace.update({ where: { id: workspaceId }, data: { inviteCode: randomToken(6).toUpperCase().replace(/[^A-Z0-9]/g, "X").slice(0, 8) } });
  revalidatePath("/settings");
}

export async function logDish(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { workspaceId } = await requireWorkspace();
  const p = z.object({ name: z.string().trim().min(1).max(120), iso3: z.union([z.literal(""), z.string().regex(/^[A-Z]{3}$/)]).optional(), rating: z.coerce.number().int().min(1).max(5).optional(), triedAt: z.string().date() }).safeParse(Object.fromEntries(fd));
  if (!p.success) return fail("Name the dish.");
  const country = p.data.iso3 ? await db.country.findUnique({ where: { iso3: p.data.iso3 }, select: { id: true } }) : null;
  const exists = await db.dishLog.findUnique({ where: { workspaceId_name: { workspaceId, name: p.data.name } } });
  if (exists) return fail("Already in the dish log.");
  await db.dishLog.create({ data: { workspaceId, name: p.data.name, countryId: country?.id ?? null, rating: p.data.rating ?? null, triedAt: new Date(`${p.data.triedAt}T00:00:00Z`) } });
  revalidatePath("/achievements");
  return ok();
}
