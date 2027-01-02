import { LETTER_KINDS, LETTER_TOPICS, OFFICE_WORDS, STATE_TONE, STATE_WORDS, type LetterKind, type LetterState, type LetterView, type StepView } from "@/lib/letters";
import { fmtAgo, fmtDateTime } from "@/lib/format";
import { Bulb, Check, Flag, Heart } from "./icons";
import { Avatar, Badge, cx } from "./ui";

/* What a complaint, a suggestion or feedback looks like, for the student and for the office. None of it needs the browser. */
export const LETTER_ICON = { complaint: Flag, suggestion: Bulb, feedback: Heart } as const;
const SOFT = { complaint: "bg-warn-soft text-warn", suggestion: "bg-brand-soft text-brand-strong", feedback: "bg-gold-soft text-gold" };
export const LetterMark = ({ kind, className = "size-11" }: { kind: LetterKind; className?: string }) => { const Icon = LETTER_ICON[kind]; return <span aria-hidden className={cx("grid shrink-0 place-items-center rounded-xl [&>svg]:size-1/2", SOFT[kind], className)}><Icon /></span>; };
export const StateBadge = ({ state, office }: { state: LetterState; office?: boolean }) => <Badge tone={STATE_TONE[state]}>{(office ? OFFICE_WORDS : STATE_WORDS)[state]}</Badge>;
export const LetterTags = ({ l }: { l: Pick<LetterView, "kind" | "topic"> }) => <>{LETTER_KINDS[l.kind]}, {LETTER_TOPICS[l.topic].toLowerCase().replace("codecitadel", "CodeCitadel")}</>;

const WAY: [LetterState, string][] = [["sent", "Sent"], ["seen", "Seen"], ["working", "In progress"], ["solved", "Solved"]];
/** How far it has come, so nobody has to ask. */
export function LetterWay({ state }: { state: LetterState }) {
  const at = state === "closed" ? 3 : WAY.findIndex(([s]) => s === state);
  return (
    <ol aria-label="How far it is" className="isolate grid grid-cols-4">{WAY.map(([s, name], i) => { const past = i <= at, last = i === at; return (
      <li key={s} aria-current={last ? "step" : undefined} className="relative flex flex-col items-center gap-2 text-center">
        {i > 0 && <span aria-hidden className={cx("absolute top-3.5 right-1/2 h-0.5 w-full -translate-y-1/2", past ? "bg-brand" : "bg-line-strong")} />}
        <span aria-hidden className={cx("relative z-10 grid size-7 place-items-center rounded-full [&>svg]:size-4", past ? "bg-brand text-on-brand" : "border-2 border-line-strong bg-surface")}>{past && <Check />}</span>
        <span className={cx("text-sm leading-tight", last ? "font-semibold" : past ? "" : "text-muted")}>{i === 3 && state === "closed" ? "Closed" : name}</span>
      </li>
    ); })}</ol>
  );
}

const DID: Partial<Record<LetterState, string>> = { working: "started working on it", solved: "marked it as solved", closed: "closed it" };
/** What one step was, in words. Opening it by the student means they wrote again after it was done. */
const did = (s: StepView) => (s.to === "seen" ? (s.office ? "opened it" : "opened it again") : s.to ? DID[s.to] : "");
/** What was written and done since, oldest first. */
export function LetterTalk({ l, office }: { l: LetterView; /** Seen from the office's side. */ office?: boolean }) {
  if (!l.steps.length) return null;
  return (
    <ol className="space-y-5">{l.steps.map((s, i) => {
      const when = <time dateTime={s.at} title={fmtDateTime(s.at)} suppressHydrationWarning>{fmtAgo(s.at)}</time>, who = !office && !s.office ? "You" : s.name, what = did(s);
      if (!s.text) return <li key={i} className="flex items-center gap-3 text-sm text-muted"><span aria-hidden className="grid w-10 shrink-0 place-items-center"><span className="size-2 rounded-full bg-line-strong" /></span><span>{who} {what}, {when}</span></li>;
      return <li key={i} className="flex items-start gap-3"><Avatar name={s.name} className="size-10 text-sm" /><div className={cx("min-w-0 flex-1 rounded-2xl rounded-tl-sm px-4 py-3", s.office ? "bg-brand-soft" : "bg-sunken")}><p className="flex flex-wrap items-baseline gap-x-2 text-sm"><span className="font-semibold">{who}</span>{s.office && !office && <span className="text-muted">from the office</span>}<span className="text-muted">{when}</span></p><p className="prose-text mt-1">{s.text}</p>{what && <p className="mt-2 text-sm font-medium">{who} {what}.</p>}</div></li>;
    })}</ol>
  );
}
