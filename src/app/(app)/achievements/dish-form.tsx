"use client";
import { useRouter } from "next/navigation";
import { ActionForm, Submit } from "@/components/ui/form";
import { CountrySelect, type CountryOption } from "@/components/catalog/country-select";
import { logDish } from "@/app/actions/profile";

export function DishForm({ countries }: { countries: CountryOption[] }) {
  const router = useRouter();
  return (
    <ActionForm action={logDish} resetOnSuccess onSuccess={() => router.refresh()} className="mt-5 grid gap-2 sm:grid-cols-[1.4fr_1.2fr_90px_auto]">
      <label className="sr-only" htmlFor="dish">Dish</label>
      <input id="dish" name="name" required placeholder="Khachapuri" className="field" />
      <label className="sr-only" htmlFor="dish-iso3">Country</label>
      <CountrySelect countries={countries} id="dish-iso3" />
      <label className="sr-only" htmlFor="dish-rating">Rating</label>
      <select id="dish-rating" name="rating" defaultValue="5" className="field">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)}</option>)}</select>
      <input type="hidden" name="triedAt" value={new Date().toISOString().slice(0, 10)} />
      <Submit variant="navy">Log dish</Submit>
    </ActionForm>
  );
}
