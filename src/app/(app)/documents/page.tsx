import { ExternalLink, ShieldCheck, AlertTriangle, Plane, BedDouble } from "lucide-react";
import { requireWorkspace } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { getCountries } from "@/lib/server/queries";
import { PageHeader, Section } from "@/components/shell/page-header";
import { ADVISORY_BY_NATIONALITY, GENERAL_SOURCES } from "@/lib/data/advisories";
import { DocumentsTable, Checklists, Contacts } from "./client";
import { JOURNEY_END } from "@/lib/bootstrap";
import { cn, daysBetween, fmtDate } from "@/lib/utils";

export const metadata = { title: "Documents · The World Is Ours" };

export default async function DocumentsPage() {
  const { workspaceId } = await requireWorkspace();
  const now = new Date();
  const [members, docs, checklists, contacts, countries, flights, stays] = await Promise.all([
    // Never select passportNumberEnc: the encrypted number stays on the server.
    db.user.findMany({ where: { workspaceId }, select: { id: true, name: true, nationality: true, passportCountry: true, passportExpiry: true, passportLast4: true }, orderBy: { createdAt: "asc" } }),
    db.travelDocument.findMany({ where: { workspaceId }, orderBy: [{ type: "asc" }, { expiresAt: "asc" }], select: { id: true, type: true, title: true, status: true, issuedAt: true, expiresAt: true, lastCheckedAt: true, referenceLast4: true, sourceUrl: true, notes: true, ownerId: true, owner: { select: { name: true } }, country: { select: { iso3: true, name: true, flag: true } } } }),
    db.checklist.findMany({ where: { workspaceId }, orderBy: { position: "asc" }, include: { items: { orderBy: { position: "asc" }, include: { doneBy: { select: { name: true } } } } } }),
    db.emergencyContact.findMany({ where: { workspaceId }, orderBy: { name: "asc" } }),
    getCountries(),
    db.travelBooking.findMany({ where: { workspaceId }, orderBy: { departAt: "asc" }, take: 8 }),
    db.accommodation.findMany({ where: { workspaceId }, orderBy: { checkIn: "asc" }, take: 8 }),
  ]);

  const expiring = docs.filter((d) => d.expiresAt && daysBetween(now, d.expiresAt) <= 60 && d.status !== "EXPIRED");
  return (
    <>
      <PageHeader eyebrow="Preparation centre" title="Travel Documents" intro="Passports, visas, insurance, bookings and the checklists that get us out of the door." />

      <Section>
        <h2 className="text-[28px]">Passports</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {members.map((m) => {
            const days = m.passportExpiry ? daysBetween(now, m.passportExpiry) : null;
            const coversJourney = m.passportExpiry ? m.passportExpiry > new Date(JOURNEY_END.getTime() + 183 * 864e5) : false;
            const renewBy = m.passportExpiry ? new Date(m.passportExpiry.getTime() - 270 * 864e5) : null;
            const warn = days !== null && days < 270;
            return (
              <div key={m.id} className={cn("panel flex items-start gap-4 p-5", warn && "border-[#ecd3b8] bg-[#fbf3e9]")}>
                <ShieldCheck className={cn("mt-1 size-6 shrink-0", warn ? "text-[#b86e1d]" : "text-sage")} />
                <div className="min-w-0">
                  <p className="font-display text-[24px] leading-tight">{m.name}</p>
                  <p className="text-[14px] text-muted">{m.passportCountry ?? "Passport not added"}{m.passportLast4 ? ` · ending ••${m.passportLast4}` : ""}</p>
                  {m.passportExpiry ? (
                    <p className="mt-2 text-[14px]">
                      Expires <strong>{fmtDate(m.passportExpiry, "long")}</strong> ({days! > 0 ? `${Math.round(days! / 30.4)} months` : "expired"}).{" "}
                      {coversJourney ? "Valid for the whole journey plus 6 months." : <span className="text-[#9a5a14]">Renew before {fmtDate(renewBy, "long")}; many countries require 6 months' validity on entry.</span>}
                    </p>
                  ) : <p className="mt-2 text-[14px] text-muted">Add passport details in Settings.</p>}
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-[13px] text-muted">Passport numbers are encrypted at rest and never sent to the browser; only the last four digits are shown.</p>
      </Section>

      {expiring.length ? (
        <Section className="mt-8">
          <div className="flex items-start gap-3 rounded-[6px] border border-[#ecd3b8] bg-[#fbf3e9] p-4 text-[14px]">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-[#b86e1d]" />
            <div><strong>Expiring within 60 days:</strong> {expiring.map((d) => `${d.title} (${fmtDate(d.expiresAt, "long")})`).join(", ")}</div>
          </div>
        </Section>
      ) : null}

      <Section className="mt-12">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div>
            <h2 className="text-[28px]">Visas, entry requirements &amp; documents</h2>
            <p className="mt-1 max-w-2xl text-[14px] text-muted">Entry rules change often and depend on each passport, so nothing here is pre-filled. Record what the official source says, link it, and the date you checked.</p>
            <DocumentsTable
              docs={docs.map((d) => ({ ...d, issuedAt: d.issuedAt?.toISOString().slice(0, 10) ?? "", expiresAt: d.expiresAt?.toISOString().slice(0, 10) ?? "", lastCheckedAt: d.lastCheckedAt?.toISOString().slice(0, 10) ?? "" }))}
              members={members.map((m) => ({ id: m.id, name: m.name }))}
              countries={countries.map((c) => ({ iso3: c.iso3, name: c.name, flag: c.flag }))}
            />
          </div>
          <aside className="panel h-fit p-5">
            <h3 className="text-[22px]">Authoritative sources</h3>
            <ul className="mt-3 space-y-3 text-[14px]">
              {members.map((m) => {
                const a = m.nationality ? ADVISORY_BY_NATIONALITY[m.nationality] : undefined;
                return (
                  <li key={m.id}>
                    <span className="text-muted">For {m.name}{m.nationality ? ` (${m.nationality})` : ""}:</span><br />
                    {a ? <a href={a.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold underline decoration-gold underline-offset-4">{a.name} <ExternalLink className="size-3" /></a> : <span>Your own government&apos;s travel-advice site</span>}
                  </li>
                );
              })}
              {GENERAL_SOURCES.map((s) => (
                <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline decoration-gold underline-offset-4">{s.name} <ExternalLink className="size-3" /></a></li>
              ))}
              <li className="text-muted">Plus each destination&apos;s official embassy or e-visa portal. Beware look-alike agency sites.</li>
            </ul>
          </aside>
        </div>
      </Section>

      <Section className="mt-12 grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="flex items-center gap-2 text-[28px]"><Plane className="size-5" /> Flights &amp; transport</h2>
          <ul className="mt-3 divide-y divide-sand border-y border-sand text-[14px]">
            {flights.map((f) => <li key={f.id} className="flex justify-between gap-4 py-2.5"><span><strong>{f.fromPlace} → {f.toPlace}</strong><br /><span className="text-muted">{f.provider}{f.reference ? ` · ${f.reference}` : ""}</span></span><span className="whitespace-nowrap text-muted">{f.departAt ? fmtDate(f.departAt, "long") : "Undated"}</span></li>)}
            {!flights.length ? <li className="py-3 text-muted">Add transport from a stop in the itinerary.</li> : null}
          </ul>
        </div>
        <div>
          <h2 className="flex items-center gap-2 text-[28px]"><BedDouble className="size-5" /> Accommodation reservations</h2>
          <ul className="mt-3 divide-y divide-sand border-y border-sand text-[14px]">
            {stays.map((s) => <li key={s.id} className="flex justify-between gap-4 py-2.5"><span><strong>{s.name}</strong><br /><span className="text-muted">{s.confirmation ? `Conf. ${s.confirmation}` : "No confirmation yet"}</span></span><span className="whitespace-nowrap text-muted">{s.checkIn ? `${fmtDate(s.checkIn)} – ${fmtDate(s.checkOut)}` : "Undated"}</span></li>)}
            {!stays.length ? <li className="py-3 text-muted">Add stays from a stop in the itinerary.</li> : null}
          </ul>
        </div>
      </Section>

      <Section className="mt-12">
        <h2 className="text-[28px]">Checklists</h2>
        <Checklists lists={checklists.map((l) => ({ id: l.id, title: l.title, kind: l.kind, items: l.items.map((i) => ({ id: i.id, label: i.label, done: i.done, by: i.doneBy?.name ?? null })) }))} />
      </Section>

      <Section className="mt-12 pb-16">
        <h2 className="text-[28px]">Emergency contacts</h2>
        <Contacts contacts={contacts} />
      </Section>
    </>
  );
}
