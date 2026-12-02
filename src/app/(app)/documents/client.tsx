"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, ExternalLink, Check, Phone, Mail } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { ActionForm, Field, Submit } from "@/components/ui/form";
import { CountrySelect, type CountryOption } from "@/components/catalog/country-select";
import { addChecklist, addChecklistItem, deleteChecklistItem, deleteContact, deleteDocument, saveContact, saveDocument, toggleChecklistItem } from "@/app/actions/documents";
import { cn, fmtDate } from "@/lib/utils";

type Doc = { id: string; type: string; title: string; status: string; issuedAt: string; expiresAt: string; lastCheckedAt: string; referenceLast4: string | null; sourceUrl: string | null; notes: string | null; ownerId: string | null; owner: { name: string } | null; country: CountryOption | null };

const TYPES: Record<string, string> = { VISA: "Visa", ENTRY_REQUIREMENT: "Entry requirement", INSURANCE: "Insurance", FLIGHT: "Flight", RESERVATION: "Reservation", VACCINATION: "Vaccination", OTHER: "Other" };
const STATUS: Record<string, { label: string; cls: string }> = {
  TO_RESEARCH: { label: "To research", cls: "bg-[#fbf3e9] text-[#9a5a14]" },
  IN_PROGRESS: { label: "In progress", cls: "bg-[#e8eff4] text-ocean" },
  READY: { label: "Ready", cls: "bg-[#eaf1eb] text-[#3f5b45]" },
  NOT_REQUIRED: { label: "Not required", cls: "bg-sand/60 text-muted" },
  EXPIRED: { label: "Expired", cls: "bg-[#fbefe9] text-[#8a3b22]" },
};

export function DocumentsTable({ docs, members, countries }: { docs: Doc[]; members: { id: string; name: string }[]; countries: CountryOption[] }) {
  const router = useRouter();
  const [edit, setEdit] = useState<Doc | "new" | null>(null);
  const [type, setType] = useState("ALL");
  const [, start] = useTransition();
  const list = docs.filter((d) => type === "ALL" || d.type === type);
  return (
    <>
      <div className="mt-4 flex flex-wrap gap-2">
        {["ALL", ...Object.keys(TYPES)].map((t) => <button key={t} onClick={() => setType(t)} className={cn("chip", type === t && "chip-on")}>{t === "ALL" ? "All" : TYPES[t]}</button>)}
        <button onClick={() => setEdit("new")} className="btn-navy ml-auto"><Plus className="size-4" /> Add document</button>
      </div>
      <ul className="mt-4 divide-y divide-sand border-y border-sand">
        {list.map((d) => (
          <li key={d.id} className="grid gap-2 py-3.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[12px] font-semibold text-muted">{TYPES[d.type]}</span>
                <span className={cn("rounded-full px-2 py-0.5 text-[12px] font-semibold", STATUS[d.status].cls)}>{STATUS[d.status].label}</span>
                {d.country ? <span className="text-[13px]">{d.country.flag} {d.country.name}</span> : null}
              </div>
              <p className="mt-0.5 font-semibold">{d.title}</p>
              <p className="text-[13px] text-muted">
                {[d.owner ? d.owner.name : "Both of us", d.referenceLast4 && `ref ••${d.referenceLast4}`, d.expiresAt && `expires ${fmtDate(d.expiresAt, "long")}`, d.lastCheckedAt && `checked ${fmtDate(d.lastCheckedAt, "long")}`].filter(Boolean).join(" · ")}
              </p>
              {d.notes ? <p className="mt-1 text-[13px]">{d.notes}</p> : null}
              {d.sourceUrl ? <a href={d.sourceUrl} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-[13px] text-gold-deep underline underline-offset-4">Official source <ExternalLink className="size-3" /></a> : null}
            </div>
            <div className="flex gap-1">
              <button onClick={() => setEdit(d)} className="p-2 text-muted hover:text-ink" aria-label="Edit"><Pencil className="size-4" /></button>
              <button onClick={() => { if (confirm(`Delete “${d.title}”?`)) start(async () => { await deleteDocument(d.id); router.refresh(); }); }} className="p-2 text-muted hover:text-[#8a3b22]" aria-label="Delete"><Trash2 className="size-4" /></button>
            </div>
          </li>
        ))}
        {!list.length ? <li className="py-8 text-center text-muted">Nothing here yet.</li> : null}
      </ul>
      <Dialog open={!!edit} onOpenChange={(v) => !v && setEdit(null)} title={edit === "new" ? "Add document" : "Edit document"}>
        {edit ? (
          <ActionForm action={saveDocument} onSuccess={() => { setEdit(null); router.refresh(); }} className="space-y-4">
            {edit !== "new" ? <input type="hidden" name="id" value={edit.id} /> : null}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Type" name="type"><select id="type" name="type" defaultValue={edit === "new" ? "VISA" : edit.type} className="field">{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
              <Field label="Status" name="status"><select id="status" name="status" defaultValue={edit === "new" ? "TO_RESEARCH" : edit.status} className="field">{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></Field>
            </div>
            <Field label="Title" name="title"><input id="title" name="title" required defaultValue={edit === "new" ? "" : edit.title} className="field" placeholder="Vietnam e-visa" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Country" name="iso3"><CountrySelect countries={countries} defaultValue={edit === "new" ? "" : edit.country?.iso3 ?? ""} /></Field>
              <Field label="For" name="ownerId"><select id="ownerId" name="ownerId" defaultValue={edit === "new" ? "" : edit.ownerId ?? ""} className="field"><option value="">Both of us</option>{members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></Field>
              <Field label="Issued" name="issuedAt"><input id="issuedAt" type="date" name="issuedAt" defaultValue={edit === "new" ? "" : edit.issuedAt} className="field" /></Field>
              <Field label="Expires" name="expiresAt"><input id="expiresAt" type="date" name="expiresAt" defaultValue={edit === "new" ? "" : edit.expiresAt} className="field" /></Field>
            </div>
            <Field label="Reference / document number" name="reference" hint={edit !== "new" && edit.referenceLast4 ? `Stored encrypted (••${edit.referenceLast4}). Leave blank to keep it.` : "Stored encrypted; only the last 4 characters are shown."}><input id="reference" name="reference" autoComplete="off" className="field" /></Field>
            <div className="grid grid-cols-[2fr_1fr] gap-3">
              <Field label="Official source link" name="sourceUrl"><input id="sourceUrl" type="url" name="sourceUrl" defaultValue={edit === "new" ? "" : edit.sourceUrl ?? ""} className="field" placeholder="https://" /></Field>
              <Field label="Checked on" name="lastCheckedAt"><input id="lastCheckedAt" type="date" name="lastCheckedAt" defaultValue={edit === "new" ? new Date().toISOString().slice(0, 10) : edit.lastCheckedAt} className="field" /></Field>
            </div>
            <Field label="Notes" name="notes"><textarea id="notes" name="notes" rows={3} defaultValue={edit === "new" ? "" : edit.notes ?? ""} className="field" /></Field>
            <Submit>Save</Submit>
          </ActionForm>
        ) : null}
      </Dialog>
    </>
  );
}

type List = { id: string; title: string; kind: string; items: { id: string; label: string; done: boolean; by: string | null }[] };

export function Checklists({ lists }: { lists: List[] }) {
  const router = useRouter();
  const [, start] = useTransition();
  const [items, setItems] = useState(lists);
  useEffect(() => setItems(lists), [lists]);
  const toggle = (listId: string, id: string) => {
    setItems((ls) => ls.map((l) => (l.id === listId ? { ...l, items: l.items.map((i) => (i.id === id ? { ...i, done: !i.done } : i)) } : l)));
    start(async () => { await toggleChecklistItem(id); router.refresh(); });
  };
  return (
    <>
      <div className="mt-4 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {items.map((l) => {
          const done = l.items.filter((i) => i.done).length;
          return (
            <div key={l.id} className="panel p-5">
              <div className="flex items-baseline justify-between">
                <h3 className="text-[22px]">{l.title}</h3>
                <span className="text-[13px] tabular-nums text-muted">{done}/{l.items.length}</span>
              </div>
              <div className="mt-2 h-1 rounded-full bg-sand"><div className="h-full rounded-full bg-gold" style={{ width: `${l.items.length ? (done / l.items.length) * 100 : 0}%` }} /></div>
              <ul className="mt-3 space-y-1">
                {l.items.map((i) => (
                  <li key={i.id} className="group flex items-start gap-2.5">
                    <button onClick={() => toggle(l.id, i.id)} role="checkbox" aria-checked={i.done} className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-[3px] border", i.done ? "border-gold bg-gold text-navy" : "border-mist bg-white")}>
                      {i.done ? <Check className="size-3.5" strokeWidth={3} /> : null}
                    </button>
                    <span className={cn("flex-1 text-[14px]", i.done && "text-muted line-through")}>{i.label}{i.done && i.by ? <span className="no-underline text-[12px] text-muted"> · {i.by}</span> : null}</span>
                    <button onClick={() => start(async () => { await deleteChecklistItem(i.id); router.refresh(); })} className="opacity-0 transition group-hover:opacity-100 focus:opacity-100" aria-label={`Delete ${i.label}`}><Trash2 className="size-3.5 text-muted" /></button>
                  </li>
                ))}
              </ul>
              <ActionForm action={addChecklistItem} resetOnSuccess onSuccess={() => router.refresh()} className="mt-3 flex gap-2">
                <input type="hidden" name="checklistId" value={l.id} />
                <label className="sr-only" htmlFor={`ci-${l.id}`}>New item</label>
                <input id={`ci-${l.id}`} name="label" required placeholder="Add an item" className="field py-2" />
                <Submit variant="ghost" className="px-3"><Plus className="size-4" /></Submit>
              </ActionForm>
            </div>
          );
        })}
      </div>
      <ActionForm action={addChecklist} resetOnSuccess onSuccess={() => router.refresh()} className="mt-4 flex max-w-md gap-2">
        <label className="sr-only" htmlFor="newlist">New checklist</label>
        <input id="newlist" name="title" required placeholder="New checklist, e.g. Antarctica gear" className="field" />
        <Submit variant="navy">Create</Submit>
      </ActionForm>
    </>
  );
}

type Contact = { id: string; name: string; relation: string; phone: string; email: string | null; notes: string | null };

export function Contacts({ contacts }: { contacts: Contact[] }) {
  const router = useRouter();
  const [, start] = useTransition();
  return (
    <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <ul className="grid gap-3 sm:grid-cols-2">
        {contacts.map((c) => (
          <li key={c.id} className="panel group relative p-4">
            <p className="font-semibold">{c.name}</p>
            <p className="text-[13px] text-muted">{c.relation}</p>
            <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="mt-2 flex items-center gap-1.5 text-[14px] underline decoration-gold underline-offset-4"><Phone className="size-3.5" /> {c.phone}</a>
            {c.email ? <a href={`mailto:${c.email}`} className="mt-1 flex items-center gap-1.5 text-[14px] text-muted"><Mail className="size-3.5" /> {c.email}</a> : null}
            {c.notes ? <p className="mt-1 text-[13px] text-muted">{c.notes}</p> : null}
            <button onClick={() => { if (confirm(`Remove ${c.name}?`)) start(async () => { await deleteContact(c.id); router.refresh(); }); }} className="absolute right-3 top-3 opacity-0 group-hover:opacity-100 focus:opacity-100" aria-label={`Remove ${c.name}`}><Trash2 className="size-4 text-muted" /></button>
          </li>
        ))}
      </ul>
      <ActionForm action={saveContact} resetOnSuccess onSuccess={() => router.refresh()} className="panel space-y-3 p-5">
        <h3 className="text-[20px]">Add contact</h3>
        <Field label="Name" name="ec-name"><input id="ec-name" name="name" required className="field" /></Field>
        <Field label="Relation" name="ec-rel"><input id="ec-rel" name="relation" required className="field" placeholder="Embassy, family, insurer" /></Field>
        <Field label="Phone" name="ec-phone"><input id="ec-phone" name="phone" type="tel" required className="field" /></Field>
        <Field label="Email" name="ec-email"><input id="ec-email" name="email" type="email" className="field" /></Field>
        <Submit variant="navy">Add contact</Submit>
      </ActionForm>
    </div>
  );
}
