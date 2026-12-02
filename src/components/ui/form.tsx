"use client";
import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ActionResult } from "@/lib/action-result";

export function Submit({ children, className, variant = "gold" }: { children: React.ReactNode; className?: string; variant?: "gold" | "navy" | "ghost" }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={cn(variant === "gold" ? "btn-gold" : variant === "navy" ? "btn-navy" : "btn-ghost", className)}>
      {pending ? <Loader2 className="size-4 animate-spin" /> : null}
      {children}
    </button>
  );
}

/** A form bound to a server action returning ActionResult; shows field and form errors, calls onSuccess. */
export function ActionForm({ action, children, className, onSuccess, resetOnSuccess }: {
  action: (prev: ActionResult, fd: FormData) => Promise<ActionResult>;
  children: React.ReactNode;
  className?: string;
  onSuccess?: () => void;
  resetOnSuccess?: boolean;
}) {
  const [state, formAction] = useActionState(action, { ok: false } as ActionResult);
  const ref = useRef<HTMLFormElement>(null);
  const handled = useRef<ActionResult | null>(null);
  useEffect(() => {
    if (state.ok && handled.current !== state) {
      handled.current = state;
      if (resetOnSuccess) ref.current?.reset();
      onSuccess?.();
    }
  }, [state, onSuccess, resetOnSuccess]);
  return (
    <form ref={ref} action={formAction} className={className}>
      {children}
      {state.error ? (
        <p role="alert" className="mt-3 rounded-[4px] border border-[#e8c3b6] bg-[#fbefe9] px-3 py-2 text-[14px] text-[#8a3b22]">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}

export function Field({ label, name, children, hint }: { label: string; name?: string; children?: React.ReactNode; hint?: string }) {
  return (
    <label className="block" htmlFor={name}>
      <span className="label">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-[13px] text-muted">{hint}</span> : null}
    </label>
  );
}
