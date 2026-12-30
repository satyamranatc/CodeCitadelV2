import { makeLevel } from "@/server/actions/exams";
import type { ArtName } from "@/lib/roadmaps";
import { plural } from "@/lib/format";
import { levelsOf, type LevelTry } from "@/lib/self-practice";
import { ActionButton } from "./client";
import { Check, ChevronRight } from "./icons";
import Link from "./link";
import { RoadArt } from "./roadmap-art";
import { Badge, buttonClass, cx, Meter, Panel } from "./ui";

export interface LevelRow extends LevelTry { id: string; title: string; label: string; questions: number; minutes: number; /** Null until it has been tried. */ percent: number | null; working: boolean; attempts: number }

/** One word of the subject decides its picture. The longer names come first, so "JavaScript" isn't taken for "Java". */
const ART: [RegExp, ArtName][] = [[/python/, "snake"], [/power bi/, "chart"], [/sql|dbms/, "database"], [/excel/, "table"], [/javascript/, "bolt"], [/java/, "cup"], [/react/, "browser"], [/html|css/, "palette"], [/spring/, "server"], [/\bai\b/, "robot"], [/devops/, "rocket"], [/git/, "tree"], [/^c(\+\+)?$/, "chip"], [/api|network/, "network"], [/coa/, "gear"]];
const artOf = (subject: string) => ART.find(([r]) => r.test(subject.trim().toLowerCase()))?.[1] ?? "books";
const href = (subject: string) => `/exams?tab=self&subject=${encodeURIComponent(subject)}`;

export function SubjectCards({ subjects, staff }: { subjects: { id: string; name: string; rows: LevelRow[] }[]; staff: boolean }) {
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {subjects.map((s) => {
        const { passed, ready } = levelsOf(s.rows);
        return (
          <li key={s.id}>
            <Link href={href(s.name)} className="group flex h-full items-center gap-4 rounded-2xl border border-line bg-surface p-4 transition-[border-color,translate] duration-150 hover:-translate-y-0.5 hover:border-brand sm:p-5">
              <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-brand-soft"><RoadArt name={artOf(s.name)} className="size-12" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-lg leading-snug font-semibold group-hover:text-brand-strong">{s.name}</span>
                <span className="block text-sm text-muted">{!ready ? "Coming soon" : staff ? `${ready} of 5 levels ready` : passed ? `${passed} of 5 levels passed` : `${plural(ready, "level")} to try`}</span>
                {!staff && passed > 0 && <span className="mt-2 block"><Meter value={passed * 20} label={`${passed} of 5 levels passed`} /></span>}
              </span>
              <ChevronRight className="size-5 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** The five levels of one subject. `edit` is for the admin, who makes them. Teachers look, and students take them. */
export function SubjectLevels({ subject, rows, staff, edit }: { subject: string; rows: LevelRow[]; staff: boolean; edit: boolean }) {
  const { steps, passed, ready, next } = levelsOf(rows);
  return (
    <Panel className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-4 border-b border-line p-5 sm:p-6">
        <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-brand-soft"><RoadArt name={artOf(subject)} className="size-12" /></span>
        <div className="min-w-0 flex-1 basis-52">
          <h2 className="text-2xl">{subject}</h2>
          <p className="text-muted">{staff ? `${ready} of 5 levels ready. Students can take them as often as they like.` : !ready ? "The levels for this subject are being written." : passed === 5 ? "All five levels passed. You can still take any of them again." : "Go one level at a time. Take each as often as you like."}</p>
        </div>
        {!staff && ready > 0 && <div className="w-full sm:w-48"><p className="num mb-1.5 text-sm text-muted">{passed} of 5 passed</p><Meter value={passed * 20} label={`${passed} of 5 levels passed`} /></div>}
      </div>
      <ol className="divide-y divide-line">
        {steps.map(({ level, label, about, row }) => {
          const open = row?.status === "published", go = row && (edit || (!staff && open));
          const body = (
            <>
              <span className={cx("num grid size-11 shrink-0 place-items-center rounded-full font-semibold", row?.passed ? "bg-brand text-on-brand" : open ? "bg-brand-soft text-brand-strong" : "bg-sunken text-muted")}>{row?.passed ? <><Check className="size-5" aria-hidden /><span className="sr-only">Passed, level {level}</span></> : level}</span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1"><span className={cx("text-lg font-semibold", !open && "text-muted")}>{row?.label || label}</span>{staff && row && !open && <Badge>{row.status === "draft" ? "Draft" : "Closed"}</Badge>}</span>
                <span className="block text-sm text-muted">{open ? `${plural(row.questions, "question")}, ${row.minutes} min${staff ? `, ${plural(row.attempts, "attempt")}` : ""}` : about}</span>
              </span>
              {!staff && row && row.percent !== null && <span className={cx("num font-semibold", row.passed ? "text-brand-strong" : "text-muted")}>{row.percent}%</span>}
              {!staff && open && <span className={cx(buttonClass(level === next || row.working ? "primary" : "secondary", "sm"), "shrink-0")}>{row.working ? "Continue" : row.percent === null ? "Start" : "Try again"}</span>}
              {!open && !edit && <span className="shrink-0 text-sm text-muted">Coming soon</span>}
              {edit && row && <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden />}
            </>
          );
          const shape = "flex min-h-20 items-center gap-3 px-4 py-4 sm:gap-4 sm:px-6";
          return <li key={level}>{go ? <Link href={`/exams/${row.id}`} className={cx(shape, "transition-colors hover:bg-sunken")}>{body}</Link> : <div className={shape}>{body}{edit && !row && <ActionButton size="sm" variant="secondary" action={makeLevel.bind(null, { subject, level })}>Make this level</ActionButton>}</div>}</li>;
        })}
      </ol>
    </Panel>
  );
}
