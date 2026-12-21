import type { Metadata } from "next";
import { ChevronRight } from "@/components/icons";
import Link from "@/components/link";
import { RoadArt } from "@/components/roadmap-art";
import { ShareExamButton } from "@/components/share-exam";
import { Badge, buttonClass, Choices, DateTile, Empty, LinkButton, List, PageHeader, Panel, Row, Section, type Tone } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { autoDeleteAt, effectiveCloseAt, examPhase, type ExamPhase } from "@/lib/exam-core";
import { fmtDateTime, plural } from "@/lib/format";
import { Attempt, Exam, Subject } from "@/lib/models";
import { can, isLearnerRole } from "@/lib/rbac";
import type { ArtName } from "@/lib/roadmaps";
import { requirePageUser } from "@/lib/session";
import type { AttemptDoc, ExamDoc, SubjectDoc } from "@/lib/types";
import { examsForStudent } from "@/server/dashboard";
import { maybeCleanupExams } from "@/server/exams";
export const metadata: Metadata = { title: "Exams" };

const normSubject = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
function matchesSubject(examSubject: string, subjectName: string) {
  const a = normSubject(examSubject), b = normSubject(subjectName);
  return a === b || a.startsWith(`${b} `) || b.startsWith(`${a} `);
}
function subjectArt(name: string): ArtName {
  const n = normSubject(name);
  if (n.includes("python")) return "snake";
  if (n.includes("power bi")) return "chart";
  if (n.includes("sql")) return "database";
  if (n.includes("excel")) return "table";
  if (n.includes("javascript")) return "bolt";
  if (n.includes("java")) return "cup";
  if (n.includes("react")) return "browser";
  if (n.includes("html") || n.includes("css")) return "palette";
  if (n.includes("spring")) return "server";
  if (n === "ai" || n.includes("ai ")) return "robot";
  if (n.includes("devops")) return "rocket";
  if (n.includes("git")) return "tree";
  if (n === "c" || n === "c++") return "chip";
  if (n.includes("rest") || n.includes("api") || n.includes("network")) return "network";
  if (n.includes("coa")) return "gear";
  return "books";
}

const when = (e: ExamDoc, p: ExamPhase, staff: boolean) => {
  const closeAt = effectiveCloseAt(e);
  if (p === "upcoming") return `Opens ${fmtDateTime(e.startDate)}`;
  if (p === "closed") {
    const delAt = staff ? autoDeleteAt(e) : null;
    return `Closed${closeAt ? ` ${fmtDateTime(closeAt)}` : ""}${delAt ? ` · Auto-deletes ${fmtDateTime(delAt)}` : ""}`;
  }
  return closeAt ? `Closes ${fmtDateTime(closeAt)}` : "Draft";
};
type Line = { exam: ExamDoc; phase: ExamPhase; end: React.ReactNode; passed?: boolean; attemptPct?: number | null };
const GROUPS: [ExamPhase, string][] = [["open", "Open now"], ["upcoming", "Coming up"], ["draft", "Drafts"], ["closed", "Closed"]];
const LEVEL_TONE: Record<number, Tone> = { 1: "brand", 2: "brand", 3: "gold", 4: "warn", 5: "danger" };
function Grouped({ rows, staff = false }: { rows: Line[]; staff?: boolean }) {
  return <div className="space-y-7 sm:space-y-10">{GROUPS.map(([phase, title]) => { const own = rows.filter((r) => r.phase === phase); return own.length ? <Section key={phase} title={title}><List>{own.map(({ exam: e, end }) => { const closeAt = effectiveCloseAt(e); return <Row key={String(e._id)} href={`/exams/${e._id}`} lead={<DateTile date={phase === "open" || phase === "closed" ? (closeAt ? new Date(closeAt) : null) : e.startDate} tone={phase === "open" ? "brand" : "plain"} />} title={<span className="leading-snug sm:text-lg">{e.title}</span>} sub={<><span className="block">{e.subject}, {plural(e.questionCount, "question")}, {e.duration} min</span><span className="block">{when(e, phase, staff)}</span></>} end={end} aside={<ShareExamButton examId={String(e._id)} title={e.title} variant="ghost" />} />; })}</List></Section> : null; })}</div>;
}
/** Looks like a button, but the whole row is the link. */
const go = (text: string) => <span className={buttonClass("primary", "sm")}>{text}</span>;
const tag = (tone: Tone, text: string) => <Badge tone={tone}>{text}</Badge>;

export default async function Exams({ searchParams }: { searchParams: Promise<{ tab?: string; subject?: string }> }) {
  const user = await requirePageUser();
  const { tab: rawTab, subject: rawSubject } = await searchParams;
  const tab = rawTab === "self" ? "self" : "class";
  const selectedSubject = rawSubject?.trim() || "";
  await connectDb();
  await maybeCleanupExams();

  const learner = isLearnerRole(user.role);
  const canCreate = !learner && can(user, "exams:manage");

  const [subjects, rows] = await Promise.all([
    tab === "self" ? Subject.find().select("name modules").sort({ name: 1 }).lean<SubjectDoc[]>() : Promise.resolve([] as SubjectDoc[]),
    (async (): Promise<Line[]> => {
      if (learner) {
        const list = await examsForStudent(user);
        return list.map(({ exam, phase, attempt }) => ({
          exam, phase,
          passed: attempt && attempt.status !== "in-progress" ? attempt.score >= exam.passingMarks : false,
          attemptPct: attempt && attempt.status !== "in-progress" ? Math.round(attempt.percentage) : null,
          end: attempt?.status === "in-progress" ? go("Continue") : attempt ? tag("brand", `${Math.round(attempt.percentage)}%`) : phase === "open" ? go("Start") : phase === "closed" ? tag("neutral", "Not taken") : null,
        }));
      }
      const exams = await Exam.find(can(user, "reports:view:institute") ? {} : { teacherId: user.id }).sort({ startDate: -1 }).limit(300).lean<ExamDoc[]>();
      const attempts = await Attempt.find({ examId: { $in: exams.map((e) => e._id) } }).select("examId status").lean<AttemptDoc[]>();
      return exams.map((exam) => {
        const own = attempts.filter((a) => String(a.examId) === String(exam._id));
        const now = own.filter((a) => a.status === "in-progress").length;
        return { exam, phase: examPhase(exam), end: now ? tag("brand", `${now} writing now`) : <span className="num text-sm text-muted">{plural(own.length, "attempt")}</span> };
      });
    })(),
  ]);

  const tabs = (
    <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
      <Choices
        label="Exams view"
        items={[
          { href: "/exams", label: "Class", on: tab === "class" },
          { href: "/exams?tab=self", label: "Try By Yourself", on: tab === "self" },
        ]}
      />
      {tab === "self" && selectedSubject && (
        <LinkButton href="/exams?tab=self" variant="secondary" size="sm">
          All subjects
        </LinkButton>
      )}
    </div>
  );

  const header = (
    <PageHeader title="Exams and quizzes" art={<RoadArt name="target" />}>
      {canCreate && rows.length > 0 && <LinkButton variant="secondary" href="/question-bank/new">From past tests</LinkButton>}
      {canCreate && <LinkButton href={selectedSubject ? `/exams/new?subject=${encodeURIComponent(selectedSubject)}&kind=quiz&type=open` : "/exams/new"}>New exam</LinkButton>}
    </PageHeader>
  );

  if (tab === "self") {
    const selfRows = rows.filter((r) => r.exam.examType === "open" || r.exam.selfPractice);
    if (selectedSubject) {
      const matched = selfRows.filter((r) => matchesSubject(r.exam.subject, selectedSubject));
      const levels = matched.filter((r) => r.exam.selfPractice && r.exam.level).sort((a, b) => (a.exam.level ?? 0) - (b.exam.level ?? 0));
      const otherQuizzes = matched.filter((r) => !(r.exam.selfPractice && r.exam.level));
      return (
        <>
          {header}
          {tabs}
          <div className="mb-6 flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-surface p-4 sm:p-5">
            <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand-soft p-2">
              <RoadArt name={subjectArt(selectedSubject)} className="size-10" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-xl">{selectedSubject}</h2>
              <p className="text-sm text-muted">
                {levels.length
                  ? `${levels.length} progressive levels (Beginner to Master) with MCQs, coding challenges & AI coaching`
                  : matched.length
                    ? `${plural(matched.length, "self-practice test")} available`
                    : "No self-practice quizzes published for this subject yet."}
              </p>
            </div>
            {canCreate && (
              <LinkButton size="sm" href={`/exams/new?subject=${encodeURIComponent(selectedSubject)}&kind=quiz&type=open`}>
                New {selectedSubject} quiz
              </LinkButton>
            )}
          </div>

          {levels.length > 0 && (
            <Section title="Progressive levels (Beginner → Master)" className="mb-9">
              <ol className="space-y-3.5">
                {levels.map(({ exam: e, end, passed }) => (
                  <li key={String(e._id)}>
                    <Panel className="overflow-hidden transition-colors hover:border-brand">
                      <div className="flex flex-wrap items-start gap-4 p-5 sm:p-6">
                        <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-soft text-lg font-bold text-brand-strong num">
                          L{e.level}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge tone={LEVEL_TONE[e.level ?? 1] ?? "brand"}>{e.levelLabel || `Level ${e.level}`}</Badge>
                            <span className="text-xs font-medium text-muted">
                              {plural(e.questionCount, "question")} · {e.duration} min · {e.totalMarks} marks · AI code review
                            </span>
                            {passed && <Badge tone="brand">Passed</Badge>}
                          </div>
                          <Link href={`/exams/${e._id}`} className="mt-2 block text-lg font-semibold hover:text-brand-strong">
                            {e.title}
                          </Link>
                          {e.description && <p className="mt-1 text-sm leading-relaxed text-muted">{e.description}</p>}
                          {!!e.modules?.length && (
                            <ul className="mt-3 flex flex-wrap gap-1.5">
                              {e.modules.map((m) => (
                                <li key={m} className="rounded-full bg-sunken px-2.5 py-0.5 text-xs font-medium text-muted">
                                  {m}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-2 self-center">
                          <ShareExamButton examId={String(e._id)} title={e.title} variant="ghost" />
                          <Link href={`/exams/${e._id}`}>{end ?? go("Start")}</Link>
                        </div>
                      </div>
                    </Panel>
                  </li>
                ))}
              </ol>
            </Section>
          )}

          {otherQuizzes.length > 0 && (
            <Section title={levels.length ? "More practice quizzes" : "Practice quizzes"}>
              <Grouped rows={otherQuizzes} staff={!learner} />
            </Section>
          )}

          {!levels.length && !otherQuizzes.length && (
            <Empty
              title={`No ${selectedSubject} quizzes yet`}
              action={canCreate ? <LinkButton href={`/exams/new?subject=${encodeURIComponent(selectedSubject)}&kind=quiz&type=open`}>Create quiz</LinkButton> : <LinkButton variant="secondary" href="/exams?tab=self">Browse other subjects</LinkButton>}
            >
              Self-practice quizzes for {selectedSubject} will appear here as soon as they are published.
            </Empty>
          )}
        </>
      );
    }

    return (
      <>
        {header}
        {tabs}
        {subjects.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {subjects.map((s) => {
              const matched = selfRows.filter((r) => matchesSubject(r.exam.subject, s.name));
              const levelCount = matched.filter((r) => r.exam.selfPractice && r.exam.level).length;
              const openCount = matched.filter((r) => r.phase === "open").length;
              return (
                <Link
                  key={String(s._id)}
                  href={`/exams?tab=self&subject=${encodeURIComponent(s.name)}`}
                  className="group block rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  <Panel className="flex h-full flex-col p-5 transition-all duration-200 group-hover:-translate-y-1 group-hover:border-brand group-hover:shadow-md">
                    <div className="flex items-start justify-between gap-3">
                      <div className="grid size-16 place-items-center rounded-2xl bg-brand-soft p-2.5">
                        <RoadArt name={subjectArt(s.name)} className="size-12" />
                      </div>
                      {levelCount > 0 ? (
                        <Badge tone="brand">{levelCount} levels</Badge>
                      ) : openCount > 0 ? (
                        <Badge tone="brand">{openCount} open</Badge>
                      ) : matched.length > 0 ? (
                        <Badge tone="neutral">{plural(matched.length, "test")}</Badge>
                      ) : (
                        <Badge tone="neutral">Practice</Badge>
                      )}
                    </div>
                    <h2 className="mt-4 text-lg group-hover:text-brand-strong">{s.name}</h2>
                    <p className="mt-1 flex-1 text-sm text-muted">
                      {levelCount > 0
                        ? "Beginner to Master · MCQs, coding & AI review"
                        : (
                          <>
                            {s.modules?.length ? `${plural(s.modules.length, "module")} · ` : ""}
                            {openCount > 0
                              ? `${plural(openCount, "open quiz")} ready to attempt`
                              : matched.length > 0
                                ? `${plural(matched.length, "past quiz")} in this subject`
                                : "Self-practice quizzes coming soon"}
                          </>
                        )}
                    </p>
                    <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-sm font-semibold text-brand-strong">
                      <span>{levelCount > 0 ? "Start Level 1 → 5" : "Try by yourself"}</span>
                      <ChevronRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                    </div>
                  </Panel>
                </Link>
              );
            })}
          </div>
        ) : (
          <Empty title="No subjects listed yet">Subjects added by the institute will appear here as practice cards.</Empty>
        )}
      </>
    );
  }

  const classRows = rows.filter((r) => !r.exam.selfPractice);
  return (
    <>
      {header}
      {tabs}
      {classRows.length ? (
        <Grouped rows={classRows} staff={!learner} />
      ) : (
        <Empty title={learner ? "No exams yet" : "Create your first exam"} action={canCreate ? <LinkButton href="/exams/new">New exam</LinkButton> : undefined}>
          {learner ? "When your teacher publishes an exam or quiz, it will show up here." : "Write questions yourself, import a CSV, or draft them with AI."}
        </Empty>
      )}
    </>
  );
}
