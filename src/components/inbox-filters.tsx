"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LETTER_KIND_IDS, LETTER_KINDS, LETTER_TOPIC_IDS, LETTER_TOPICS } from "@/lib/letters";
import { Choose } from "./management/filters";

/** Narrows the inbox. Everything stands in the address, so Back undoes it and a list can be passed on. */
export function InboxFilters({ show, kind, topic, q }: { show: string; kind: string; topic: string; q: string }) {
  const router = useRouter(), [text, setText] = useState(q);
  const go = (next: Partial<{ kind: string; topic: string; q: string }>) => { const all = { show: show === "waiting" ? "" : show, kind, topic, q: text.trim(), ...next }; router.replace(`/desk/inbox?${new URLSearchParams(Object.entries(all).filter(([, v]) => v))}`, { scroll: false }); };
  return (
    <form role="search" onSubmit={(e) => { e.preventDefault(); go({}); }} className="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1fr)_11rem_14rem]">
      <input type="search" aria-label="Search the inbox" placeholder="Search a name or a word, then press Enter" className="field max-sm:col-span-2" value={text} maxLength={80} onChange={(e) => { setText(e.target.value); if (!e.target.value && q) go({ q: "" }); }} />
      <Choose label="What it is" all="All kinds" value={kind} onChange={(v) => go({ kind: v })} options={LETTER_KIND_IDS.map((id) => ({ id, name: LETTER_KINDS[id] }))} />
      <Choose label="What it is about" all="All topics" value={topic} onChange={(v) => go({ topic: v })} options={LETTER_TOPIC_IDS.map((id) => ({ id, name: LETTER_TOPICS[id] }))} />
    </form>
  );
}
