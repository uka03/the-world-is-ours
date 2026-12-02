"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { addCountryToYear } from "@/app/actions/itinerary";

export function QuickAdd({ iso3, label, suggested }: { iso3: string; label: string; suggested: number }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button disabled={pending} onClick={() => start(async () => { await addCountryToYear(iso3, suggested); router.refresh(); })} className="chip" title={`Add to Year ${suggested}`}>
      {label} <span className="flex items-center text-gold-deep"><Plus className="size-3.5" />Y{suggested}</span>
    </button>
  );
}
