"use client";
import { useState, useTransition } from "react";
import { Check, Plus } from "lucide-react";
import { toggleBucket } from "@/app/actions/bucket";
import { cn } from "@/lib/utils";

export function BucketToggle({ kind, id, initial, className }: { kind: "experience" | "destination"; id: string; initial: boolean; className?: string }) {
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <button disabled={pending} aria-pressed={on} onClick={() => { setOn(!on); start(async () => { const r = await toggleBucket(kind, id); setOn(r.added); }); }}
      className={cn(on ? "btn-navy" : "btn-ghost", "min-h-10 px-3 text-[13px]", className)}>
      {on ? <><Check className="size-4 text-gold" /> On our list</> : <><Plus className="size-4" /> Bucket list</>}
    </button>
  );
}
