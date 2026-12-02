"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Star, Trash2 } from "lucide-react";
import { deleteJournalEntry, toggleFavorite } from "@/app/actions/journal";

export function EntryActions({ id, favorite }: { id: string; favorite: boolean }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <>
      <button disabled={pending} onClick={() => start(async () => { await toggleFavorite(id); router.refresh(); })} className="btn-ghost" aria-pressed={favorite}>
        <Star className={favorite ? "size-4 fill-gold text-gold" : "size-4"} /> {favorite ? "Favourite" : "Mark favourite"}
      </button>
      <button disabled={pending} onClick={() => { if (confirm("Delete this entry and its photos?")) start(() => deleteJournalEntry(id)); }} className="btn-ghost text-[#8a3b22]"><Trash2 className="size-4" /> Delete</button>
    </>
  );
}
