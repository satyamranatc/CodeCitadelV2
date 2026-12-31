"use client";
import { useState } from "react";
import { praiseTimeLeft, type ActivePraiseItem } from "@/lib/praise";
import { reorderClassPraises } from "@/server/actions/praise";
import { Modal, useAction } from "./client";
import { ArrowDown, Sparkle } from "./icons";
import Link from "./link";
import { CheerPraise, LikePraise, PraiseForm, PraiseSheet, usePraises } from "./praise-parts";
import { Avatar, Button, cx, Panel } from "./ui";
import { Words } from "./words";

/** How many stand here before somebody asks for the rest. On a phone they come before the posts of the class. */
const FEW = 3;

interface StudentOption { id: string; name: string }

/** The button beside each student on the People page. */
export const PraiseStudentButton = ({ classId, student, activePraise }: { classId: string; student: StudentOption; activePraise?: ActivePraiseItem | null }) => (
  <Modal title={activePraise ? `${student.name}'s shoutout` : `A shoutout for ${student.name}`} trigger={<Button size="sm" variant="quiet" className="max-sm:min-h-11"><Sparkle filled={Boolean(activePraise)} aria-hidden />{activePraise ? "Praised" : "Praise"}</Button>}>
    {(close) => <PraiseForm classId={classId} students={[student]} now={activePraise} close={close} />}
  </Modal>
);

/** The shoutouts beside the posts of a class. The class likes and cheers, and the teacher gives them and puts them in order. */
export function ClassPraiseCard({ classId, me, canTeach, students, praises }: { classId: string; me: string; canTeach: boolean; students: StudentOption[]; praises: ActivePraiseItem[] }) {
  const { items, like, cheer, pending } = usePraises(praises), { pending: moving, run } = useAction(), [order, setOrder] = useState<string[] | null>(null), [was, setWas] = useState(praises), [sorting, setSorting] = useState(false), [all, setAll] = useState(false), [shown, setShown] = useState<{ id: string; open: boolean } | null>(null);
  // The new order stands as soon as it is pressed, until the page brings the saved one.
  if (was !== praises) { setWas(praises); setOrder(null); }
  if (!items.length && !(canTeach && students.length)) return null;
  const list = order ? [...items].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)) : items, own = items.some((p) => p.manualOrder !== null), full = list.find((p) => p.id === shown?.id);
  const move = (i: number, by: 1 | -1) => { const ids = list.map((p) => p.id), [id] = ids.splice(i, 1); ids.splice(i + by, 0, id!); setOrder(ids); run(async () => { const r = await reorderClassPraises({ classId, mode: "manual", orderedIds: ids }); if (!r.ok) setOrder(null); return r; }); };
  return (
    <Panel className="overflow-hidden">
      <div className="flex min-h-11 items-center justify-between gap-2 pt-4 pr-3 pb-2 pl-5"><h2 className="text-base!">Shoutouts</h2>{canTeach && students.length > 0 && <Modal title="Give a shoutout" trigger={<Button size="sm" variant="quiet" className="max-sm:min-h-11"><Sparkle aria-hidden />Give one</Button>}>{(close) => <PraiseForm classId={classId} students={students} close={close} />}</Modal>}</div>
      {list.length ? <ul>{(all || sorting ? list : list.slice(0, FEW)).map((p, i) => (
        <li key={p.id} className="border-t border-line px-5 pt-3.5 pb-1.5 first:border-0 first:pt-1">
          <div className="flex items-center gap-3"><Link href={`/community/people/${p.studentId}`} tabIndex={-1} aria-hidden><Avatar name={p.studentName} photo={p.studentPhoto} className="size-10 text-sm" /></Link><p className="min-w-0 flex-1 leading-snug"><Link href={`/community/people/${p.studentId}`} className="tap block truncate font-semibold hover:text-brand-strong hover:underline">{p.studentName}{p.studentId === me && " (you)"}</Link><span suppressHydrationWarning className="block truncate text-sm text-muted">{praiseTimeLeft(p.expiresAt)}{p.examAvgPercent !== null && `, ${p.examAvgPercent}% exam average`}</span></p></div>
          {p.comment && <p className="mt-2 line-clamp-3 leading-snug break-words"><Words text={p.comment} /></p>}
          <div className="-mx-2.5 mt-1 flex items-center"><LikePraise p={p} onLike={() => like(p)} /><CheerPraise p={p} mine={p.studentId === me} onOpen={() => setShown({ id: p.id, open: true })} />{sorting && <span className="ml-auto flex">{([[-1, "up", i === 0], [1, "down", i === list.length - 1]] as const).map(([by, way, end]) => <button key={way} type="button" disabled={end || moving} aria-label={`Move ${p.studentName} ${way}`} onClick={() => move(i, by)} className="grid size-11 place-items-center rounded-lg text-muted transition-colors hover:bg-sunken hover:text-ink disabled:opacity-35"><ArrowDown className={cx("size-5", by < 0 && "rotate-180")} /></button>)}</span>}</div>
        </li>))}</ul> : <p className="px-5 pb-5 text-muted">Did somebody do something great today? The class sees it on Home for 24 hours.</p>}
      {!sorting && list.length > FEW && <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="flex min-h-11 w-full items-center border-t border-line px-5 font-medium text-brand-strong transition-colors hover:bg-sunken">{all ? "Show fewer" : `${list.length - FEW} more`}</button>}
      {canTeach && list.length > 1 && <div className="flex flex-wrap items-center justify-between gap-x-2 border-t border-line py-1.5 pr-3 pl-5 text-sm text-muted"><span>{own || order ? "In your own order" : "Best exam average first"}</span><span className="flex">{own && sorting && <Button size="sm" variant="quiet" className="max-sm:min-h-11" disabled={moving} onClick={() => run(() => reorderClassPraises({ classId, mode: "auto" }))}>By average</Button>}<Button size="sm" variant="quiet" className="max-sm:min-h-11" aria-pressed={sorting} onClick={() => setSorting(!sorting)}>{sorting ? "Done" : "Change order"}</Button></span></div>}
      {full && <PraiseSheet p={full} me={me} open={shown!.open} onOpenChange={(open) => setShown({ id: full.id, open })} cheer={cheer} pending={pending} />}
    </Panel>
  );
}
