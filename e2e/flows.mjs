// Exercises the main forms end to end against a running, freshly seeded app.
// Usage: BASE_URL=http://localhost:3000 node e2e/flows.mjs
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { PrismaClient } from "@prisma/client";
const { chromium } = createRequire(import.meta.url)("playwright");

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const db = new PrismaClient();
let failures = 0;
const check = (ok, msg) => { console.log(`${ok ? "✔" : "✘"} ${msg}`); if (!ok) failures++; };

// A JPEG carrying GPS EXIF, to prove uploads are stripped.
const dir = mkdtempSync(path.join(tmpdir(), "wio-"));
const photo = path.join(dir, "geo.jpg");
writeFileSync(photo, await sharp({ create: { width: 640, height: 400, channels: 3, background: "#C7A66A" } })
  .jpeg().withExifMerge({ IFD3: { GPSLatitudeRef: "N", GPSLatitude: "64/1 4/1 0/1", GPSLongitudeRef: "W", GPSLongitude: "16/1 13/1 0/1" } }).toBuffer());
check((await sharp(photo).metadata()).exif !== undefined, "test photo carries EXIF before upload");

const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
page.on("dialog", (d) => d.accept());
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
try {
  await page.goto(`${BASE}/login`);
  await page.fill("#email", "leo@example.com");
  await page.fill("#password", "worldisours");
  await Promise.all([page.waitForURL("**/overview"), page.click("button[type=submit]")]);
  const ws = (await db.user.findUniqueOrThrow({ where: { email: "leo@example.com" } })).workspaceId;

  // Budget: add an expense in JPY
  await page.goto(`${BASE}/budget`);
  await page.getByRole("button", { name: "Add expense" }).click();
  await page.fill("#description", "Ramen in Fukuoka");
  await page.fill("#amount", "3000");
  await page.selectOption("#currency", "JPY");
  await page.selectOption("#category", "FOOD");
  await page.selectOption("#iso3", "JPN");
  await page.locator("[role=dialog] button[type=submit]").click();
  await page.waitForSelector("text=Ramen in Fukuoka");
  const ramen = await db.expense.findFirst({ where: { workspaceId: ws, description: "Ramen in Fukuoka" } });
  check(ramen?.amountMinor === 3000 && ramen.amountUsdCents === 2000, "JPY expense stored as ¥3,000 = $20.00");

  // Journal: new entry with a photo
  await page.goto(`${BASE}/journal/new`);
  await page.fill("#title", "Test entry under the aurora");
  await page.fill("#body", "A short story for the test.");
  await page.selectOption("#iso3", "ISL");
  await page.setInputFiles("#file", photo);
  await Promise.all([page.waitForURL(/\/journal\/c/), page.getByRole("button", { name: "Add to the journal" }).click()]);
  await page.waitForSelector("text=Test entry under the aurora");
  const entry = await db.journalEntry.findFirst({ where: { workspaceId: ws, title: "Test entry under the aurora" }, include: { media: true } });
  check(entry?.media.length === 1 && entry.lat !== null, "journal entry saved with photo and pinned to the country");
  const stored = readFileSync(path.join("storage", "uploads", entry.media[0].url.replace(/^\/media\//, "")));
  const meta = await sharp(stored).metadata();
  check(meta.format === "webp" && !meta.exif, "uploaded photo re-encoded to WebP with EXIF/GPS removed");
  const mine = await page.request.get(`${BASE}${entry.media[0].url}`);
  check(mine.status() === 200 && mine.headers()["content-type"] === "image/webp", "workspace member can load the photo");
  const anon = await fetch(`${BASE}${entry.media[0].url}`);
  check(anon.status === 404, "signed-out visitor gets 404 for the photo");

  // Itinerary: add a stop, then move it to the top
  await page.goto(`${BASE}/itinerary/1`);
  await page.selectOption("#add-iso3", "ISL");
  await page.getByRole("button", { name: /Add to Year 1/ }).click();
  await page.waitForSelector("text=Also Y4");
  const y1 = await db.itinerary.findFirst({ where: { workspaceId: ws, yearNumber: 1 }, include: { stops: { orderBy: { position: "asc" }, include: { country: true } } } });
  check(y1.stops.at(-1).country?.iso3 === "ISL", "stop added to the end of Year 1");
  let flagged = false;
  for (let i = 0; i < 3 && !flagged; i++) {
    await page.goto(`${BASE}/itinerary`, { waitUntil: "networkidle" });
    flagged = /1\s*in more than one year/.test(await page.innerText("body"));
  }
  check(flagged, "coverage validator flags the duplicate");
  await page.goto(`${BASE}/itinerary/1`);
  const iceland = page.locator("li", { hasText: "Also Y4" }).first();
  for (let i = 0; i < 3; i++) { await iceland.getByRole("button", { name: "Move up" }).click(); await page.waitForTimeout(700); }
  const after = await db.itineraryStop.findFirst({ where: { itineraryId: y1.id, country: { iso3: "ISL" } } });
  check(after.position === y1.stops.length - 4, "reordering moves the stop up three places");
  const positions = (await db.itineraryStop.findMany({ where: { itineraryId: y1.id }, orderBy: { position: "asc" } })).map((s) => s.position);
  check(positions.every((p, i) => p === i), "positions stay contiguous");

  // Documents: tick a checklist item
  await page.goto(`${BASE}/documents`);
  const box = page.getByRole("checkbox").first();
  const before = await box.getAttribute("aria-checked");
  await box.click();
  await page.waitForTimeout(1200);
  const item = await db.checklistItem.findFirst({ where: { checklist: { workspaceId: ws } }, orderBy: [{ checklist: { position: "asc" } }, { position: "asc" }] });
  check(String(item.done) !== before, "checklist item toggled and saved");

  // Bucket list: create a custom experience
  await page.goto(`${BASE}/bucket-list`);
  await page.getByRole("button", { name: "Custom experience" }).click();
  await page.fill("#title", "Learn to tango in San Telmo");
  await page.fill("#destination", "Buenos Aires");
  await page.selectOption("[role=dialog] #iso3", "ARG");
  await page.locator("[role=dialog] button[type=submit]").click();
  await page.waitForSelector("text=Learn to tango in San Telmo");
  check(!!(await db.bucketListItem.findFirst({ where: { workspaceId: ws, experience: { title: "Learn to tango in San Telmo" } } })), "custom experience created and added to bucket list");

  check(errors.length === 0, `no page errors${errors.length ? `: ${errors.join("; ")}` : ""}`);
} finally {
  await db.$disconnect();
  await browser.close();
}
console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
process.exit(failures ? 1 : 0);
