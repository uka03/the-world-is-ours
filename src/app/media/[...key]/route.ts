import { getCurrentUser } from "@/lib/server/auth";
import { readUpload } from "@/lib/server/storage";

/** Private media: only members of the workspace that owns the file can fetch it. */
export async function GET(_: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const user = await getCurrentUser();
  if (!user?.workspaceId) return new Response("Not found", { status: 404 });
  const key = (await params).key.join("/");
  if (!key.startsWith(`${user.workspaceId}/`)) return new Response("Not found", { status: 404 });
  const file = await readUpload(key);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(file.body), {
    headers: { "Content-Type": file.contentType, "Cache-Control": "private, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}
