"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle, Trash2, MessageCircle, Camera } from "lucide-react";
import { Photo } from "@/components/ui/photo";
import { Dialog } from "@/components/ui/dialog";
import { ActionForm, Field, Submit } from "@/components/ui/form";
import { Comments, type CommentView } from "@/components/social/comments";
import { removeBucketItem, saveBucketItem, setBucketStatus } from "@/app/actions/bucket";
import { DIFFICULTY_LABEL } from "@/components/catalog/experience-meta";
import { cn, fmtDate } from "@/lib/utils";

export type BucketView = {
  id: string; title: string; destination: string; country: string; category: string; group: string; image: string | null; cost: number;
  difficulty: keyof typeof DIFFICULTY_LABEL | null; season: string; status: "PLANNED" | "COMPLETED"; completedAt: string; notes: string; addedBy: string | null;
  media: { id: string; url: string; kind: "IMAGE" | "VIDEO" }[]; comments: CommentView[];
};

const GROUPS = [["NATURE", "Nature"], ["ADVENTURE", "Adventure"], ["CULTURE", "Culture"], ["FOOD", "Food"], ["ROMANCE", "Romance"]] as const;

export function BucketBoard({ items, myName }: { items: BucketView[]; myName: string }) {
  const router = useRouter();
  const [tab, setTab] = useState<"ALL" | "PLANNED" | "COMPLETED">("ALL");
  const [group, setGroup] = useState("ALL");
  const [open, setOpen] = useState<string | null>(null);
  const [, start] = useTransition();
  const list = useMemo(() => items.filter((i) => (tab === "ALL" || i.status === tab) && (group === "ALL" || i.group === group)), [items, tab, group]);
  const current = items.find((i) => i.id === open);

  return (
    <div className="px-5 pb-16 sm:px-8 lg:px-12">
      {/* Progress by category */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[6px] border border-sand bg-sand sm:grid-cols-5">
        {GROUPS.map(([k, label]) => {
          const all = items.filter((i) => i.group === k);
          const d = all.filter((i) => i.status === "COMPLETED").length;
          return (
            <button key={k} onClick={() => setGroup(group === k ? "ALL" : k)} className={cn("bg-white px-4 py-4 text-left transition hover:bg-ivory", group === k && "bg-navy text-ivory hover:bg-navy")}>
              <div className="text-[13px] opacity-70">{label}</div>
              <div className="num mt-1 text-[32px] leading-none">{d}<span className="text-[20px] opacity-50"> / {all.length}</span></div>
              <div className="mt-2 h-1 rounded-full bg-sand/70"><div className="h-full rounded-full bg-gold" style={{ width: `${all.length ? (d / all.length) * 100 : 0}%` }} /></div>
            </button>
          );
        })}
      </div>

      <div className="mt-6 flex gap-2">
        {(["ALL", "PLANNED", "COMPLETED"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={cn("chip", tab === t && "chip-on")}>
            {t === "ALL" ? `Everything (${items.length})` : t === "PLANNED" ? `Planned (${items.filter((i) => i.status === "PLANNED").length})` : `Completed (${items.filter((i) => i.status === "COMPLETED").length})`}
          </button>
        ))}
      </div>

      <ul className="mt-6 divide-y divide-sand border-y border-sand">
        {list.map((i) => (
          <li key={i.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 py-4 sm:grid-cols-[auto_120px_minmax(0,1fr)_auto]">
            <button aria-label={i.status === "COMPLETED" ? "Mark as planned" : "Mark as completed"} onClick={() => start(async () => { await setBucketStatus(i.id, i.status === "COMPLETED" ? "PLANNED" : "COMPLETED"); router.refresh(); })}>
              {i.status === "COMPLETED" ? <CheckCircle2 className="size-7 text-gold-deep" strokeWidth={1.6} /> : <Circle className="size-7 text-sand" strokeWidth={1.6} />}
            </button>
            <div className="relative hidden aspect-[4/3] overflow-hidden rounded-[4px] bg-ocean sm:block">
              <Photo src={i.image} alt={i.title} label="" seed={i.title} />
            </div>
            <div className="min-w-0">
              <button onClick={() => setOpen(i.id)} className="text-left">
                <span className={cn("font-display text-[24px] leading-tight hover:text-gold-deep", i.status === "COMPLETED" && "text-muted")}>{i.title}</span>
              </button>
              <p className="text-[13px] text-muted">{i.country || i.destination} · {i.category}{i.difficulty ? ` · ${DIFFICULTY_LABEL[i.difficulty]}` : ""} · {i.season}</p>
              <p className="mt-1 text-[13px]">
                {i.status === "COMPLETED" ? <span className="font-semibold text-gold-deep">Lived {fmtDate(i.completedAt, "long")}</span> : <span className="tabular-nums">≈ ${i.cost.toLocaleString()} for two</span>}
                {i.addedBy ? <span className="text-muted"> · added by {i.addedBy}</span> : null}
                {i.notes ? <span className="text-muted"> · “{i.notes.slice(0, 70)}{i.notes.length > 70 ? "…" : ""}”</span> : null}
              </p>
            </div>
            <div className="col-span-2 flex items-center gap-1 sm:col-span-1">
              <button onClick={() => setOpen(i.id)} className="btn-ghost min-h-10 px-3 text-[13px]"><Camera className="size-4" /> {i.media.length || ""} <MessageCircle className="ml-1 size-4" /> {i.comments.length || ""}</button>
              <button onClick={() => { if (confirm(`Remove “${i.title}” from the list?`)) start(async () => { await removeBucketItem(i.id); router.refresh(); }); }} className="grid size-10 place-items-center rounded-full text-muted hover:bg-sand/50 hover:text-ink" aria-label="Remove"><Trash2 className="size-4" /></button>
            </div>
          </li>
        ))}
        {!list.length ? <li className="py-16 text-center text-muted">Nothing here yet. Add experiences from the catalogue.</li> : null}
      </ul>

      <Dialog side open={!!current} onOpenChange={(v) => !v && setOpen(null)} title={current?.title ?? ""} description={current ? `${current.country || current.destination} · ${current.category}` : undefined}>
        {current ? (
          <div className="space-y-8">
            <div className="relative aspect-[16/9] overflow-hidden rounded-[6px] bg-ocean"><Photo src={current.image} alt={current.title} label={current.destination} seed={current.title} /></div>
            <ActionForm key={current.id} action={saveBucketItem} onSuccess={() => router.refresh()} className="space-y-4">
              <input type="hidden" name="id" value={current.id} />
              <Field label="Completion date" name="completedAt" hint="Set a date to mark it lived; clear it to move it back to planned."><input id="completedAt" type="date" name="completedAt" defaultValue={current.completedAt} className="field" /></Field>
              <Field label="Personal notes" name="notes"><textarea id="notes" name="notes" rows={4} defaultValue={current.notes} className="field" /></Field>
              <Field label="Add photos or videos" name="file"><input id="file" type="file" name="file" multiple accept="image/*,video/mp4,video/quicktime,video/webm" className="field" /></Field>
              <Submit variant="navy">Save</Submit>
            </ActionForm>
            {current.media.length ? (
              <div className="grid grid-cols-3 gap-2">
                {current.media.map((m) => m.kind === "VIDEO"
                  ? <video key={m.id} src={m.url} controls className="aspect-square w-full rounded-[4px] bg-navy object-cover" />
                  // eslint-disable-next-line @next/next/no-img-element
                  : <img key={m.id} src={m.url} alt="" className="aspect-square w-full rounded-[4px] object-cover" />)}
              </div>
            ) : null}
            <div>
              <h3 className="mb-3 text-[22px]">Comments</h3>
              <Comments kind="bucket" id={current.id} comments={current.comments} myName={myName} />
            </div>
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}
