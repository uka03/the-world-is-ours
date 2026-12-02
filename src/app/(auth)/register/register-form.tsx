"use client";
import Link from "next/link";
import { useState } from "react";
import { ActionForm, Field, Submit } from "@/components/ui/form";
import { register } from "@/app/actions/auth";
import { cn } from "@/lib/utils";

export function RegisterForm() {
  const [mode, setMode] = useState<"create" | "join">("create");
  return (
    <ActionForm action={register} className="mt-8 space-y-4">
      <div className="grid grid-cols-2 rounded-[4px] border border-sand bg-white p-1" role="radiogroup" aria-label="Workspace">
        {(["create", "join"] as const).map((m) => (
          <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)}
            className={cn("rounded-[3px] py-2 text-[14px] font-semibold text-muted", mode === m && "bg-navy text-ivory")}>
            {m === "create" ? "Create our workspace" : "Join my partner"}
          </button>
        ))}
      </div>
      <input type="hidden" name="mode" value={mode} />
      <Field label="Your first name" name="name"><input id="name" name="name" required className="field" autoComplete="given-name" /></Field>
      <Field label="Email" name="email"><input id="email" name="email" type="email" required className="field" autoComplete="email" /></Field>
      <Field label="Password" name="password" hint="At least 10 characters."><input id="password" name="password" type="password" minLength={10} required className="field" autoComplete="new-password" /></Field>
      {mode === "create" ? (
        <Field label="Name your journey" name="workspaceName"><input id="workspaceName" name="workspaceName" placeholder="Aria & Leo" className="field" /></Field>
      ) : (
        <Field label="Invite code" name="inviteCode" hint="Your partner finds it in Settings."><input id="inviteCode" name="inviteCode" required className="field uppercase tracking-[0.2em]" /></Field>
      )}
      <Submit className="w-full">{mode === "create" ? "Create our journey" : "Join the journey"}</Submit>
      <p className="text-[14px] text-muted">Already have an account? <Link href="/login" className="font-semibold text-navy underline decoration-gold underline-offset-4">Sign in</Link></p>
    </ActionForm>
  );
}
