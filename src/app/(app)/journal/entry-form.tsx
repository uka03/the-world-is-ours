"use client";
import { useState } from "react";
import { LocateFixed } from "lucide-react";
import { ActionForm, Field, Submit } from "@/components/ui/form";
import { CountrySelect, type CountryOption } from "@/components/catalog/country-select";
import { MOODS } from "@/components/journal-meta";
import { saveJournalEntry } from "@/app/actions/journal";
import { cn } from "@/lib/utils";

export type EntryDefaults = { id?: string; date: string; title: string; body: string; iso3: string; locationName: string; lat: string; lng: string; mood: keyof typeof MOODS; isFavorite: boolean };

export function EntryForm({ countries, defaults }: { countries: CountryOption[]; defaults: EntryDefaults }) {
  const [lat, setLat] = useState(defaults.lat);
  const [lng, setLng] = useState(defaults.lng);
  const [mood, setMood] = useState(defaults.mood);
  const [geo, setGeo] = useState<string | null>(null);
  const locate = () => {
    if (!navigator.geolocation) return setGeo("Location isn't available in this browser.");
    setGeo("Finding you…");
    navigator.geolocation.getCurrentPosition(
      (p) => { setLat(p.coords.latitude.toFixed(4)); setLng(p.coords.longitude.toFixed(4)); setGeo("Location added."); },
      () => setGeo("Couldn't get your location. Enter it by hand."),
      { timeout: 10000 },
    );
  };
  return (
    <ActionForm action={saveJournalEntry} className="space-y-5">
      {defaults.id ? <input type="hidden" name="id" value={defaults.id} /> : null}
      <Field label="Title" name="title"><input id="title" name="title" required defaultValue={defaults.title} className="field font-display text-[24px]" placeholder="The day the sky turned green" /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date" name="date"><input id="date" type="date" name="date" required defaultValue={defaults.date} className="field" /></Field>
        <Field label="Country" name="iso3"><CountrySelect countries={countries} defaultValue={defaults.iso3} /></Field>
      </div>
      <div>
        <Field label="Place" name="locationName"><input id="locationName" name="locationName" defaultValue={defaults.locationName} className="field" placeholder="Jökulsárlón, Iceland" /></Field>
        <div className="mt-2 grid grid-cols-[1fr_1fr_auto] items-end gap-2">
          <Field label="Latitude" name="lat"><input id="lat" name="lat" value={lat} onChange={(e) => setLat(e.target.value)} inputMode="decimal" className="field" /></Field>
          <Field label="Longitude" name="lng"><input id="lng" name="lng" value={lng} onChange={(e) => setLng(e.target.value)} inputMode="decimal" className="field" /></Field>
          <button type="button" onClick={locate} className="btn-ghost"><LocateFixed className="size-4" /> Here</button>
        </div>
        <p className="mt-1 text-[13px] text-muted">{geo ?? "Leave blank to pin the entry at the country's centre."}</p>
      </div>
      <fieldset>
        <legend className="label">Mood</legend>
        <div className="flex flex-wrap gap-2">
          {Object.entries(MOODS).map(([k, v]) => (
            <label key={k} className={cn("chip cursor-pointer", mood === k && "chip-on")}>
              <input type="radio" name="mood" value={k} checked={mood === k} onChange={() => setMood(k as keyof typeof MOODS)} className="sr-only" />
              {v.mark} {v.label}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="The story" name="body"><textarea id="body" name="body" required rows={10} defaultValue={defaults.body} className="field font-display text-[19px] leading-relaxed" /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Photos and videos" name="file"><input id="file" type="file" name="file" multiple accept="image/*,video/mp4,video/quicktime,video/webm" className="field" /></Field>
        <Field label="Caption for these uploads" name="caption"><input id="caption" name="caption" className="field" /></Field>
      </div>
      <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" name="isFavorite" defaultChecked={defaults.isFavorite} className="size-4 accent-[#C7A66A]" /> One of our favourite moments</label>
      <Submit>{defaults.id ? "Save entry" : "Add to the journal"}</Submit>
    </ActionForm>
  );
}
