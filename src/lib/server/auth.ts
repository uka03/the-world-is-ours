import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { randomToken, sha256 } from "./crypto";

const COOKIE = "wio_session";
const TTL_DAYS = 30;

export async function createSession(userId: string) {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + TTL_DAYS * 864e5);
  await db.session.create({ data: { tokenHash: sha256(token), userId, expiresAt } });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: sha256(token) } });
  jar.delete(COOKIE);
}

/** The signed-in user, without any secret fields. Cached for the request. */
export const getCurrentUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { tokenHash: sha256(token) },
    select: {
      expiresAt: true,
      user: { select: { id: true, name: true, email: true, workspaceId: true, avatarUrl: true } },
    },
  });
  if (!session || session.expiresAt < new Date()) return null;
  return session.user;
});

/** Use in every page and action that touches couple data. */
export async function requireWorkspace() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.workspaceId) redirect("/register");
  return { user, workspaceId: user.workspaceId };
}
