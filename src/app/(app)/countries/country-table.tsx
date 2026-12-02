"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { STATUS_META, type VisitStatus } from "@/components/country/status";
import { cn, fmtDate } from "@/lib/utils";

type Row = { iso3: string; name: string; flag: string; capital: string; continent: string; continentCode: string; bestTime: string; dailyBudgetUsd: number; years: number[]; status: VisitStatus | null; visitedAt: string | null; landmark: string };
type Sort = "name" | "year" | "budget" | "continent";

export function CountryTable({ rows, continents }: { rows: Row[]; continents: { code: string; name: string }[] }) {
  const [q, setQ] = useState("");
  const [cont, setCont] = useState("ALL");
  const [status, setStatus] = useState<"ALL" | VisitStatus | "NONE">("ALL");
  const [sort, setSort] = useState<Sort>("name");
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return rows
      .filter((r) => cont === "ALL" || r.continentCode === cont)
      .filter((r) => status === "ALL" || (status === "NONE" ? !r.status : r.status === status))
      .filter((r) => !t || r.name.toLowerCase().includes(t) || r.capital.toLowerCase().includes(t) || r.landmark.toLowerCase().includes(t))
      .sort((a, b) =>
        sort === "year" ? (a.years[0] ?? 99) - (b.years[0] ?? 99) || a.name.localeCompare(b.name)
        : sort === "budget" ? a.dailyBudgetUsd - b.dailyBudgetUsd
        : sort === "continent" ? a.continent.localeCompare(b.continent) || a.name.localeCompare(b.name)
        : a.name.localeCompare(b.name));
  }, [rows, q, cont, status, sort]);

  return (
    <div className="px-5 pb-16 sm:px-8 lg:px-12">
      <div className="sticky top-[68px] z-20 -mx-5 flex flex-col gap-3 border-y border-sand bg-ivory/95 px-5 py-3 backdrop-blur sm:-mx-8 sm:px-8 lg:top-0 lg:-mx-12 lg:px-12">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <label htmlFor="cq" className="sr-only">Search</label>
            <input id="cq" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Country, capital or landmark" className="field pl-9" />
          </div>
          <label className="sr-only" htmlFor="csort">Sort</label>
          <select id="csort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="field w-auto">
            <option value="name">Sort: A–Z</option>
            <option value="year">Sort: Itinerary year</option>
            <option value="budget">Sort: Daily budget</option>
            <option value="continent">Sort: Continent</option>
          </select>
          <span className="ml-auto text-[14px] text-muted">{list.length} shown</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {[{ code: "ALL", name: "All" }, ...continents].map((c) => (
            <button key={c.code} onClick={() => setCont(c.code)} className={cn("chip", cont === c.code && "chip-on")}>{c.name}</button>
          ))}
          <span className="mx-1 hidden w-px bg-sand sm:block" />
          {(["ALL", "VISITED", "PLANNED", "DREAM", "NONE"] as const).map((s) => (
            <button key={s} onClick={() => setStatus(s)} className={cn("chip", status === s && "chip-on")}>
              {s !== "ALL" ? <span className="size-2.5 rounded-full" style={{ background: STATUS_META[s].color }} /> : null}
              {s === "ALL" ? "Any status" : s === "DREAM" ? "Dream" : STATUS_META[s].label}
            </button>
          ))}
        </div>
      </div>

      <ul className="mt-2 divide-y divide-sand">
        {list.map((r) => (
          <li key={r.iso3}>
            <Link href={`/countries/${r.iso3.toLowerCase()}`} className="grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-3.5 transition hover:bg-white sm:grid-cols-[40px_minmax(0,1.3fr)_minmax(0,1fr)_110px_110px_130px]">
              <span className="text-[28px] leading-none">{r.flag}</span>
              <span className="min-w-0">
                <span className="block truncate font-display text-[22px] leading-tight">{r.name}</span>
                <span className="block truncate text-[13px] text-muted">{r.capital} · {r.continent}</span>
              </span>
              <span className="hidden truncate text-[14px] text-muted sm:block">{r.landmark}</span>
              <span className="hidden text-[14px] sm:block">{r.years.length ? `Year ${r.years.join(", ")}` : <span className="text-[#a8442a]">Unplanned</span>}</span>
              <span className="hidden whitespace-nowrap text-[14px] tabular-nums sm:block">${r.dailyBudgetUsd}/day</span>
              <span className="justify-self-end">
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-semibold" style={{ background: r.status ? STATUS_META[r.status].color : "#EDEAE3", color: r.status ? STATUS_META[r.status].text : "#5B6672" }}>
                  {r.status === "VISITED" ? `Visited ${fmtDate(r.visitedAt, "month")}` : r.status === "DREAM" ? "Dream" : r.status ? STATUS_META[r.status].label : "Not planned"}
                </span>
              </span>
            </Link>
          </li>
        ))}
        {!list.length ? <li className="py-16 text-center text-muted">No countries match. Try clearing a filter.</li> : null}
      </ul>
    </div>
  );
}
