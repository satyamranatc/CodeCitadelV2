"use client";
import dynamic from "next/dynamic";
import { AethriaMascot } from "./aethria-mascot";
import { LiveDot } from "./ui";

const WarmUp = dynamic(() => import("./warm-up").then((m) => m.WarmUp), { ssr: false, loading: () => <div className="min-h-80 rounded-3xl border border-line bg-surface" /> });
/** A student who came early. The class opens by itself, so there is nothing to press. */
export function WaitingRoom({ teacherName, schedule, subject }: { teacherName: string; schedule: string; subject: string }) {
  return (
    <div className="space-y-4">
      <section className="flex items-center gap-5 overflow-hidden rounded-3xl border border-line bg-linear-to-br from-brand-soft to-surface p-5 sm:gap-8 sm:p-8">
        <AethriaMascot quiet className="size-24 shrink-0 sm:size-32" />
        <div className="min-w-0"><p className="inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1 text-sm font-medium text-brand-strong shadow-sm"><LiveDot />You’re in the waiting room</p>
          <h2 className="mt-3 text-2xl">You’re early. Nice!</h2>
          <p className="mt-1 max-w-[52ch] text-muted">Keep this page open. When {teacherName} starts, the class opens here by itself.</p>
          {schedule && <p className="mt-2 text-sm font-medium">{schedule}</p>}</div>
      </section>
      <WarmUp subject={subject} />
    </div>
  );
}
