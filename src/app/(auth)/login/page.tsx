import Link from "next/link";
import { ActionForm, Field, Submit } from "@/components/ui/form";
import { login } from "@/app/actions/auth";

export const metadata = { title: "Sign in · The World Is Ours" };

export default function LoginPage() {
  return (
    <>
      <h1 className="text-[44px]">Welcome back</h1>
      <p className="mt-2 text-muted">Sign in to your shared journey.</p>
      <ActionForm action={login} className="mt-8 space-y-4">
        <Field label="Email" name="email"><input id="email" name="email" type="email" autoComplete="email" required className="field" /></Field>
        <Field label="Password" name="password"><input id="password" name="password" type="password" autoComplete="current-password" required className="field" /></Field>
        <Submit className="w-full">Sign in</Submit>
      </ActionForm>
      <p className="mt-6 text-[14px] text-muted">
        New here? <Link href="/register" className="font-semibold text-navy underline decoration-gold underline-offset-4">Start your journey</Link>
      </p>
      <p className="mt-10 rounded-[4px] border border-sand bg-white px-4 py-3 text-[13px] text-muted">
        Demo couple: <span className="font-semibold text-ink">aria@example.com</span> or <span className="font-semibold text-ink">leo@example.com</span>, password <span className="font-semibold text-ink">worldisours</span>
      </p>
    </>
  );
}
