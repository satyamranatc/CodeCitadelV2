"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { NEWS_KINDS } from "@/lib/announcement";
import { fmtDateTime, fmtTimeShort, plural } from "@/lib/format";
import { cancelAnnouncement, sendAnnouncementNow } from "@/server/actions/classes";
import type { PlanView } from "@/server/announcements";
import { ActionButton } from "./client";
import { Badge, Panel } from "./ui";
import { Emojis } from "./community-emoji";

const TONE = { scheduled: "warn", published: "brand", cancelled: "neutral" } as const, LABEL = { scheduled: "Scheduled", published: "Published", cancelled: "Cancelled" }, DAY = 86_400_000;
const msLeft = (at?: string) => (at ? Math.max(0, +new Date(at) - Date.now()) : DAY);
const when = (p: PlanView) => (p.today ? `today, ${fmtTimeShort(p.at)}` : fmtDateTime(p.at));
function One({ classId, p }: { classId: string; p: PlanView }) {
  const ids = { id: classId, planId: p.id };
  return (
    <li className="flex flex-wrap items-start gap-x-4 gap-y-3 px-5 py-4">
      <div className="min-w-0 flex-1 basis-56">
        <p className="flex flex-wrap items-center gap-2 text-sm text-muted"><Badge tone={TONE[p.status]}>{LABEL[p.status]}</Badge>{p.kind && NEWS_KINDS[p.kind]}<span>{p.status === "scheduled" ? `Goes out ${when(p)}` : when(p)}</span></p>
        <p className="mt-1.5 line-clamp-2 break-words"><Emojis text={p.message} /></p>
        {(p.attached > 0 || p.why) && <p className="mt-0.5 text-sm text-muted">{p.why ?? plural(p.attached, "attachment")}</p>}
      </div>
      {p.status === "scheduled" && <div className="flex gap-2">
        <ActionButton variant="secondary" size="sm" action={() => sendAnnouncementNow(ids)} confirm={{ title: "Send it now?", body: "It goes to the class right away, with all its notifications.", cta: "Send now" }}>Send now</ActionButton>
        <ActionButton variant="quiet" size="sm" action={() => cancelAnnouncement(ids)} confirm={{ title: "Cancel this announcement?", body: `It won't go out, and nobody is told.${p.attached ? " Its files are deleted." : ""}`, cta: "Cancel announcement" }}>Cancel</ActionButton>
      </div>}
    </li>
  );
}
/** What a teacher scheduled for this class. Students never get this list. */
export function Planned({ classId, plans }: { classId: string; plans: PlanView[] }) {
  const router = useRouter(), wait = plans.filter((p) => p.status === "scheduled"), done = plans.filter((p) => p.status !== "scheduled"), next = wait[0]?.at;
  // A page left open shows it on the stream once it went out.
  useEffect(() => {
    const left = msLeft(next); if (left >= DAY) return;
    const again = [4000, 15_000].map((ms) => setTimeout(() => router.refresh(), left + ms));
    return () => again.forEach(clearTimeout);
  }, [next, router]);
  if (!plans.length) return null;
  return (
    <Panel aria-label="Scheduled announcements">
      {wait.length > 0 && <><h2 className="px-5 pt-5 text-base!">Scheduled</h2><ul className="divide-y divide-line">{wait.map((p) => <One key={p.id} classId={classId} p={p} />)}</ul></>}
      {done.length > 0 && <details className={wait.length ? "border-t border-line" : undefined}><summary className="px-5 py-4 font-medium marker:text-brand">Sent and cancelled ({done.length})</summary><ul className="divide-y divide-line border-t border-line">{done.map((p) => <One key={p.id} classId={classId} p={p} />)}</ul></details>}
    </Panel>
  );
}
