"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/server/db";
import { createSession, destroySession } from "@/lib/server/auth";
import { randomToken } from "@/lib/server/crypto";
import { bootstrapWorkspace, JOURNEY_END, JOURNEY_START } from "@/lib/bootstrap";
import { fail, type ActionResult } from "@/lib/action-result";

const Login = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1) });

// Basic in-memory throttle per email; put a shared store (e.g. Redis) in front for multi-instance deployments.
const DUMMY_HASH = bcrypt.hashSync("timing-equaliser", 12);
const attempts = new Map<string, { n: number; until: number }>();

export async function login(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const parsed = Login.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return fail("Enter your email and password.");
  const { email, password } = parsed.data;
  const a = attempts.get(email);
  if (a && a.until > Date.now()) return fail("Too many attempts. Try again in a few minutes.");
  const user = await db.user.findUnique({ where: { email }, select: { id: true, passwordHash: true } });
  const valid = user ? await bcrypt.compare(password, user.passwordHash) : await bcrypt.compare(password, DUMMY_HASH);
  if (!user || !valid) {
    const n = (a?.n ?? 0) + 1;
    attempts.set(email, { n, until: n >= 5 ? Date.now() + 5 * 60_000 : 0 });
    return fail("That email and password don't match.");
  }
  attempts.delete(email);
  await createSession(user.id);
  redirect("/overview");
}

const Register = z.object({
  name: z.string().trim().min(1, "Tell us your first name").max(60),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(10, "Use at least 10 characters").max(200),
  mode: z.enum(["create", "join"]),
  workspaceName: z.string().trim().max(80).optional(),
  inviteCode: z.string().trim().toUpperCase().optional(),
});

export async function register(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const parsed = Register.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const { name, email, password, mode, workspaceName, inviteCode } = parsed.data;
  if (await db.user.findUnique({ where: { email } })) return fail("An account with that email already exists.");

  let workspaceId: string;
  if (mode === "join") {
    if (!inviteCode) return fail("Enter the invite code your partner shared.");
    const ws = await db.coupleWorkspace.findUnique({ where: { inviteCode }, include: { _count: { select: { members: true } } } });
    if (!ws) return fail("That invite code wasn't found.");
    if (ws._count.members >= 2) return fail("This workspace already has two travelers.");
    workspaceId = ws.id;
  } else {
    const ws = await db.coupleWorkspace.create({
      data: {
        name: workspaceName || `${name}'s journey`,
        inviteCode: randomToken(6).toUpperCase().replace(/[^A-Z0-9]/g, "X").slice(0, 8),
        startDate: JOURNEY_START,
        endDate: JOURNEY_END,
      },
    });
    await bootstrapWorkspace(db, ws.id);
    workspaceId = ws.id;
  }
  const user = await db.user.create({ data: { name, email, passwordHash: await bcrypt.hash(password, 12), workspaceId } });
  await createSession(user.id);
  redirect("/overview");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}
