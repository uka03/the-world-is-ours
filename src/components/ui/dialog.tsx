"use client";
import * as D from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export function Dialog({ trigger, title, description, children, open, onOpenChange, wide, side }: {
  trigger?: React.ReactNode;
  title: string;
  description?: string;
  children: React.ReactNode;
  open?: boolean;
  onOpenChange?: (v: boolean) => void;
  wide?: boolean;
  side?: boolean;
}) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      {trigger ? <D.Trigger asChild>{trigger}</D.Trigger> : null}
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-navy/50 backdrop-blur-[2px] data-[state=open]:animate-[fade-up_.2s_both]" />
        <D.Content
          className={cn(
            "fixed z-50 overflow-y-auto bg-ivory shadow-[0_30px_80px_-20px_rgba(16,28,44,.45)] outline-none",
            side
              ? "inset-y-0 right-0 w-full max-w-[560px] border-l border-sand"
              : cn("left-1/2 top-1/2 max-h-[90svh] w-[calc(100vw-24px)] -translate-x-1/2 -translate-y-1/2 rounded-[6px]", wide ? "max-w-3xl" : "max-w-lg"),
          )}
        >
          <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-sand bg-ivory/95 px-6 py-4 backdrop-blur">
            <div>
              <D.Title className="font-display text-2xl">{title}</D.Title>
              {description ? <D.Description className="mt-0.5 text-[14px] text-muted">{description}</D.Description> : <D.Description className="sr-only">{title}</D.Description>}
            </div>
            <D.Close className="-mr-2 grid size-10 place-items-center rounded-full text-muted hover:bg-sand/60 hover:text-ink" aria-label="Close">
              <X className="size-5" />
            </D.Close>
          </div>
          <div className="px-6 py-5">{children}</div>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
export const DialogClose = D.Close;
