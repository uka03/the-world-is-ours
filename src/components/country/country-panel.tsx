"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { ThumbsUp, ThumbsDown, Upload, ExternalLink, Loader2 } from "lucide-react";
import type { CountryDetail } from "@/app/actions/countries";
import { saveCountryNotes, setCountryStatus, uploadCountryPhoto } from "@/app/actions/countries";
import { vote } from "@/app/actions/social";
import { ActionForm, Field, Submit } from "@/components/ui/form";
import { Photo } from "@/components/ui/photo";
import { Comments } from "@/components/social/comments";
import { STATUS_META, type VisitStatus } from "./status";
import { cn, fmtDate } from "@/lib/utils";

export function CountryPanel({ detail, onChanged, myName }: { detail: CountryDetail; onChanged: () => void; myName?: string }) {
  const [pending, start] = useTransition();
  const [status, setStatus] = useState(detail.status);
  const setS = (s: VisitStatus | null) =>
    start(async () => {
      setStatus(s);
      await setCountryStatus(detail.iso3, s);
      onChanged();
    });
  const myVote = detail.votes.find((v) => v.mine)?.value ?? 0;
  const score = detail.votes.reduce((s, v) => s + v.value, 0);

  return (
    <div className="space-y-8">
      <div className="flex items-start gap-4">
        <span className="text-[56px] leading-none" aria-hidden>{detail.flag}</span>
        <div>
          <p className="text-[13px] text-muted">{detail.continent === detail.subregion ? detail.continent : `${detail.continent} · ${detail.subregion}`}</p>
          <p className="font-display text-[34px] leading-none">{detail.name}</p>
          <p className="mt-1 text-[14px] text-muted">{detail.officialName}</p>
        </div>
      </div>

      <div>
        <p className="label">Our status</p>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Country status">
          {(["DREAM", "PLANNED", "VISITED"] as const).map((s) => (
            <button key={s} role="radio" aria-checked={status === s} disabled={pending} onClick={() => setS(status === s ? null : s)}
              className={cn("flex min-h-11 items-center justify-center gap-2 rounded-[4px] border px-2 text-[13px] font-semibold transition", status === s ? "border-transparent" : "border-sand bg-white hover:border-gold")}
              style={status === s ? { background: STATUS_META[s].color, color: STATUS_META[s].text } : undefined}>
              <span className="size-2.5 rounded-full" style={{ background: STATUS_META[s].color }} />
              {s === "DREAM" ? "Dream" : STATUS_META[s].label}
            </button>
          ))}
        </div>
        <p className="mt-2 flex items-center gap-2 text-[13px] text-muted">
          {pending ? <Loader2 className="size-3.5 animate-spin" /> : null}
          {status ? (status === "VISITED" ? `Visited ${fmtDate(detail.visitedAt || new Date(), "long")}` : STATUS_META[status].label) : "Not planned yet. Tap a status to set it; tap again to clear."}
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-y border-sand py-5 text-[14px]">
        <div><dt className="text-muted">Capital</dt><dd className="font-semibold">{detail.capital || "—"}</dd></div>
        <div><dt className="text-muted">Best time to visit</dt><dd className="font-semibold">{detail.bestTime}</dd></div>
        <div><dt className="text-muted">Estimated budget</dt><dd className="font-semibold">${detail.dailyBudgetUsd}/day for two <span className="font-normal text-muted">· ${(detail.dailyBudgetUsd * 14).toLocaleString()} for 2 weeks</span></dd></div>
        <div><dt className="text-muted">Languages · currency</dt><dd className="font-semibold">{detail.languages.slice(0, 4).join(", ")} · {detail.currencies.join(", ")}</dd></div>
        {detail.plannedStops.length ? (
          <div className="col-span-2"><dt className="text-muted">In our itinerary</dt><dd className="font-semibold">
            {detail.plannedStops.map((s, i) => (
              <Link key={i} href={`/itinerary/${s.year}`} className="mr-3 underline decoration-gold underline-offset-4">Year {s.year}{s.arrival ? `, ${fmtDate(s.arrival)}–${fmtDate(s.departure)}` : ""}</Link>
            ))}
          </dd></div>
        ) : null}
      </dl>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <h3 className="text-[22px]">Famous landmarks</h3>
          <ul className="mt-2 space-y-1 text-[14px]">{detail.landmarks.map((l) => <li key={l}>{l}</li>)}</ul>
        </div>
        <div>
          <h3 className="text-[22px]">Traditional food</h3>
          <ul className="mt-2 space-y-1 text-[14px]">{detail.foods.map((l) => <li key={l}>{l}</li>)}</ul>
        </div>
        <div className="sm:col-span-2">
          <h3 className="text-[22px]">Local experiences</h3>
          <p className="mt-2 text-[14px]">{detail.localExperience}. <Link className="text-gold-deep underline underline-offset-4" href={`/experiences?country=${detail.iso3}`}>{detail.experiences} experiences in {detail.name}</Link></p>
        </div>
      </div>

      {detail.destinations.length ? (
        <div>
          <h3 className="text-[22px]">Destinations</h3>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {detail.destinations.map((d) => (
              <Link key={d.slug} href={`/destinations?q=${encodeURIComponent(d.name)}`} className="group relative aspect-[4/3] overflow-hidden rounded-[4px]">
                <Photo src={d.imageUrl} alt={d.name} label={d.name} className="transition group-hover:scale-105" />
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy/80 p-2 text-[13px] text-ivory">{d.name}</span>
              </Link>
            ))}
          </div>
        </div>
      ) : null}

      <div>
        <h3 className="text-[22px]">Our notes</h3>
        <ActionForm action={saveCountryNotes} onSuccess={onChanged} className="mt-3 space-y-3">
          <input type="hidden" name="iso3" value={detail.iso3} />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Visit date" name="visitedAt"><input id="visitedAt" type="date" name="visitedAt" defaultValue={detail.visitedAt} className="field" /></Field>
            <Field label="Our budget (USD)" name="budgetUsd"><input id="budgetUsd" type="number" min={0} name="budgetUsd" defaultValue={detail.budgetUsd ?? ""} placeholder={String(detail.dailyBudgetUsd * 14)} className="field" /></Field>
          </div>
          <Field label="Personal notes" name="notes"><textarea id="notes" name="notes" rows={3} defaultValue={detail.notes} className="field" placeholder="Why we want to go, who to meet, what to eat…" /></Field>
          <Submit variant="navy">Save notes</Submit>
        </ActionForm>
      </div>

      <div>
        <h3 className="text-[22px]">Photos &amp; memories</h3>
        {detail.media.length ? (
          <div className="mt-3 grid grid-cols-3 gap-2">
            {detail.media.map((m) => m.kind === "VIDEO"
              ? <video key={m.id} src={m.url} controls className="aspect-square w-full rounded-[4px] bg-navy object-cover" />
              // eslint-disable-next-line @next/next/no-img-element
              : <img key={m.id} src={m.url} alt={m.caption ?? detail.name} className="aspect-square w-full rounded-[4px] object-cover" />)}
          </div>
        ) : <p className="mt-2 text-[14px] text-muted">No photos yet.</p>}
        <ActionForm action={uploadCountryPhoto} onSuccess={onChanged} resetOnSuccess className="mt-3 flex flex-wrap items-center gap-2">
          <input type="hidden" name="iso3" value={detail.iso3} />
          <label className="btn-ghost cursor-pointer"><Upload className="size-4" /> Choose files
            <input type="file" name="file" accept="image/*,video/mp4,video/quicktime,video/webm" multiple className="sr-only" />
          </label>
          <input name="caption" placeholder="Caption (optional)" className="field max-w-[220px]" />
          <Submit variant="navy">Upload</Submit>
        </ActionForm>
        <p className="mt-2 text-[13px] text-muted">Photos are re-encoded on upload, which removes location metadata.</p>
      </div>

      <div>
        <div className="flex items-center justify-between">
          <h3 className="text-[22px]">Vote &amp; discuss</h3>
          <div className="flex items-center gap-1">
            <VoteButton active={myVote === 1} onClick={() => start(async () => { await vote("country", detail.iso3, myVote === 1 ? 0 : 1); onChanged(); })}><ThumbsUp className="size-4" /></VoteButton>
            <span className="w-8 text-center num text-xl">{score > 0 ? `+${score}` : score}</span>
            <VoteButton active={myVote === -1} onClick={() => start(async () => { await vote("country", detail.iso3, myVote === -1 ? 0 : -1); onChanged(); })}><ThumbsDown className="size-4" /></VoteButton>
          </div>
        </div>
        {detail.votes.length ? <p className="mt-1 text-[13px] text-muted">{detail.votes.map((v) => `${v.name} ${v.value > 0 ? "wants to go" : "is less keen"}`).join(" · ")}</p> : null}
        <div className="mt-4"><Comments kind="country" id={detail.iso3} comments={detail.comments} onChange={onChanged} myName={myName} /></div>
      </div>

      <Link href={`/countries/${detail.iso3.toLowerCase()}`} className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-navy underline decoration-gold underline-offset-4">
        Open full country page <ExternalLink className="size-3.5" />
      </Link>
    </div>
  );
}

function VoteButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-pressed={active} className={cn("grid size-10 place-items-center rounded-full border transition", active ? "border-navy bg-navy text-gold" : "border-sand bg-white hover:border-gold")}>
      {children}
    </button>
  );
}
