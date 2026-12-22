import { isValidObjectId } from "mongoose";
import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { RunAgain } from "@/components/checks";
import { TestResults } from "@/components/test-results";
import { ClassworkEditor, DeleteClasswork, GradeForm, YourWork } from "@/components/classwork-forms";
import { CourseHomeworkBoard, CourseHomeworkCard, CourseHomeworkModal } from "@/components/course-homework";
import { HomeworkAnswers, HomeworkBoard, HomeworkList, HomeworkMeter } from "@/components/homework";
import { MarkBySolved } from "@/components/homework-picker";
import { NotebookAiReport, NotebookAssignmentModal, NotebookPreview, StudentNotebook } from "@/components/notebook-ui";
import { Comments } from "@/components/stream";
import { Avatar, Badge, Button, buttonClass, cx, Empty, Facts, Panel } from "@/components/ui";
import { KINDS, kindOf, WorkArt } from "@/components/work-art";
import { forStudent, testsKey } from "@/lib/checks";
import { fmtDateTime, isPast, plural, toLocalInput } from "@/lib/format";
import { langOf } from "@/lib/labs";
import { connectDb } from "@/lib/db";
import { Classwork, Submission, User } from "@/lib/models";
import { sanitizeNotebookHtml } from "@/lib/notebook-templates";
import { requirePageUser } from "@/lib/session";
import { plain, type ClassworkDoc, type LinkItem, type SubmissionDoc, type UserDoc } from "@/lib/types";
import { classForPage } from "@/server/classes";
import { commentsFor } from "@/server/comments";
import { courseProgressFor } from "@/server/course-homework";
import { answersOf, progressOf } from "@/server/homework";
export const metadata: Metadata = { title: "Homeworks & Assignments" };

const LinkList = ({ links }: { links: LinkItem[] }) => links.length ? <ul className="mt-4 space-y-1">{links.map((l) => <li key={l.url}><a href={l.url} target="_blank" rel="noreferrer" className="break-all font-medium text-brand-strong underline underline-offset-4">{l.label || l.url}</a></li>)}</ul> : null;

export default async function Work({ params, searchParams }: PageProps<"/classes/[id]/classwork/[workId]">) {
  const user = await requirePageUser();
  const { id, workId } = await params;
  // Both are asked for at once. Nothing is shown unless this person is in the class.
  const [{ batch, canTeach }, work] = await Promise.all([classForPage(id, user), isValidObjectId(workId) && isValidObjectId(id) ? connectDb().then(() => Classwork.findOne({ _id: workId, batch: id }).lean<ClassworkDoc>()) : null]);
  if (!work || (work.status === "draft" && !canTeach)) notFound();
  const viewer = { id: user.id, canTeach };
  const [comments, sub, mine, students, subs] = await Promise.all([
    commentsFor([work._id], viewer),
    canTeach ? null : Submission.findOne({ classwork: workId, student: user.id }).lean<SubmissionDoc>(), canTeach ? null : commentsFor([work._id], viewer, user.id),
    canTeach ? User.find({ _id: { $in: batch.students } }).select("name photo").sort({ name: 1 }).lean<UserDoc[]>() : [], canTeach ? Submission.find({ classwork: workId }).lean<SubmissionDoc[]>() : [],
  ]), pub = comments.get(workId) ?? [];
  const notebook = work.notebook ?? null;
  const courseIdStr = work.courseId ? String(work.courseId) : "";
  const head = (
    <Panel className="p-5 sm:p-7"><div className="flex flex-wrap items-start justify-between gap-4"><div className="flex min-w-0 flex-1 basis-60 items-center gap-4"><WorkArt kind={kindOf(work)} className="size-14 sm:size-16" /><div className="min-w-0"><p className="text-sm text-muted">{KINDS[kindOf(work)][0]}</p><h2 className="text-2xl break-words">{work.title}</h2></div></div>
      {canTeach && (user.role === "admin" || work.type !== "material") && (
        <div className="flex gap-2">
          {courseIdStr ? (
            <CourseHomeworkModal
              classId={id}
              topics={[]}
              trigger={<Button variant="secondary" size="sm">Edit</Button>}
              value={{
                classworkId: workId,
                title: work.title,
                instructions: work.instructions,
                topic: work.topic,
                points: work.points,
                dueAt: toLocalInput(work.dueAt),
                allowLate: work.allowLate,
                status: work.status,
                courseId: courseIdStr,
              }}
            />
          ) : notebook ? (
            <NotebookAssignmentModal
              classId={id}
              topics={[]}
              trigger={<Button variant="secondary" size="sm">Edit</Button>}
              value={{
                classworkId: workId,
                title: work.title,
                instructions: work.instructions,
                topic: work.topic,
                links: plain(work.links),
                points: work.points,
                dueAt: toLocalInput(work.dueAt),
                allowLate: work.allowLate,
                status: work.status,
                notebook: plain(notebook),
              }}
            />
          ) : (
            <ClassworkEditor notes={user.role === "admin"} classId={id} topics={[]} trigger={<Button variant="secondary" size="sm">Edit</Button>} value={{ classworkId: workId, type: work.type, title: work.title, instructions: work.instructions, topic: work.topic, links: plain(work.links), points: work.points, dueAt: toLocalInput(work.dueAt), allowLate: work.allowLate, status: work.status, code: work.code ? plain(work.code) : null, practice: work.practice?.length ? [...work.practice] : null }} />
          )}
          <DeleteClasswork classId={id} id={workId} />
        </div>
      )}</div>
      <p className="mt-3 text-muted">{[courseIdStr && "Course completion · Auto-tracked", notebook && "Digital notebook · AI evaluated", work.practice?.length && `${plural(work.practice.length, "question")} from Practice`, work.code && `${langOf(work.code.lang)?.name}, marks itself`, work.status === "draft" && "Draft, only you can see it", work.points && `${work.points} points`, work.dueAt && `Due ${fmtDateTime(work.dueAt)}`].filter(Boolean).join(". ") || `Posted ${fmtDateTime(work.createdAt)}`}</p>
      {work.instructions && (notebook ? (
        <div className="mt-5 text-[15px] leading-relaxed text-ink [&_h2]:mt-3 [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:mt-2 [&_h3]:font-semibold [&_p]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_blockquote]:border-l-2 [&_blockquote]:border-brand [&_blockquote]:pl-3 [&_blockquote]:italic [&_code]:rounded [&_code]:bg-sunken [&_code]:px-1 [&_mark]:rounded [&_mark]:bg-[#fef08a] [&_mark]:px-1" dangerouslySetInnerHTML={{ __html: sanitizeNotebookHtml(work.instructions) }} />
      ) : (
        <p className="prose-text mt-5">{work.instructions}</p>
      ))}
      {notebook && (notebook.topics?.length > 0 || notebook.criteria?.length > 0) && (
        <div className="mt-5 grid gap-4 rounded-2xl border border-line bg-sunken/40 p-4 sm:grid-cols-2">
          {notebook.topics?.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Topics to cover</p>
              <ol className="space-y-1 text-sm text-ink">
                {notebook.topics.map((t, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="num font-semibold text-brand-strong">{i + 1}.</span>
                    <span>{t}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
          {notebook.criteria?.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Evaluation criteria</p>
              <ul className="flex flex-wrap gap-1.5">
                {notebook.criteria.map((c, i) => (
                  <li key={i} className="rounded-full border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink/90">{c}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
      <LinkList links={work.links} /></Panel>
  );
  const classComments = <Panel className="mt-5 p-5 sm:p-7"><h3 className="mb-4">Class comments</h3><Comments classId={id} parent={workId} items={pub} canComment={canTeach || batch.studentsCanComment !== false} /></Panel>;
  if (work.type === "material") return <div className="max-w-3xl">{head}{classComments}</div>;

  const [homework, courseHw] = await Promise.all([
    work.practice?.length ? progressOf(work, canTeach ? students.map((s) => String(s._id)) : [user.id]) : Promise.resolve(null),
    work.courseId ? courseProgressFor(work, canTeach ? students.map((s) => String(s._id)) : [user.id]) : Promise.resolve(null),
  ]);

  if (!canTeach) {
    const late = isPast(work.dueAt), hw = homework?.of(user.id), cw = courseHw?.of(user.id);
    if (courseHw && cw) {
      return (
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_25rem]">
          <div className="space-y-5">
            {head}
            <CourseHomeworkCard course={courseHw.course} mine={cw} />
            {classComments}
          </div>
          <div className="space-y-6">
            <Panel className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <h3>Your progress</h3>
                {cw.all ? <Badge tone="brand">{cw.late ? "Finished late" : "Finished"}</Badge> : sub?.status === "returned" ? <Badge tone="brand">Returned</Badge> : late ? <Badge tone="danger">{cw.done ? "Not finished" : "Missing"}</Badge> : <Badge tone="warn">In progress</Badge>}
              </div>
              {sub?.status === "returned" && (
                <div className="mb-4 rounded-xl bg-brand-soft p-4">
                  {sub.grade !== null && <p className="num text-2xl font-semibold">{sub.grade}<span className="text-base font-normal text-muted"> out of {work.points}</span></p>}
                  {sub.feedback && <p className="prose-text mt-1">{sub.feedback}</p>}
                </div>
              )}
              <p className="text-sm text-muted">
                {cw.all
                  ? "You finished every lesson in this course. Your homework is marked complete automatically."
                  : "Open the course and mark each lesson as you complete it. Once you reach 100%, this homework turns itself in automatically."}
              </p>
            </Panel>
            <Panel className="p-5"><h3 className="mb-4">Private comments</h3><Comments classId={id} parent={workId} items={mine?.get(workId) ?? []} canComment privateFor={user.id} label="Ask your teacher" /></Panel>
          </div>
        </div>
      );
    }
    if (notebook) {
      return (
        <div className="space-y-6">
          {head}
          <Panel className="p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg">Your notebook</h3>
              {sub?.status === "returned" ? <Badge tone="brand">Returned</Badge> : sub?.status === "turned_in" ? <Badge tone="brand">{sub.late ? "Turned in late" : "Turned in"}</Badge> : late ? <Badge tone="danger">Missing</Badge> : <Badge tone="warn">To do</Badge>}
            </div>
            {sub?.status === "returned" && (
              <div className="mb-5 rounded-xl bg-brand-soft p-4">
                {sub.grade !== null && <p className="num text-2xl font-semibold">{sub.grade}<span className="text-base font-normal text-muted"> out of {work.points}</span></p>}
                {sub.feedback && <p className="prose-text mt-1">{sub.feedback}</p>}
              </div>
            )}
            <StudentNotebook
              key={`${sub?.status ?? "draft"}-${sub?.updatedAt ? +new Date(sub.updatedAt) : 0}`}
              classId={id}
              workId={workId}
              title={work.title}
              config={plain(notebook)}
              status={sub?.status ?? "draft"}
              initialHtml={sub?.notebookHtml || (sub?.text ? `<p>${sub.text.replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br/>")}</p>` : "")}
              initialLinks={plain(sub?.links ?? [])}
              locked={late && !work.allowLate}
            />
            {(sub?.aiReview || sub?.status === "turned_in") && (
              <div className="mt-5">
                <NotebookAiReport
                  review={sub?.aiReview ? plain(sub.aiReview) : null}
                  classId={id}
                  workId={workId}
                  waiting={sub?.status === "turned_in" && !sub?.aiReview}
                />
              </div>
            )}
          </Panel>
          <div className="grid gap-6 lg:grid-cols-2">
            <Panel className="p-5 sm:p-6"><h3 className="mb-4">Private comments</h3><Comments classId={id} parent={workId} items={mine?.get(workId) ?? []} canComment privateFor={user.id} label="Ask your teacher" /></Panel>
            <Panel className="p-5 sm:p-6"><h3 className="mb-4">Class comments</h3><Comments classId={id} parent={workId} items={pub} canComment={canTeach || batch.studentsCanComment !== false} /></Panel>
          </div>
        </div>
      );
    }
    return (
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_25rem]"><div>{head}{homework && <div className="mt-5"><HomeworkList items={homework.items} mine={hw} /></div>}{classComments}</div>
        <div className="space-y-6"><Panel className="p-5"><div className="mb-4 flex items-center justify-between"><h3>Your work</h3>{hw?.all ? <Badge tone="brand">{hw.late ? "Finished late" : "Finished"}</Badge> : sub?.status === "returned" ? <Badge tone="brand">Returned</Badge> : sub?.status === "turned_in" ? <Badge tone="brand">{sub.late ? "Turned in late" : "Turned in"}</Badge> : late ? <Badge tone="danger">{hw?.done ? "Not finished" : "Missing"}</Badge> : <Badge tone="warn">To do</Badge>}</div>
          {sub?.status === "returned" && <div className="mb-5 rounded-xl bg-brand-soft p-4">{sub.grade !== null && <p className="num text-2xl font-semibold">{sub.grade}<span className="text-base font-normal text-muted"> out of {work.points}</span></p>}{sub.feedback && <p className="prose-text mt-1">{sub.feedback}</p>}</div>}
          {hw ? <div className="space-y-4"><HomeworkMeter done={hw.done} total={hw.total} /><p className="text-muted">{hw.all ? "Every question is solved. There is nothing to turn in." : late && !work.allowLate ? "The due date has passed. What you solve now doesn’t count here, but it is still good practice." : "Open a question and solve it. It is ticked here by itself, and there is nothing to turn in."}</p></div> : work.code ? <div className="space-y-5">{sub?.check && <div><p className="mb-3 font-medium">{sub.check.passed} of {sub.check.total} tests passed</p><TestResults rows={forStudent(plain(sub.check.rows))} /></div>}{late && !work.allowLate ? <p className="text-muted">The due date has passed and late work isn&rsquo;t accepted.</p> : <><Link href={`/labs/${workId}`} className={buttonClass("primary")}>{sub?.check ? "Open in Labs again" : "Solve it in Labs"}</Link>{!sub?.check && <p className="text-sm text-muted">Your code is run against {work.code.tests.length} tests. You see your marks straight away and can try again.</p>}</>}</div>
            : <YourWork key={sub?.status} classId={id} workId={workId} status={sub?.status ?? "draft"} text={sub?.text ?? ""} links={plain(sub?.links ?? [])} locked={late && !work.allowLate} />}</Panel>
          <Panel className="p-5"><h3 className="mb-4">Private comments</h3><Comments classId={id} parent={workId} items={mine?.get(workId) ?? []} canComment privateFor={user.id} label="Ask your teacher" /></Panel></div></div>
    );
  }

  const byStudent = new Map(subs.map((s) => [String(s.student), s]));
  const order = (s: UserDoc) => ({ turned_in: 0, draft: 1, returned: 2 })[byStudent.get(String(s._id))?.status ?? "draft"];
  students.sort((a, b) => order(a) - order(b));
  const chosenId = (await searchParams).student, chosen = students.find((s) => String(s._id) === chosenId) ?? students[0];
  const code = work.code ? { classId: id, workId, lang: work.code.lang, inputs: work.code.tests.map((t) => t.input), testsKey: testsKey(work.code.tests) } : null;
  const runnable = subs.filter((s) => s.status !== "draft" && s.text).map((s) => ({ studentId: String(s.student), code: s.text }));
  const pickedOne = !homework || chosenId !== undefined, answers = homework && chosen && pickedOne ? await answersOf(work, String(chosen._id)) : null, theirProgress = chosen && homework?.of(String(chosen._id));
  const theirs = chosen && byStudent.get(String(chosen._id)), priv = chosen ? (await commentsFor([work._id], viewer, String(chosen._id))).get(workId) ?? [] : [];
  if (courseHw) {
    const all = students.map((s) => courseHw.of(String(s._id)));
    const theirCourse = chosen ? courseHw.of(String(chosen._id)) : null;
    return (
      <>
        {head}
        <div className="mt-5"><CourseHomeworkCard course={courseHw.course} /></div>
        <div className="mt-7">
          <Facts items={[
            ["Finished", all.filter((p) => p.all).length],
            ["In progress", all.filter((p) => !p.all && p.done > 0).length],
            ["Not started", all.filter((p) => !p.done).length],
            ["In the class", students.length],
          ]} />
        </div>
        <div className="mt-6">
          {students.length ? (
            <CourseHomeworkBoard
              chosen={chosen ? String(chosen._id) : undefined}
              people={students.map((s) => {
                const x = byStudent.get(String(s._id));
                return {
                  id: String(s._id),
                  name: s.name,
                  photo: s.photo,
                  state: courseHw.of(String(s._id)),
                  grade: x?.status === "returned" ? (x.grade === null ? "Done" : `${x.grade}${work.points === null ? "" : `/${work.points}`}`) : "",
                };
              })}
            />
          ) : (
            <Empty title="No students in this class yet">Share the class code from the Stream page.</Empty>
          )}
        </div>
        {chosen && theirCourse && (
          <Panel className="mt-6 p-5 sm:p-7">
            <h3 className="text-xl">{chosen.name}</h3>
            <p className="mb-4 text-muted">
              {theirCourse.done} of {theirCourse.total} lessons completed ({theirCourse.percent}%)
              {theirCourse.late ? " · finished after the due date" : ""}
            </p>
            <div className="grid gap-8 border-t border-line pt-6 xl:grid-cols-2">
              <GradeForm
                key={`${chosen._id}${theirs?.returnedAt}`}
                classId={id}
                workId={workId}
                studentId={String(chosen._id)}
                points={work.points}
                grade={theirs?.status === "returned" ? theirs.grade : theirCourse.marks}
                feedback={theirs?.feedback ?? ""}
              />
              <div>
                <h4 className="mb-3 font-medium">Private comments</h4>
                <Comments classId={id} parent={workId} items={priv} canComment privateFor={String(chosen._id)} label={`Write to ${chosen.name.split(" ")[0]}`} />
              </div>
            </div>
          </Panel>
        )}
        {classComments}
      </>
    );
  }
  if (homework) {
    const all = students.map((s) => homework.of(String(s._id))), waiting = students.filter((s) => (byStudent.get(String(s._id))?.status ?? "draft") === "draft").length;
    return (
      <>{head}
        <div className="mt-7 flex flex-wrap items-end justify-between gap-5"><Facts items={[["Finished", all.filter((p) => p.all).length], ["Part done", all.filter((p) => !p.all && p.done > 0).length], ["Nothing solved yet", all.filter((p) => !p.done).length], ["In the class", students.length]]} />{isPast(work.dueAt) && work.points !== null && waiting > 0 && work.status === "published" && <MarkBySolved classId={id} workId={workId} left={waiting} />}</div>
        <div className="mt-6">{students.length ? <HomeworkBoard items={homework.items} of={homework.of} chosen={pickedOne ? String(chosen?._id) : undefined} people={students.map((s) => { const x = byStudent.get(String(s._id)); return { id: String(s._id), name: s.name, photo: s.photo, grade: x?.status === "returned" ? (x.grade === null ? "Done" : `${x.grade}${work.points === null ? "" : ` of ${work.points}`}`) : "" }; })} /> : <Empty title="No students in this class yet">Share the class code from the Stream page.</Empty>}</div>
        {chosen && answers && theirProgress && <Panel className="mt-6 scroll-mt-20 p-5 sm:p-7"><div id="answers" className="scroll-mt-24"><h3 className="text-xl">{chosen.name}</h3><p className="mb-3 text-muted">{theirProgress.done} of {theirProgress.total} solved{theirProgress.late ? ", some after the due date" : ""}</p></div>
          <HomeworkAnswers items={homework.items} mine={theirProgress} code={answers} student={String(chosen._id)} />
          <div className="mt-6 grid gap-8 border-t border-line pt-6 xl:grid-cols-2"><GradeForm key={`${chosen._id}${theirs?.returnedAt}`} classId={id} workId={workId} studentId={String(chosen._id)} points={work.points} grade={theirs?.status === "returned" ? theirs.grade : theirProgress.marks} feedback={theirs?.feedback ?? ""} /><div><h4 className="mb-3 font-medium">Private comments</h4><Comments classId={id} parent={workId} items={priv} canComment privateFor={String(chosen._id)} label={`Write to ${chosen.name.split(" ")[0]}`} /></div></div></Panel>}
        <details className="mt-6 rounded-2xl border border-line bg-surface"><summary className="flex min-h-14 items-center px-5 font-medium">The {plural(homework.items.length, "question")}</summary><div className="p-3 pt-0"><HomeworkList items={homework.items} /></div></details>
        {classComments}</>
    );
  }
  return (
    <>{head}
      <div className="mt-7"><Facts items={[["Turned in", subs.filter((s) => s.status === "turned_in").length], ["Returned", subs.filter((s) => s.status === "returned").length], ["In the class", students.length]]} /></div>
      {code && runnable.length > 0 && <div className="mt-5"><RunAgain {...code} work={runnable}>Run every answer again</RunAgain></div>}
      {!chosen ? <div className="mt-8"><Empty title="No students in this class yet">Share the class code from the Stream page.</Empty></div> : (
        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
          <Panel className="max-h-[36rem] overflow-y-auto"><ul>{students.map((s) => { const x = byStudent.get(String(s._id)); return <li key={String(s._id)} className="border-t border-line first:border-0"><Link scroll={false} replace href={`?student=${s._id}`} aria-current={s === chosen || undefined} className={cx("flex min-h-13 items-center justify-between gap-2 px-4", s === chosen ? "bg-brand-soft" : "hover:bg-sunken")}><span className="flex min-w-0 items-center gap-2.5"><Avatar name={s.name} photo={s.photo} className="size-8 text-xs" /><span className="truncate font-medium">{s.name}</span></span><span className="text-sm whitespace-nowrap text-muted">{x?.status === "returned" ? x.grade ?? "Returned" : x?.status === "turned_in" ? <Badge tone="warn">{x.late ? "Late" : "To mark"}</Badge> : "Not yet"}</span></Link></li>; })}</ul></Panel>
          <Panel className="p-6"><h3 className="text-xl">{chosen.name}</h3><p className="mb-5 text-muted">{theirs?.turnedInAt ? `Turned in ${fmtDateTime(theirs.turnedInAt)}${theirs.late ? ", late" : ""}` : "Hasn't turned this in. You can still give marks and feedback."}</p>
            {theirs && theirs.status !== "draft" && (
              notebook ? (
                <div className="space-y-5">
                  <NotebookPreview
                    html={theirs.notebookHtml || (theirs.text ? `<p>${theirs.text.replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br/>")}</p>` : "")}
                    theme={notebook.theme ?? "cream"}
                    title={`${chosen.name}'s Notebook`}
                  />
                  <LinkList links={theirs.links} />
                  <NotebookAiReport
                    review={theirs.aiReview ? plain(theirs.aiReview) : null}
                    classId={id}
                    workId={workId}
                    studentId={String(chosen._id)}
                    canRefresh
                  />
                </div>
              ) : (
                <>{theirs.text && <pre className="code-block max-h-[30rem] overflow-y-auto">{theirs.text}</pre>}<LinkList links={theirs.links} /></>
              )
            )}
            {code && theirs && theirs.status !== "draft" && theirs.text && <div className="mt-6"><div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h4 className="font-medium">{theirs.check ? `${theirs.check.passed} of ${theirs.check.total} tests passed` : "Not run yet"}</h4><RunAgain key={String(chosen._id)} {...code} work={[{ studentId: String(chosen._id), code: theirs.text }]}>{theirs.check ? "Run it again" : "Run the tests"}</RunAgain></div>{theirs.check && <TestResults rows={plain(theirs.check.rows)} />}</div>}
            <div className="mt-6 grid gap-8 border-t border-line pt-6 xl:grid-cols-2"><GradeForm key={`${chosen._id}${theirs?.returnedAt}${theirs?.aiReview?.at ?? ""}`} classId={id} workId={workId} studentId={String(chosen._id)} points={work.points} grade={theirs?.grade ?? (notebook && theirs?.aiReview ? theirs.aiReview.marks : null)} feedback={theirs?.feedback || (notebook && theirs?.aiReview ? theirs.aiReview.summary : "")} /><div><h4 className="mb-3 font-medium">Private comments</h4><Comments classId={id} parent={workId} items={priv} canComment privateFor={String(chosen._id)} label={`Write to ${chosen.name.split(" ")[0]}`} /></div></div></Panel>
        </div>
      )}{classComments}
    </>
  );
}
