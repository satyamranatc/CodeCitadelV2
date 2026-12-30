import { notFound } from "next/navigation";
import { ActionButton, Tabs } from "@/components/client";
import { ShareExamButton } from "@/components/share-exam";
import { Badge } from "@/components/ui";
import { examPhase } from "@/lib/exam-core";
import { isStaff, requirePageUser } from "@/lib/session";
import { duplicateExam, setExamStatus } from "@/server/actions/exams";
import { findExam, ownsExam } from "@/server/exams";

export default async function ExamLayout({ children, params }: LayoutProps<"/exams/[id]">) {
  const user = await requirePageUser();
  const { id } = await params;
  const exam = await findExam(id);
  if (!exam) notFound();
  if (!isStaff(user)) return children;
  if (!ownsExam(exam, user)) notFound();
  const phase = examPhase(exam), base = `/exams/${id}`;
  return (
    <>
      <div className="print:hidden">
        <header className="mb-3 flex flex-wrap items-start justify-between gap-x-4 gap-y-3 sm:mb-4"><div className="min-w-0"><h1 className="break-words max-sm:text-[1.625rem]">{exam.title}</h1><p className="mt-1 flex items-center gap-2 text-muted">{exam.subject}<Badge tone={phase === "open" ? "brand" : phase === "upcoming" ? "gold" : "neutral"}>{{ draft: "Draft", upcoming: "Scheduled", open: "Open", closed: "Closed" }[phase]}</Badge></p></div>
          <div className="flex items-center gap-2 max-sm:w-full"><ShareExamButton examId={id} title={exam.title} variant="surface" /><div className="flex flex-1 gap-2 max-sm:*:flex-1"><ActionButton variant="secondary" action={duplicateExam.bind(null, { id })}>Duplicate</ActionButton>
            {phase === "open" || phase === "upcoming" ? <ActionButton variant="secondary" action={setExamStatus.bind(null, { id, status: "expired" })} confirm={exam.answerVisibility === "after-close" && phase === "open" ? { title: "Open the results now?", body: "Everyone who has submitted sees the correct answers, and no new attempts can start. Students still writing can finish.", cta: "Open results" } : { title: "Close this exam?", body: "No new attempts can start. Students already writing can finish.", cta: "Close exam" }}>{exam.answerVisibility === "after-close" && phase === "open" ? "Open results" : "Close exam"}</ActionButton>
              : <ActionButton action={setExamStatus.bind(null, { id, status: "published" })} confirm={{ title: phase === "draft" ? "Publish this exam?" : "Open this exam again?", body: exam.examType === "open" ? "Anyone on CodeCitadel can see and take it during its open time, even if they don't follow you." : "Students in the chosen classes can take it during its open time.", cta: phase === "draft" ? "Publish" : "Open again" }}>{phase === "draft" ? "Publish" : "Open again"}</ActionButton>}</div></div></header>
        <Tabs items={[{ href: `${base}/questions`, label: "Questions" }, { href: `${base}/monitor`, label: "Monitor" }, { href: `${base}/results`, label: "Results and analytics" }, { href: `${base}/settings`, label: "Settings" }]} />
      </div>
      {children}
    </>
  );
}
