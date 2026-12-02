"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Search, Star } from "lucide-react";
import { MOODS } from "@/components/journal-meta";
import type { CountryOption } from "@/components/catalog/country-select";
import { cn } from "@/lib/utils";

export function JournalFilters({ countries }: { countries: CountryOption[] }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const set = (k: string, v: string) => {
    const n = new URLSearchParams(sp);
    if (v) n.set(k, v); else n.delete(k);
    router.replace(`${path}?${n}`, { scroll: false });
  };
  useEffect(() => {
    const t = setTimeout(() => { if ((sp.get("q") ?? "") !== q) set("q", q); }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  return (
    <div className="flex flex-wrap items-center gap-2 border-y border-sand py-4">
      <div className="relative w-full sm:w-80">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <label htmlFor="jq" className="sr-only">Search memories</label>
        <input id="jq" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search old memories" className="field pl-9" />
      </div>
      <label htmlFor="jc" className="sr-only">Country</label>
      <select id="jc" value={sp.get("country") ?? ""} onChange={(e) => set("country", e.target.value)} className="field w-auto max-w-[220px]">
        <option value="">All countries</option>
        {countries.map((c) => <option key={c.iso3} value={c.iso3}>{c.flag} {c.name}</option>)}
      </select>
      <label htmlFor="jm" className="sr-only">Mood</label>
      <select id="jm" value={sp.get("mood") ?? ""} onChange={(e) => set("mood", e.target.value)} className="field w-auto">
        <option value="">Any mood</option>
        {Object.entries(MOODS).map(([k, v]) => <option key={k} value={k}>{v.mark} {v.label}</option>)}
      </select>
      <button onClick={() => set("fav", sp.get("fav") ? "" : "1")} aria-pressed={!!sp.get("fav")} className={cn("chip", sp.get("fav") && "chip-on")}><Star className="size-3.5" /> Favourites</button>
    </div>
  );
}
