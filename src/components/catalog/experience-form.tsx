"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { ActionForm, Field, Submit } from "@/components/ui/form";
import { CountrySelect, type CountryOption } from "./country-select";
import { createExperience } from "@/app/actions/bucket";
import { DIFFICULTY_LABEL, EXP_CATEGORY_LABEL } from "./experience-meta";

export function NewExperienceButton({ countries, variant = "navy" }: { countries: CountryOption[]; variant?: "navy" | "ghost" }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  return (
    <Dialog open={open} onOpenChange={setOpen} title="Create an experience" description="Your own idea, added straight to the bucket list."
      trigger={<button className={variant === "navy" ? "btn-navy" : "btn-ghost"}><Plus className="size-4" /> Custom experience</button>}>
      <ActionForm action={createExperience} onSuccess={() => { setOpen(false); router.refresh(); }} className="space-y-4">
        <Field label="Experience" name="title"><input id="title" name="title" required className="field" placeholder="Learn to tango in Buenos Aires" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Destination" name="destination"><input id="destination" name="destination" required className="field" placeholder="San Telmo" /></Field>
          <Field label="Country" name="iso3"><CountrySelect countries={countries} /></Field>
          <Field label="Category" name="category"><select id="category" name="category" className="field">{Object.entries(EXP_CATEGORY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Difficulty" name="difficulty"><select id="difficulty" name="difficulty" className="field">{Object.entries(DIFFICULTY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Cost for two (USD)" name="estCostUsd"><input id="estCostUsd" name="estCostUsd" type="number" min={0} defaultValue={200} className="field" /></Field>
          <Field label="Best season" name="bestSeason"><input id="bestSeason" name="bestSeason" className="field" placeholder="Year-round" /></Field>
        </div>
        <Field label="Photo URL (https, optional)" name="imageUrl"><input id="imageUrl" name="imageUrl" type="url" className="field" /></Field>
        <Submit>Create and add to list</Submit>
      </ActionForm>
    </Dialog>
  );
}
