"use client";
import { useState } from "react";
import { fmtDay } from "@/lib/format";
import { WATCHED } from "@/lib/recording";
import type { LectureView } from "@/server/lectures";
import { Check, Play } from "./icons";
import Link from "./link";
import { Player } from "./recording";
import { Badge, List, Meter } from "./ui";

/** All lectures, one open at a time. */
export function Lectures({ list, student }: { list: LectureView[]; student: boolean }) {
  const [open, setOpen] = useState("");
  return <List>{list.map((l) => { const r = l.recording, on = open === l.id, full = r !== null && r.percent >= WATCHED; return (
    <li key={l.id} className="border-t border-line p-4 first:border-0 sm:px-5">
      {on && <div className="mb-4 max-w-3xl">{r ? <Player classId={l.classId} recording={r} title={`${l.title}, ${r.name}`} track={student} /> : <div className="aspect-video overflow-hidden rounded-xl bg-black"><iframe className="size-full" src={`https://www.youtube-nocookie.com/embed/${l.video}?rel=0&autoplay=1&playsinline=1`} title={l.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen /></div>}</div>}
      <div className="flex items-center gap-4">
        {l.video && !on && <button type="button" onClick={() => setOpen(l.id)} aria-label={`Play ${l.title}`} className="-m-1 shrink-0 rounded-full text-brand transition-[scale,filter] hover:brightness-95 active:scale-95"><Play filled className="size-14" /></button>}
        <div className="min-w-0 flex-1"><h3 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-lg leading-snug font-medium break-words">{l.title}{student && l.missed && !full && <Badge tone="warn">You were absent</Badge>}</h3>
          <p className="num mt-0.5 text-muted"><Link href={`/classes/${l.classId}/syllabus`} className="hover:text-brand-strong hover:underline">{l.className}</Link>, {fmtDay(l.at)}{r && r.name !== "Class recording" && `, ${r.name}`}</p>
          {l.about && <p className="mt-1 text-muted">{l.about}</p>}
          {r && <p className="num mt-1 text-sm">{student ? (full ? "Watched" : r.percent ? `${r.percent}% watched` : r.place ? "Started" : "Not watched yet") : `${r.watched} of ${l.size} watched${r.opened > r.watched ? `, ${r.opened - r.watched} part of it` : ""}`}</p>}
          {student && r && r.percent > 0 && !full && <div className="mt-2 max-w-56"><Meter value={r.percent} label={`${r.percent}% watched`} /></div>}
          {(l.link || l.notes) && <p className="mt-1 flex flex-wrap gap-x-5">{l.link && <a className="inline-flex min-h-11 items-center font-medium text-brand-strong underline" href={l.link} target="_blank" rel="noreferrer">Open video</a>}{l.notes && <a className="inline-flex min-h-11 items-center font-medium text-brand-strong underline" href={l.notes} target="_blank" rel="noreferrer">Open notes</a>}</p>}
        </div>
        {student && full && <Check filled className="size-6 shrink-0 text-brand" aria-label="Watched" />}
      </div>
    </li>); })}</List>;
}
