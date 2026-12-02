import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomToken } from "./crypto";

export const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 200 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/avif"];
const VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"];

export function classify(file: File): "IMAGE" | "VIDEO" {
  if (IMAGE_TYPES.includes(file.type)) {
    if (file.size > MAX_IMAGE_BYTES) throw new Error("Images must be under 15 MB");
    return "IMAGE";
  }
  if (VIDEO_TYPES.includes(file.type)) {
    if (file.size > MAX_VIDEO_BYTES) throw new Error("Videos must be under 200 MB");
    return "VIDEO";
  }
  throw new Error("Only JPEG, PNG, WebP, HEIC, AVIF images or MP4, MOV, WebM videos");
}

const LOCAL_DIR = path.join(process.cwd(), "storage", "uploads");
const useR2 = () => !!(process.env.R2_BUCKET && process.env.R2_ACCOUNT_ID);

async function r2() {
  const { S3Client } = await import("@aws-sdk/client-s3");
  return new S3Client({
    region: "auto",
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID!, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY! },
  });
}

/**
 * Stores a file privately and returns its app URL (/media/<key>), which is served only to members of
 * the owning workspace. Images are re-encoded to WebP, which also strips EXIF/GPS metadata.
 * Uses a private Cloudflare R2 bucket when R2_* env vars are set, otherwise ./storage/uploads on disk.
 */
export async function storeUpload(workspaceId: string, file: File): Promise<{ url: string; key: string; kind: "IMAGE" | "VIDEO" }> {
  const kind = classify(file);
  let body: Buffer = Buffer.from(await file.arrayBuffer());
  let ext = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
  let contentType = file.type;
  if (kind === "IMAGE") {
    const sharp = (await import("sharp")).default;
    body = await sharp(body).rotate().resize({ width: 2400, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
    ext = "webp";
    contentType = "image/webp";
  }
  const key = `${workspaceId}/${new Date().toISOString().slice(0, 7)}/${randomToken(12)}.${ext}`;

  if (useR2()) {
    const { PutObjectCommand } = await import("@aws-sdk/client-s3");
    await (await r2()).send(new PutObjectCommand({ Bucket: process.env.R2_BUCKET, Key: key, Body: body, ContentType: contentType }));
  } else {
    const dest = path.join(LOCAL_DIR, key);
    await mkdir(path.dirname(dest), { recursive: true });
    await writeFile(dest, body);
  }
  return { url: `/media/${key}`, key, kind };
}

const TYPES: Record<string, string> = { webp: "image/webp", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm" };

/** Reads a stored object. Caller must already have checked the key belongs to the user's workspace. */
export async function readUpload(key: string): Promise<{ body: Uint8Array; contentType: string } | null> {
  if (!/^[\w-]+\/\d{4}-\d{2}\/[\w-]+\.[a-z0-9]+$/.test(key)) return null;
  const contentType = TYPES[key.split(".").pop()!] ?? "application/octet-stream";
  if (useR2()) {
    const { GetObjectCommand } = await import("@aws-sdk/client-s3");
    try {
      const res = await (await r2()).send(new GetObjectCommand({ Bucket: process.env.R2_BUCKET, Key: key }));
      return { body: await res.Body!.transformToByteArray(), contentType };
    } catch {
      return null;
    }
  }
  const { readFile } = await import("node:fs/promises");
  try {
    return { body: await readFile(path.join(LOCAL_DIR, key)), contentType };
  } catch {
    return null;
  }
}
