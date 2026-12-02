"use client";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { DIFFICULTY_LABEL, EXP_CATEGORY_LABEL } from "@/components/catalog/experience-meta";
import type { CountryOption } from "@/components/catalog/country-select";
import { cn } from "@/lib/utils";

export function ExperienceFilters({ countries }: { countries: CountryOption[] }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const set = (k: string, v: string) => {
    const n = new URLSearchParams(sp);
    if (v) n.set(k, v); else n.delete(k);
    n.delete("page");
    router.replace(`${path}?${n}`, { scroll: false });
  };
  useEffect(() => {
    const t = setTimeout(() => { if ((sp.get("q") ?? "") !== q) set("q", q); }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  const cat = sp.get("cat") ?? "";
  return (
    <div className="flex flex-col gap-3 border-y border-sand py-4">
      <div className="flex flex-wrap gap-2">
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <label htmlFor="eq" className="sr-only">Search experiences</label>
          <input id="eq" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Northern Lights, sushi, Peru…" className="field pl-9" />
        </div>
        <label htmlFor="ecountry" className="sr-only">Country</label>
        <select id="ecountry" value={sp.get("country") ?? ""} onChange={(e) => set("country", e.target.value)} className="field w-auto max-w-[220px]">
          <option value="">All countries</option>
          {countries.map((c) => <option key={c.iso3} value={c.iso3}>{c.flag} {c.name}</option>)}
        </select>
        <label htmlFor="ediff" className="sr-only">Difficulty</label>
        <select id="ediff" value={sp.get("diff") ?? ""} onChange={(e) => set("diff", e.target.value)} className="field w-auto">
          <option value="">Any difficulty</option>
          {Object.entries(DIFFICULTY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <label htmlFor="esort" className="sr-only">Sort</label>
        <select id="esort" value={sp.get("sort") ?? ""} onChange={(e) => set("sort", e.target.value)} className="field w-auto">
          <option value="">Curated first</option>
          <option value="cost-asc">Cost: low to high</option>
          <option value="cost-desc">Cost: high to low</option>
          <option value="az">A–Z</option>
        </select>
      </div>
      <div className="flex flex-wrap gap-2">
        {[["", "All"], ...Object.entries(EXP_CATEGORY_LABEL)].map(([k, v]) => (
          <button key={k} onClick={() => set("cat", k)} className={cn("chip", cat === k && "chip-on")}>{v}</button>
        ))}
      </div>
    </div>
  );
}
