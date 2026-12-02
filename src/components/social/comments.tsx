"use client";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { useTransition } from "react";
import { ActionForm, Submit } from "@/components/ui/form";
import { Avatar } from "@/components/shell/app-shell";
import { addComment, deleteComment } from "@/app/actions/social";

export type CommentView = { id: string; body: string; createdAt: string; author: { name: string; avatarUrl: string | null } | null };

export function Comments({ kind, id, comments, onChange, myName }: { kind: "country" | "destination" | "bucket" | "journal" | "stop"; id: string; comments: CommentView[]; onChange?: () => void; myName?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const refresh = () => (onChange ? onChange() : router.refresh());
  return (
    <div>
      <ul className="space-y-4">
        {comments.map((c) => (
          <li key={c.id} className="group flex gap-3">
            <Avatar name={c.author?.name ?? "?"} src={c.author?.avatarUrl} className="size-8 shrink-0 text-sm" />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2 text-[13px]">
                <span className="font-semibold">{c.author?.name ?? "Former member"}</span>
                <time className="text-muted">{new Date(c.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</time>
                {myName && c.author?.name === myName ? (
                  <button disabled={pending} onClick={() => start(async () => { await deleteComment(c.id); refresh(); })} className="ml-auto opacity-0 transition group-hover:opacity-100 focus:opacity-100" aria-label="Delete comment">
                    <Trash2 className="size-3.5 text-muted hover:text-ink" />
                  </button>
                ) : null}
              </div>
              <p className="mt-0.5 whitespace-pre-wrap text-[14px]">{c.body}</p>
            </div>
          </li>
        ))}
        {!comments.length ? <li className="text-[14px] text-muted">No comments yet. Start the conversation.</li> : null}
      </ul>
      <ActionForm action={addComment} onSuccess={refresh} resetOnSuccess className="mt-4 flex gap-2">
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="id" value={id} />
        <label className="sr-only" htmlFor={`c-${id}`}>Comment</label>
        <input id={`c-${id}`} name="body" placeholder="Add a comment…" className="field" maxLength={2000} required />
        <Submit variant="navy" className="shrink-0">Post</Submit>
      </ActionForm>
    </div>
  );
}
