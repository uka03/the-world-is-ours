import "server-only";
import { cache } from "react";
import { db } from "./db";
import { ACHIEVEMENTS, completedContinents, evaluate } from "@/lib/domain/achievements";

export type MapStatus = "VISITED" | "PLANNED" | "DREAM";

export const getWorkspace = cache(async (workspaceId: string) =>
  db.coupleWorkspace.findUniqueOrThrow({
    where: { id: workspaceId },
    select: { id: true, name: true, inviteCode: true, startDate: true, endDate: true, members: { select: { id: true, name: true, avatarUrl: true }, orderBy: { createdAt: "asc" } } },
  }),
);

export const getCountries = cache(async () =>
  db.country.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true, iso3: true, iso2: true, name: true, capital: true, flag: true, subregion: true, lat: true, lng: true,
      areaKm2: true, bestTime: true, dailyBudgetUsd: true, defaultYear: true, foods: true, localExperience: true,
      continent: { select: { code: true, name: true } },
      landmarks: { select: { name: true }, orderBy: { position: "asc" } },
    },
  }),
);

export const getVisitMap = cache(async (workspaceId: string) => {
  const visits = await db.countryVisit.findMany({ where: { workspaceId }, select: { status: true, visitedAt: true, country: { select: { iso3: true } } } });
  return Object.fromEntries(visits.map((v) => [v.country.iso3, { status: v.status as MapStatus, visitedAt: v.visitedAt }]));
});

export async function getProgress(workspaceId: string) {
  const [countries, visits, bucketDone, dishes, journal, ws] = await Promise.all([
    getCountries(),
    getVisitMap(workspaceId),
    db.bucketListItem.count({ where: { workspaceId, status: "COMPLETED" } }),
    db.dishLog.count({ where: { workspaceId } }),
    db.journalEntry.count({ where: { workspaceId } }),
    getWorkspace(workspaceId),
  ]);
  const visited = new Set(Object.entries(visits).filter(([, v]) => v.status === "VISITED").map(([k]) => k));
  const contMap = Object.fromEntries(countries.filter((c) => c.continent.code !== "AN").map((c) => [c.iso3, c.continent.code]));
  const now = new Date();
  const years = Math.max(0, Math.floor((now.getTime() - ws.startDate.getTime()) / (365.25 * 864e5)));
  const progress = {
    countries: visited.size,
    continents: completedContinents(contMap, visited),
    bucket: bucketDone,
    dishes,
    journal,
    years,
  };
  return { progress, achievements: evaluate(progress), visited };
}

/** Records the unlock date the first time an achievement is earned. */
export async function syncAchievements(workspaceId: string) {
  const { achievements } = await getProgress(workspaceId);
  const earned = achievements.filter((a) => a.earned).map((a) => a.code);
  if (!earned.length) return;
  const defs = await db.achievement.findMany({ where: { code: { in: earned } }, select: { id: true } });
  await db.workspaceAchievement.createMany({ data: defs.map((d) => ({ workspaceId, achievementId: d.id })), skipDuplicates: true });
}

export { ACHIEVEMENTS };
