"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search, Plus, Check, Clock, Wallet, CalendarDays, ThumbsUp, Heart } from "lucide-react";
import { Photo } from "@/components/ui/photo";
import { Dialog } from "@/components/ui/dialog";
import { ActionForm, Field, Submit } from "@/components/ui/form";
import { CountrySelect, type CountryOption } from "@/components/catalog/country-select";
import { DEST_CATEGORY_LABEL, type DestCat } from "@/lib/data/catalog";
import { toggleBucket, createDestination } from "@/app/actions/bucket";
import { vote } from "@/app/actions/social";
import { cn } from "@/lib/utils";

type Item = { id: string; slug: string; name: string; category: DestCat; tags: DestCat[]; description: string; imageUrl: string; bestSeason: string; durationDays: number; budgetUsd: number; custom: boolean; country: CountryOption; continent: string; continentName: string; inBucket: boolean; score: number; myVote: number };
type Sort = "featured" | "budget-asc" | "budget-desc" | "duration" | "name" | "votes";

export function DestinationExplorer({ items, countries, initialQuery, initialCategory }: { items: Item[]; countries: CountryOption[]; initialQuery: string; initialCategory: string }) {
  const router = useRouter();
  const [q, setQ] = useState(initialQuery);
  const [cat, setCat] = useState(initialCategory);
  const [cont, setCont] = useState("ALL");
  const [maxBudget, setMaxBudget] = useState(0);
  const [sort, setSort] = useState<Sort>("featured");
  const [onlyBucket, setOnlyBucket] = useState(false);
  const [bucket, setBucket] = useState(() => new Set(items.filter((i) => i.inBucket).map((i) => i.id)));
  const [adding, setAdding] = useState(false);
  const [, start] = useTransition();

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    const out = items.filter((i) =>
      (cat === "ALL" || i.tags.includes(cat as DestCat)) &&
      (cont === "ALL" || i.continent === cont) &&
      (!maxBudget || i.budgetUsd <= maxBudget) &&
      (!onlyBucket || bucket.has(i.id)) &&
      (!t || `${i.name} ${i.country.name} ${i.description}`.toLowerCase().includes(t)));
    const by: Record<Sort, (a: Item, b: Item) => number> = {
      featured: (a, b) => Number(!!b.imageUrl) - Number(!!a.imageUrl) || b.score - a.score,
      "budget-asc": (a, b) => a.budgetUsd - b.budgetUsd,
      "budget-desc": (a, b) => b.budgetUsd - a.budgetUsd,
      duration: (a, b) => a.durationDays - b.durationDays,
      name: (a, b) => a.name.localeCompare(b.name),
      votes: (a, b) => b.score - a.score,
    };
    return out.sort(by[sort]);
  }, [items, q, cat, cont, maxBudget, sort, onlyBucket, bucket]);

  const toggle = (id: string) => {
    setBucket((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
    start(async () => { await toggleBucket("destination", id); });
  };

  return (
    <div className="px-5 pb-16 sm:px-8 lg:px-12">
      <div className="flex flex-col gap-3 border-y border-sand py-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <label htmlFor="dq" className="sr-only">Search destinations</label>
            <input id="dq" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search destinations or countries" className="field pl-9" />
          </div>
          <label htmlFor="dcont" className="sr-only">Continent</label>
          <select id="dcont" value={cont} onChange={(e) => setCont(e.target.value)} className="field w-auto">
            <option value="ALL">All continents</option>
            {[["AS", "Asia"], ["EU", "Europe"], ["AF", "Africa"], ["NA", "North America"], ["SA", "South America"], ["OC", "Oceania"]].map(([c, n]) => <option key={c} value={c}>{n}</option>)}
          </select>
          <label htmlFor="dbudget" className="sr-only">Budget</label>
          <select id="dbudget" value={maxBudget} onChange={(e) => setMaxBudget(+e.target.value)} className="field w-auto">
            <option value={0}>Any budget</option>
            <option value={1000}>Under $1,000</option>
            <option value={3000}>Under $3,000</option>
            <option value={6000}>Under $6,000</option>
          </select>
          <label htmlFor="dsort" className="sr-only">Sort</label>
          <select id="dsort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="field w-auto">
            <option value="featured">Featured</option>
            <option value="votes">Most wanted by us</option>
            <option value="budget-asc">Budget: low to high</option>
            <option value="budget-desc">Budget: high to low</option>
            <option value="duration">Shortest first</option>
            <option value="name">A–Z</option>
          </select>
          <button onClick={() => setOnlyBucket((v) => !v)} className={cn("chip", onlyBucket && "chip-on")} aria-pressed={onlyBucket}><Heart className="size-3.5" /> On our list ({bucket.size})</button>
          <button onClick={() => setAdding(true)} className="btn-navy ml-auto"><Plus className="size-4" /> Add destination</button>
        </div>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {(["ALL", ...Object.keys(DEST_CATEGORY_LABEL)] as (DestCat | "ALL")[]).map((c) => (
            <button key={c} onClick={() => setCat(c)} className={cn("chip shrink-0", cat === c && "chip-on")}>{c === "ALL" ? "Everything" : DEST_CATEGORY_LABEL[c]}</button>
          ))}
        </div>
      </div>

      <p className="mt-5 text-[14px] text-muted">{list.length} destinations</p>
      <ul className="mt-4 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((d) => (
          <li key={d.id} className="group flex flex-col">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[6px] bg-ocean">
              <Photo src={d.imageUrl} alt={d.name} label={d.name} className="transition duration-700 group-hover:scale-[1.04]" />
              <span className="absolute left-3 top-3 rounded-full bg-ivory/95 px-2.5 py-1 text-[12px] font-semibold text-navy">{DEST_CATEGORY_LABEL[d.category]}</span>
              {d.custom ? <span className="absolute right-3 top-3 rounded-full bg-gold px-2.5 py-1 text-[12px] font-semibold text-navy">Ours</span> : null}
            </div>
            <div className="mt-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-[28px]">{d.name}</h3>
                <p className="mt-1 text-[14px] text-muted">{d.country.flag} {d.country.name} · {d.continentName}</p>
              </div>
              <button onClick={() => start(async () => { await vote("destination", d.id, d.myVote === 1 ? 0 : 1); router.refresh(); })} aria-pressed={d.myVote === 1} className={cn("flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1.5 text-[13px]", d.myVote === 1 ? "border-navy bg-navy text-gold" : "border-sand hover:border-gold")} title="We want to go">
                <ThumbsUp className="size-3.5" /> {d.score}
              </button>
            </div>
            <p className="mt-2 line-clamp-2 text-[14px] text-muted">{d.description}</p>
            <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-sand pt-3 text-[13px]">
              <div><dt className="flex items-center gap-1 text-muted"><CalendarDays className="size-3.5" /> Season</dt><dd className="font-semibold">{d.bestSeason}</dd></div>
              <div><dt className="flex items-center gap-1 text-muted"><Clock className="size-3.5" /> Stay</dt><dd className="font-semibold">{d.durationDays} days</dd></div>
              <div><dt className="flex items-center gap-1 text-muted"><Wallet className="size-3.5" /> For two</dt><dd className="font-semibold tabular-nums">${d.budgetUsd.toLocaleString()}</dd></div>
            </dl>
            <button onClick={() => toggle(d.id)} className={cn("mt-4", bucket.has(d.id) ? "btn-navy" : "btn-ghost")} aria-pressed={bucket.has(d.id)}>
              {bucket.has(d.id) ? <><Check className="size-4 text-gold" /> On our bucket list</> : <><Plus className="size-4" /> Add to Bucket List</>}
            </button>
          </li>
        ))}
      </ul>
      {!list.length ? <p className="py-16 text-center text-muted">Nothing matches those filters yet.</p> : null}

      <Dialog open={adding} onOpenChange={setAdding} title="Add a destination" description="It goes straight onto our bucket list.">
        <ActionForm action={createDestination} onSuccess={() => { setAdding(false); router.refresh(); }} className="space-y-4">
          <Field label="Name" name="name"><input id="name" name="name" required className="field" placeholder="Faroe Islands sea cliffs" /></Field>
          <Field label="Country" name="iso3"><CountrySelect countries={countries} required /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category" name="category">
              <select id="category" name="category" className="field">{Object.entries(DEST_CATEGORY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            </Field>
            <Field label="Best season" name="bestSeason"><input id="bestSeason" name="bestSeason" className="field" placeholder="Jun–Aug" /></Field>
            <Field label="Days" name="durationDays"><input id="durationDays" name="durationDays" type="number" min={1} defaultValue={3} className="field" /></Field>
            <Field label="Budget for two (USD)" name="budgetUsd"><input id="budgetUsd" name="budgetUsd" type="number" min={0} defaultValue={1000} className="field" /></Field>
          </div>
          <Field label="Photo URL (https, optional)" name="imageUrl"><input id="imageUrl" name="imageUrl" type="url" className="field" /></Field>
          <Field label="Why it's special" name="description"><textarea id="description" name="description" rows={3} className="field" /></Field>
          <Submit>Add destination</Submit>
        </ActionForm>
      </Dialog>
    </div>
  );
}
