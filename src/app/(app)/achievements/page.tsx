import { requireWorkspace } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { getCountries, getProgress, syncAchievements } from "@/lib/server/queries";
import { PageHeader, Section } from "@/components/shell/page-header";
import { DishForm } from "./dish-form";
import { cn, fmtDate } from "@/lib/utils";

export const metadata = { title: "Achievements · The World Is Ours" };

const TIER = {
  bronze: { ring: "#B98F5A", fill: "#F3E9DC" },
  silver: { ring: "#9AA3AB", fill: "#EEF0F2" },
  gold: { ring: "#C7A66A", fill: "#F6EEDC" },
  platinum: { ring: "#19344A", fill: "#E4EAEF" },
} as const;

function Badge({ title, value, threshold, earned, tier, ratio }: { title: string; value: number; threshold: number; earned: boolean; tier: keyof typeof TIER; ratio: number }) {
  const t = TIER[tier];
  const r = 52;
  const c = 2 * Math.PI * r;
  const short = threshold >= 100 ? String(threshold) : title.match(/\d+/)?.[0] ?? (title.includes("Continent") ? "◎" : "★");
  return (
    <svg viewBox="0 0 128 128" className={cn("size-28", !earned && "opacity-90")} aria-hidden>
      <circle cx="64" cy="64" r="60" fill={earned ? t.fill : "#F2F0EA"} />
      <circle cx="64" cy="64" r={r} fill="none" stroke="#E6DED0" strokeWidth="5" />
      <circle cx="64" cy="64" r={r} fill="none" stroke={earned ? t.ring : "#C7A66A"} strokeWidth="5" strokeLinecap="round" strokeDasharray={`${c * ratio} ${c}`} transform="rotate(-90 64 64)" />
      {earned ? <circle cx="64" cy="64" r="44" fill="none" stroke={t.ring} strokeWidth="1" strokeDasharray="2 3" /> : null}
      <text x="64" y="74" textAnchor="middle" fontFamily="Cormorant Garamond, serif" fontSize={short.length > 2 ? 30 : 36} fontWeight="600" fill={earned ? "#101C2C" : "#9AA3AB"}>{short}</text>
      {!earned ? <text x="64" y="96" textAnchor="middle" fontSize="11" fill="#5B6672" fontFamily="Manrope Variable, sans-serif">{Math.min(value, threshold)}/{threshold}</text> : null}
    </svg>
  );
}

export default async function AchievementsPage() {
  const { workspaceId } = await requireWorkspace();
  await syncAchievements(workspaceId);
  const [{ achievements, progress }, unlocks, visits, dishes, countries] = await Promise.all([
    getProgress(workspaceId),
    db.workspaceAchievement.findMany({ where: { workspaceId }, include: { achievement: true }, orderBy: { unlockedAt: "asc" } }),
    db.countryVisit.findMany({ where: { workspaceId, status: "VISITED" }, orderBy: { visitedAt: "asc" }, include: { country: { select: { name: true, flag: true } } } }),
    db.dishLog.findMany({ where: { workspaceId }, orderBy: [{ triedAt: "desc" }, { name: "asc" }], take: 40, include: { country: { select: { flag: true } } } }),
    getCountries(),
  ]);
  const unlockedAt = Object.fromEntries(unlocks.map((u) => [u.achievement.code, u.unlockedAt]));

  // A milestone timeline built from real visit dates
  const marks = [1, 10, 25, 50, 100, 150, 195];
  const timeline = [
    ...marks.filter((m) => visits.length >= m).map((m) => ({ date: visits[m - 1].visitedAt!, title: m === 1 ? "First country" : `Country number ${m}`, sub: `${visits[m - 1].country.flag} ${visits[m - 1].country.name}` })),
    ...achievements.filter((a) => a.earned && !a.code.startsWith("countries") && a.code !== "first-country").map((a) => ({ date: unlockedAt[a.code] ?? new Date(), title: a.title, sub: a.description })),
  ].sort((a, b) => a.date.getTime() - b.date.getTime());
  const earned = achievements.filter((a) => a.earned).length;

  return (
    <>
      <PageHeader eyebrow={`${earned} of ${achievements.length} collected`} title="Achievements" intro={`${progress.countries} countries, ${progress.continents} continents completed, ${progress.bucket} experiences lived and ${progress.dishes} traditional dishes tasted.`} />
      <Section>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-7">
          {achievements.map((a) => (
            <li key={a.code} className="flex flex-col items-center text-center">
              <Badge {...a} tier={a.tier} />
              <p className={cn("mt-3 font-display text-[20px] leading-tight", !a.earned && "text-muted")}>{a.title}</p>
              <p className="mt-1 max-w-[180px] text-[13px] text-muted">{a.earned ? (unlockedAt[a.code] ? `Unlocked ${fmtDate(unlockedAt[a.code], "long")}` : a.description) : a.description}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section className="mt-16 grid gap-12 pb-16 lg:grid-cols-2">
        <div>
          <h2 className="text-[32px]">Milestones</h2>
          <ol className="relative mt-6 border-l border-sand pl-6">
            {timeline.map((t, i) => (
              <li key={i} className="relative pb-7">
                <span className="absolute -left-[31px] top-1 size-3 rounded-full border-2 border-ivory bg-gold" />
                <p className="text-[13px] text-gold-deep">{fmtDate(t.date, "long")}</p>
                <p className="font-display text-[22px] leading-tight">{t.title}</p>
                <p className="text-[14px] text-muted">{t.sub}</p>
              </li>
            ))}
            {!timeline.length ? <li className="text-muted">Mark a country as visited to start the timeline.</li> : null}
          </ol>
        </div>
        <div>
          <h2 className="text-[32px]">Traditional dishes</h2>
          <p className="mt-1 text-[14px] text-muted">{progress.dishes} of 500 toward the big one.</p>
          <div className="mt-3 h-1.5 rounded-full bg-sand"><div className="h-full rounded-full bg-gold" style={{ width: `${Math.min(100, (progress.dishes / 500) * 100)}%` }} /></div>
          <DishForm countries={countries.map((c) => ({ iso3: c.iso3, name: c.name, flag: c.flag }))} />
          <ul className="mt-5 flex flex-wrap gap-2">
            {dishes.map((d) => <li key={d.id} className="chip">{d.country?.flag} {d.name}{d.rating ? <span className="text-gold-deep">{"★".repeat(d.rating)}</span> : null}</li>)}
          </ul>
        </div>
      </Section>
    </>
  );
}
