"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { ActionForm, Field, Submit } from "@/components/ui/form";
import { changePassword, clearPassportNumber, regenerateInvite, savePassport, saveProfile, saveWorkspace } from "@/app/actions/profile";

function Saved({ show }: { show: boolean }) {
  return show ? <span className="ml-3 text-[13px] text-sage" role="status">Saved</span> : null;
}

export function ProfileForm({ me }: { me: Record<"name" | "nationality" | "travelStyle" | "favoriteDestinations" | "foodPreferences" | "adventurePreferences", string> }) {
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  return (
    <ActionForm action={saveProfile} onSuccess={() => { setSaved(true); router.refresh(); }} className="mt-4 space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Name" name="p-name"><input id="p-name" name="name" required defaultValue={me.name} className="field" /></Field>
        <Field label="Nationality" name="p-nat" hint="e.g. Canadian, Italian"><input id="p-nat" name="nationality" defaultValue={me.nationality} className="field" /></Field>
      </div>
      <Field label="Profile photo" name="p-avatar"><input id="p-avatar" name="avatar" type="file" accept="image/*" className="field" /></Field>
      <Field label="Travel style" name="p-style"><input id="p-style" name="travelStyle" defaultValue={me.travelStyle} className="field" /></Field>
      <Field label="Favourite destinations" name="p-fav"><input id="p-fav" name="favoriteDestinations" defaultValue={me.favoriteDestinations} className="field" /></Field>
      <Field label="Food preferences" name="p-food"><input id="p-food" name="foodPreferences" defaultValue={me.foodPreferences} className="field" /></Field>
      <Field label="Adventure preferences" name="p-adv"><input id="p-adv" name="adventurePreferences" defaultValue={me.adventurePreferences} className="field" /></Field>
      <div className="flex items-center"><Submit variant="navy">Save profile</Submit><Saved show={saved} /></div>
    </ActionForm>
  );
}

export function PassportForm({ passport }: { passport: { country: string; expiry: string; last4: string | null } }) {
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const [, start] = useTransition();
  return (
    <ActionForm action={savePassport} resetOnSuccess onSuccess={() => { setSaved(true); router.refresh(); }} className="mt-4 space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Issuing country" name="pp-c"><input id="pp-c" name="passportCountry" defaultValue={passport.country} className="field" /></Field>
        <Field label="Expiry" name="pp-e"><input id="pp-e" name="passportExpiry" type="date" defaultValue={passport.expiry} className="field" /></Field>
      </div>
      <Field label="Passport number" name="pp-n" hint={passport.last4 ? `Stored: ••••${passport.last4}. Enter a new number to replace it.` : "Optional."}>
        <input id="pp-n" name="passportNumber" autoComplete="off" spellCheck={false} className="field" />
      </Field>
      <div className="flex flex-wrap items-center gap-3">
        <Submit variant="navy">Save passport</Submit>
        {passport.last4 ? <button type="button" onClick={() => { if (confirm("Delete the stored passport number?")) start(async () => { await clearPassportNumber(); router.refresh(); }); }} className="text-[13px] text-muted underline">Delete stored number</button> : null}
        <Saved show={saved} />
      </div>
    </ActionForm>
  );
}

export function WorkspaceForm({ name, inviteCode, full }: { name: string; inviteCode: string; full: boolean }) {
  const router = useRouter();
  const [, start] = useTransition();
  return (
    <div className="mt-4 space-y-4">
      <ActionForm action={saveWorkspace} onSuccess={() => router.refresh()} className="flex items-end gap-2">
        <Field label="Journey name" name="ws-name"><input id="ws-name" name="name" defaultValue={name} required className="field" /></Field>
        <Submit variant="ghost">Rename</Submit>
      </ActionForm>
      <div className="flex flex-wrap items-center gap-3 rounded-[4px] bg-white p-3 text-[14px]">
        <span className="text-muted">Invite code</span>
        <span className="num text-[24px] tracking-[0.15em]">{inviteCode}</span>
        <span className="text-[13px] text-muted">{full ? "Both travelers have joined." : "Share it with your partner."}</span>
        <button onClick={() => start(async () => { await regenerateInvite(); router.refresh(); })} className="ml-auto flex items-center gap-1.5 text-[13px] font-semibold text-gold-deep"><RefreshCw className="size-3.5" /> New code</button>
      </div>
    </div>
  );
}

export function PasswordForm() {
  const [saved, setSaved] = useState(false);
  return (
    <ActionForm action={changePassword} resetOnSuccess onSuccess={() => setSaved(true)} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <Field label="Current" name="pw-c"><input id="pw-c" name="current" type="password" autoComplete="current-password" required className="field" /></Field>
      <Field label="New" name="pw-n"><input id="pw-n" name="next" type="password" autoComplete="new-password" minLength={10} required className="field" /></Field>
      <div className="flex items-center"><Submit variant="ghost">Change</Submit><Saved show={saved} /></div>
    </ActionForm>
  );
}
