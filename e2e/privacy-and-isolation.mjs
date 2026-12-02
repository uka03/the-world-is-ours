// End-to-end checks against a running, seeded app (default http://localhost:3000).
//   1. A saved passport number never reaches the browser (HTML or RSC payloads) on any page.
//   2. The database holds it only as ciphertext.
//   3. A second couple cannot see the first couple's data.
// Usage: BASE_URL=http://localhost:3000 node e2e/privacy-and-isolation.mjs
import { createRequire } from "node:module";
// Playwright is not a project dependency; use whichever copy is installed (project or global, via NODE_PATH).
const { chromium } = createRequire(import.meta.url)("playwright");
import { PrismaClient } from "@prisma/client";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const SECRET = `ZX${Date.now().toString().slice(-8)}`;
const PAGES = ["/overview", "/map", "/countries", "/countries/jpn", "/destinations", "/itinerary", "/itinerary/1", "/bucket-list", "/experiences", "/budget", "/journal", "/documents", "/achievements", "/settings"];
let failures = 0;
const check = (ok, msg) => { console.log(`${ok ? "✔" : "✘"} ${msg}`); if (!ok) failures++; };

const browser = await chromium.launch();
const db = new PrismaClient();
try {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const bodies = [];
  page.on("response", async (r) => {
    const ct = r.headers()["content-type"] ?? "";
    if (r.url().startsWith(BASE) && /text|json|x-component/.test(ct)) bodies.push(await r.text().catch(() => ""));
  });

  await page.goto(`${BASE}/login`);
  await page.fill("#email", "aria@example.com");
  await page.fill("#password", "worldisours");
  await Promise.all([page.waitForURL("**/overview"), page.click("button[type=submit]")]);

  await page.goto(`${BASE}/settings`);
  await page.fill("#pp-n", SECRET);
  await page.getByRole("button", { name: "Save passport" }).click();
  await page.waitForSelector("text=Saved");

  for (const p of PAGES) {
    await page.goto(`${BASE}${p}`, { waitUntil: "networkidle" });
    bodies.push(await page.content());
  }
  check(!bodies.some((b) => b.includes(SECRET)), `passport number absent from ${bodies.length} responses across ${PAGES.length} pages`);
  check(bodies.some((b) => b.includes(SECRET.slice(-4))), "only the last four digits are shown");

  const aria = await db.user.findUniqueOrThrow({ where: { email: "aria@example.com" } });
  check(!!aria.passportNumberEnc && !aria.passportNumberEnc.includes(SECRET), "database stores ciphertext, not the number");

  // Isolation: a brand-new couple sees none of Aria & Leo's data.
  const other = await browser.newContext();
  const p2 = await other.newPage();
  const email = `iso${Date.now()}@example.com`;
  await p2.goto(`${BASE}/register`);
  await p2.fill("#name", "Tester");
  await p2.fill("#email", email);
  await p2.fill("#password", "a-long-password-123");
  await p2.fill("#workspaceName", "Isolation test");
  await Promise.all([p2.waitForURL("**/overview", { timeout: 60000 }), p2.click("button[type=submit]")]);
  await p2.goto(`${BASE}/journal`, { waitUntil: "networkidle" });
  check(!(await p2.content()).includes("Green fire"), "other couple cannot see the demo journal");
  await p2.goto(`${BASE}/budget`, { waitUntil: "networkidle" });
  check(!(await p2.content()).includes("Hakone Ginyu"), "other couple cannot see the demo expenses");
  await p2.goto(`${BASE}/itinerary`, { waitUntil: "networkidle" });
  check(/195\s*of 195 planned exactly once/.test(await p2.innerText("body")), "new couple gets a complete default plan");

  const u = await db.user.findUniqueOrThrow({ where: { email } });
  await db.coupleWorkspace.delete({ where: { id: u.workspaceId } });
  await db.user.delete({ where: { id: u.id } });
} finally {
  await db.user.update({ where: { email: "aria@example.com" }, data: { passportNumberEnc: null, passportLast4: "4821" } }).catch(() => {});
  await db.$disconnect();
  await browser.close();
}
console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
process.exit(failures ? 1 : 0);
