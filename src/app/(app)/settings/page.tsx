import { requireWorkspace } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { getProgress } from "@/lib/server/queries";
import { PageHeader, Section } from "@/components/shell/page-header";
import { Avatar } from "@/components/shell/app-shell";
import { ProfileForm, PassportForm, WorkspaceForm, PasswordForm } from "./forms";
import { fmtDate } from "@/lib/utils";

export const metadata = { title: "Settings · The World Is Ours" };

export default async function SettingsPage() {
  const { user, workspaceId } = await requireWorkspace();
  const [members, ws, { progress }] = await Promise.all([
    db.user.findMany({
      where: { workspaceId },
      orderBy: { createdAt: "asc" },
      select: {
        id: true, name: true, email: true, avatarUrl: true, nationality: true, travelStyle: true, favoriteDestinations: true, foodPreferences: true, adventurePreferences: true,
        passportCountry: true, passportExpiry: true, passportLast4: true,
        _count: { select: { journalEntries: true, comments: true, bucketAdded: true, expensesPaid: true, votes: true, media: true } },
      },
    }),
    db.coupleWorkspace.findUniqueOrThrow({ where: { id: workspaceId } }),
    getProgress(workspaceId),
  ]);
  const me = members.find((m) => m.id === user.id)!;

  return (
    <>
      <PageHeader eyebrow={ws.name} title="Couple Profile & Settings" />
      <Section>
        <h2 className="text-[30px]" id="couple">The two of us</h2>
        <div className="mt-4 grid gap-px overflow-hidden rounded-[6px] border border-sand bg-sand sm:grid-cols-4">
          {[["Countries together", progress.countries], ["Experiences lived", progress.bucket], ["Journal pages", progress.journal], ["Dishes tasted", progress.dishes]].map(([k, v]) => (
            <div key={k as string} className="bg-white p-4"><div className="text-[13px] text-muted">{k}</div><div className="num text-[34px] leading-none">{v}</div></div>
          ))}
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          {members.map((m) => (
            <article key={m.id} className="panel p-6">
              <div className="flex items-center gap-4">
                <Avatar name={m.name} src={m.avatarUrl} className="size-20 text-3xl" />
                <div>
                  <h3 className="text-[32px] leading-none">{m.name}</h3>
                  <p className="mt-1 text-[14px] text-muted">{m.nationality ?? "Nationality not set"}{m.id === user.id ? " · you" : ""}</p>
                </div>
              </div>
              <dl className="mt-5 grid gap-3 text-[14px]">
                {[["Travel style", m.travelStyle], ["Favourite destinations", m.favoriteDestinations], ["Food", m.foodPreferences], ["Adventure", m.adventurePreferences]].map(([k, v]) => (
                  <div key={k as string} className="grid grid-cols-[150px_minmax(0,1fr)] gap-3"><dt className="text-muted">{k}</dt><dd>{v || "—"}</dd></div>
                ))}
              </dl>
              <div className="mt-5 grid grid-cols-3 gap-3 border-t border-sand pt-4 text-[13px] sm:grid-cols-6">
                {[["Entries", m._count.journalEntries], ["Comments", m._count.comments], ["Added", m._count.bucketAdded], ["Paid", m._count.expensesPaid], ["Votes", m._count.votes], ["Uploads", m._count.media]].map(([k, v]) => (
                  <div key={k as string}><div className="num text-[22px] leading-none">{v}</div><div className="text-muted">{k}</div></div>
                ))}
              </div>
            </article>
          ))}
          {members.length < 2 ? (
            <article className="grid place-items-center rounded-[6px] border border-dashed border-gold p-6 text-center">
              <div>
                <p className="font-display text-[26px]">Invite your partner</p>
                <p className="mt-1 text-[14px] text-muted">They sign up with &ldquo;Join my partner&rdquo; and this code:</p>
                <p className="num mt-3 text-[40px] tracking-[0.2em]">{ws.inviteCode}</p>
              </div>
            </article>
          ) : null}
        </div>
      </Section>

      <Section className="mt-12 grid gap-10 pb-16 lg:grid-cols-2">
        <div>
          <h2 className="text-[26px]">My profile</h2>
          <ProfileForm me={{ name: me.name, nationality: me.nationality ?? "", travelStyle: me.travelStyle ?? "", favoriteDestinations: me.favoriteDestinations ?? "", foodPreferences: me.foodPreferences ?? "", adventurePreferences: me.adventurePreferences ?? "" }} />
        </div>
        <div className="space-y-10">
          <div>
            <h2 className="text-[26px]">My passport</h2>
            <p className="mt-1 text-[14px] text-muted">The number is encrypted on the server and never shown again, only its last four digits. Your partner sees country and expiry only.</p>
            <PassportForm passport={{ country: me.passportCountry ?? "", expiry: me.passportExpiry?.toISOString().slice(0, 10) ?? "", last4: me.passportLast4 }} />
          </div>
          <div>
            <h2 className="text-[26px]">Journey</h2>
            <p className="mt-1 text-[14px] text-muted">{fmtDate(ws.startDate, "long")} – {fmtDate(ws.endDate, "long")}. Change individual years in the itinerary.</p>
            <WorkspaceForm name={ws.name} inviteCode={ws.inviteCode} full={members.length >= 2} />
          </div>
          <div>
            <h2 className="text-[26px]">Password</h2>
            <p className="mt-1 text-[14px] text-muted">Signed in as {me.email}.</p>
            <PasswordForm />
          </div>
        </div>
      </Section>
    </>
  );
}
