import type { Metadata } from "next";
import Image from "next/image";
import type { ReactNode } from "react";
import { Citadel } from "@/components/citadel";
import { ExamStage } from "@/components/exam-stage";
import Link from "@/components/link";
import { LiveDemo } from "@/components/live-demo";
import { BlockField } from "@/components/landing/block-field";
import { Coach } from "@/components/landing/coach";
import { CoursePlay, type CoursePreview } from "@/components/landing/course-play";
import { Friends } from "@/components/landing/friends";
import { Lean, Look } from "@/components/landing/pointer";
import { Toys } from "@/components/landing/toys";
import { RoadArt } from "@/components/roadmap-art";
import { Story } from "@/components/story";
import { Badge, buttonClass, cx, LinkButton } from "@/components/ui";
import { TRACKS } from "@/lib/data-lab";
import { TASKS } from "@/lib/design/tasks";
import { LANGS } from "@/lib/labs";
import workbook from "@/lib/logic/workbook.json";
import { isReady, LOOKS, SUBJECTS } from "@/lib/notes";
import { PATHS } from "@/lib/path";
import type { PathId, Stage } from "@/lib/path/types";
import { ROADMAPS, type ArtName } from "@/lib/roadmaps";
import { JsonLd, ORG, PERSON, seo } from "@/lib/seo";
import { ANDROID_APP, DESCRIPTION, PRIME_STEP, SITE_NAME, SITE_URL, WINDOWS_APP } from "@/lib/site";

export const metadata: Metadata = seo({ path: "/", plain: true, title: "CodeCitadel by The Prime Step: Learn to Code in Indore", description: "Learn coding with The Prime Step, Indore: live classes, free Python and SQL notes, solved practice problems, code in your browser, and exams with clear feedback." });

/** Told one after another on large screens while the castle's block climbs its stairs. */
const STEPS: [title: string, body: string][] = [
  ["Every class is a step up.", "Answer live questions from your phone, and see where you stand before the next topic starts."],
  ["Practice makes it stick.", "Solve a little every day, right in the browser. What you turn in comes back with a note on what to fix."],
  ["Then show what you can do.", "Timed exams, simple feedback and a plan for what to learn next, saved in your report card."],
];

const LIST = new Intl.ListFormat("en");
const READY = SUBJECTS.filter(isReady), WAITING = SUBJECTS.filter((s) => !isReady(s));
const FRIENDS = READY.map((s) => ({ slug: s.slug, name: s.name, art: LOOKS[s.slug]![0], plain: LOOKS[s.slug]![1], chapters: s.chapters.filter((c) => c.body).length, minutes: s.minutes ?? 0 }));
const CHAPTERS = FRIENDS.reduce((n, f) => n + f.chapters, 0), PROBLEMS = workbook.flatMap((s) => s.levels.flatMap((l) => l.problems)).length;

/** One scene of each course to play with here. Only that scene leaves the server: the tests and their answers stay behind. */
const TRY: [id: PathId, kind: Stage["v"], nth: number, say: string][] = [
  ["git", "git", 1, "This is a small but real Git, right on the page. Type a command, or press Show me how, and watch the file travel."],
  ["coa", "cpu", 0, "This processor is adding two numbers. Press Next step and see what it does on every beat."],
  ["networking", "wire", 0, "You type an address and press Enter. Press play, and follow what happens in the half second before the page appears."],
];
const COURSES: CoursePreview[] = TRY.map(([id, kind, nth, say]) => {
  const p = PATHS.find((x) => x.id === id)!, chapters = p.levels.flatMap((l) => l.chapters), stages = chapters.flatMap((c) => c.steps.flatMap((x) => (x.kind === "scene" && x.stage?.v === kind ? [x.stage] : [])));
  return { id, name: p.name, line: p.line, art: p.art, guide: p.guide, levels: p.levels.map((l) => l.name), chapters: chapters.length, stage: stages[nth]!, say };
});

const INSIDE: { who: string; art: ArtName; items: [name: string, what: string][] }[] = [
  { who: "For students", art: "rocket", items: [
    ["Live class", "Answer questions as they're asked, from a phone or a laptop. Joining marks you present."],
    ["Courses", "Networking, Git and computer architecture, level by level, and video lessons from your teachers."],
    ["Labs", `Write and run code in ${LANGS.length} languages, right in the browser, and see how much you practise each day.`],
    ["Homework", "Due dates, private questions to your teacher, and work returned with marks."],
    ["Communication", "Speak to a voice coach. Learn English from the first sentence, and how to explain a topic in an interview."],
    ["Career", "Have your resume read and scored, then sit a practice interview that asks, listens and reports back."],
    ["Roadmaps", `${ROADMAPS.length} paths, from data and AI to web and Java, with every step in plain words.`],
    ["Project ideas", "Real things to build, split into steps you can tick off."],
    ["Report card", "Your scores, your strong topics and what to learn next, once your teacher releases the results."],
    ["Leaderboard", "Points from exams, quizzes and live questions, by class and by month."],
  ] },
  { who: "For teachers", art: "robot", items: [
    ["Exams and quizzes", "Multiple choice and coding questions, shuffled for each student, with a timer on the server."],
    ["Live monitor", "See who left the exam, pasted text or lost connection, and message them or add time."],
    ["Homework from Practice", "Pick the questions, set a date, and see who solved which one, and when."],
    ["Question bank", "Reuse questions, import a CSV, or draft a set with AI and edit it."],
    ["Marking", "Choices are marked instantly. Code gets a suggested mark you can change."],
    ["Attendance and grades", "The whole class at a glance, with attendance and exam results ready to download."],
  ] },
  { who: "Together", art: "bubble", items: [
    ["Community", "Share work, photos and doubts in one friendly place, with groups for what you care about."],
    ["Messages", "Write to your teacher, or to a friend who follows you back."],
    ["Course advice", "Not a student yet? Leave a number and the institute calls back."],
  ] },
];

const START = [
  ["Create your account", "Sign up as a student and add your name."],
  ["Enter your class code", "Your teacher shares six characters. Type them in and the class appears."],
  ["Start learning", "Live classes, assignments and exams show up on your home screen when they're due."],
];

/** The first few are what people ask Google and AI assistants, so each answer makes sense on its own. */
const QUESTIONS = [
  ["What is CodeCitadel?", "CodeCitadel is the online classroom of The Prime Step, a computer institute in Indore. Students join live classes, practise code in the browser, learn to speak in interviews, and take exams that come back with clear feedback."],
  ["Is CodeCitadel free?", "The notes and practice problems are free for everyone, with no account. Classes are for students of The Prime Step, whose courses and fees are on its own website."],
  ["What can I learn here?", `${LIST.format(READY.map((s) => s.name))} have full notes. Courses take you level by level through ${LIST.format(PATHS.map((p) => p.name))}. There are also solved problems in Python, Java, JavaScript, SQL and DSA, labs for ${LANGS.length} languages, and ${ROADMAPS.length} roadmaps.`],
  ["Can a complete beginner start?", "Yes. The notes start from zero, with everyday examples and simple English. Python is the first subject we suggest."],
  ["Do I need a laptop for a live class?", "No. Live questions, assignments and exams all work in a phone's browser. There is also an Android app you can download from this page."],
  ["What happens if my internet drops during an exam?", "Keep going. Your answers stay on your device and are sent when you're back online. The timer keeps running, and your teacher can add time."],
  ["How are exams kept fair?", "Questions and options are shuffled for each student. Your teacher can see if you leave the exam, paste text or open it on a second device."],
];

function ReturnedWork() {
  return (
    <div className="rounded-3xl border border-line bg-surface p-5 sm:p-7">
      <div className="flex items-start justify-between gap-4">
        <div><p className="font-semibold">Electricity bill calculator</p><p className="text-sm text-muted">Turned in on Monday</p></div>
        <Badge tone="brand">Returned</Badge>
      </div>
      <p className="num mt-5 text-5xl font-semibold [font-stretch:114%]">17<span className="text-xl text-muted"> / 20</span></p>
      <p className="mt-4 rounded-2xl bg-sunken p-4">Slabs are right. Try it with 0 units, then put the repeated lines in a function.</p>
    </div>
  );
}

/** Homework as the teacher sees it: a row for each student, a mark for each question. */
const HOMEWORK: [name: string, marks: string][] = [["Aarav", "dddddd"], ["Diya", "dddddl"], ["Kabir", "ddl---"], ["Meera", "dddd--"]];
function HomeworkTable() {
  return (
    <div role="img" aria-label="Sample homework of six questions: Aarav solved all of them on time, Diya solved the last one late, Kabir and Meera are still working" className="rounded-3xl bg-surface p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-3"><p className="font-semibold">Loops, six questions</p><p className="text-sm text-muted">Due Friday</p></div>
      <div className="mt-4 space-y-2.5">{HOMEWORK.map(([name, marks]) => <div key={name} className="flex items-center gap-1.5 sm:gap-2"><span className="w-16 shrink-0 font-medium">{name}</span>{[...marks].map((x, i) => <span key={i} className={cx("h-7 flex-1 rounded-lg", x === "d" ? "bg-brand" : x === "l" ? "bg-gold-mark" : "bg-sunken")} />)}</div>)}</div>
      <p className="mt-4 flex gap-5 text-sm text-muted"><span><i className="mr-1.5 inline-block size-3 rounded-sm bg-brand" />on time</span><span><i className="mr-1.5 inline-block size-3 rounded-sm bg-gold-mark" />late</span></p>
    </div>
  );
}

const H2 = "text-[2rem] leading-[1.08] tracking-[-0.022em] sm:text-5xl lg:text-[3.5rem]", GAP = "py-20 sm:py-28 lg:py-32";
/** A heading in the middle and one line below it, then something to play with. */
const Title = ({ children, about }: { children: ReactNode; about: ReactNode }) => <div className="mx-auto mb-10 max-w-3xl text-center sm:mb-14"><h2 className={H2}>{children}</h2><p className="mx-auto mt-5 max-w-[56ch] text-lg text-muted sm:text-xl">{about}</p></div>;
const WIDE = "mx-auto max-w-7xl px-4 sm:px-8";

export default function Landing() {
  return (
    <>
      <Story steps={STEPS} castle={<Citadel className="size-full" />}>
        <h1 className="text-[2.75rem] leading-[1.04] tracking-[-0.03em] sm:text-6xl xl:text-[4.75rem]">
          Learn to code at <a href={PRIME_STEP} target="_blank" rel="noopener" className="prime-step whitespace-nowrap">The Prime Step</a>
        </h1>
        <p className="mt-6 max-w-[46ch] text-lg text-muted sm:text-xl">CodeCitadel is the institute&rsquo;s classroom online: live classes, courses you can play with, practice in the browser, and feedback that shows you what to learn next.</p>
        <div className="mt-8 grid gap-3 sm:flex">
          <LinkButton href="/login?as=student" className="min-h-13! px-6! text-lg">Start learning</LinkButton>
        </div>
      </Story>

      <section className={`${WIDE} pt-12 pb-20 sm:pb-28 lg:pt-28 lg:pb-32`}>
        <Title about={<>{CHAPTERS} chapters in simple English, with drawings, and examples you can run on the page. Open to everyone, no account needed. Go on, poke one.</>}>Free notes, from friendly faces</Title>
        <div data-reveal><Friends items={FRIENDS} /></div>
        <p className="mx-auto mt-6 max-w-4xl text-center text-muted">Still being written: {WAITING.map((s, i) => <span key={s.slug}>{i > 0 && ", "}<Link href={`/notes/${s.slug}`} className="hover:text-ink hover:underline hover:underline-offset-4">{s.name}</Link></span>)}.</p>
      </section>

      <section className={WIDE}>
        <Title about="Courses are made of small scenes you can touch. Each chapter ends with a short test, the next level opens when you pass, and an AI guide is there whenever you’re stuck."><span className="block">Don&rsquo;t just read it.</span> Play with it.</Title>
        <div data-reveal><CoursePlay items={COURSES} /></div>
        <p className="mt-8 text-center"><LinkButton href="/login?as=student&returnTo=/learn" className="min-h-13! px-6! text-lg">Start a course</LinkButton></p>
      </section>

      <section className={`${WIDE} ${GAP}`}>
        <div data-reveal className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
          <div>
            <h2 className={`${H2} max-w-[16ch]`}>In class, everyone gets to answer.</h2>
            <p className="mt-5 max-w-[48ch] text-lg text-muted">Your teacher sends a question, the whole room answers, and the result appears when it closes. If half the class got it wrong, it gets explained again right then.</p>
          </div>
          <LiveDemo />
        </div>
      </section>

      <section className={WIDE}>
        <Title about="Four places to practise, with your answer checked on the spot. Here is a small taste of each.">A little every day</Title>
        <div data-reveal><Toys problems={PROBLEMS} designs={TASKS.length} sql={TRACKS.sql.levels.length} python={TRACKS.python.levels.length} /></div>
        <div data-reveal className="mt-4 grid items-center gap-8 rounded-[2rem] bg-brand-soft p-4 pt-8 sm:mt-5 sm:p-10 lg:grid-cols-2 lg:gap-16">
          <div className="px-2 sm:px-0"><h3 className="text-2xl sm:text-3xl">Homework comes from here too</h3><p className="mt-3 max-w-[46ch] text-lg text-muted">Teachers pick the questions and a date. Solving one ticks it off by itself, and the whole class shows up in one table.</p></div>
          <HomeworkTable />
        </div>
      </section>

      <section className={`${WIDE} ${GAP}`}>
        <div data-reveal>
          <div className="mb-10 grid gap-x-20 gap-y-4 lg:grid-cols-2 lg:items-end">
            <h2 className={`${H2} max-w-[17ch]`}>Exams that survive a bad connection.</h2>
            <p className="max-w-[52ch] text-lg text-muted">Answers are kept on the phone and sent when it&rsquo;s back online. The teacher sees it happen, and can give the lost minutes back.</p>
          </div>
          <ExamStage />
        </div>
      </section>

      <section className={WIDE}>
        <div data-reveal className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
          <div>
            <h2 className={`${H2} max-w-[14ch]`}>Knowing it is half. Saying it is the rest.</h2>
            <p className="mt-5 max-w-[48ch] text-lg text-muted">Talk to a voice coach that listens and helps you say it better, from your first sentence in English to a job interview. Then have your resume read, and sit a practice interview before the real one.</p>
          </div>
          <Coach />
        </div>
      </section>

      <section className={`${WIDE} ${GAP}`}>
        <div data-reveal className="grid items-center gap-10 lg:grid-cols-[1fr_28rem] lg:gap-20">
          <div>
            <h2 className={`${H2} max-w-[18ch]`}>Work comes back with a reply, not just a mark.</h2>
            <p className="mt-5 max-w-[52ch] text-lg text-muted">Turn in code or a link, ask a private question if you&rsquo;re stuck, and see what to fix next.</p>
          </div>
          <Lean><ReturnedWork /></Lean>
        </div>
      </section>

      <section className="bg-sunken">
        <div className={`${WIDE} py-20 sm:py-28`}>
          <h2 className={H2}>Everything in one place</h2>
          <Look className="mt-12 space-y-14">
            {INSIDE.map(({ who, art, items }) => (
              <div key={who} data-reveal className="grid gap-x-12 gap-y-6 border-t border-line pt-8 lg:grid-cols-[14rem_1fr]">
                <div className="flex items-center gap-4 lg:flex-col lg:items-start"><span data-look><RoadArt name={art} className="size-18 lg:size-28" /></span><h3 className="text-2xl">{who}</h3></div>
                <dl className="grid gap-x-12 gap-y-7 sm:grid-cols-2">{items.map(([name, what]) => <div key={name}><dt className="font-semibold">{name}</dt><dd className="mt-1 text-muted">{what}</dd></div>)}</dl>
              </div>
            ))}
          </Look>
        </div>
      </section>

      <section className={`${WIDE} grid gap-x-20 gap-y-20 py-20 sm:py-28 lg:grid-cols-2`}>
        <div data-reveal>
          <h2 className={H2}>Start in three steps</h2>
          <ol className="mt-10 space-y-8">{START.map(([title, body], n) => (
            <li key={title} className="flex gap-5"><span aria-hidden className="num grid size-10 shrink-0 place-items-center rounded-lg bg-brand font-semibold text-on-brand">{n + 1}</span><div><h3 className="pt-1.5">{title}</h3><p className="mt-1 text-muted">{body}</p></div></li>
          ))}</ol>
        </div>
        <div data-reveal>
          <h2 className={H2}>Questions people ask</h2>
          <div className="mt-8 border-b border-line">{QUESTIONS.map(([q, a]) => (
            <details key={q} className="group border-t border-line">
              <summary className="flex min-h-14 list-none items-center justify-between gap-4 py-3 text-lg font-medium [&::-webkit-details-marker]:hidden">{q}<span aria-hidden className="text-2xl leading-none text-muted transition-transform group-open:rotate-45">+</span></summary>
              <p className="max-w-[58ch] pb-5 text-muted">{a}</p>
            </details>
          ))}</div>
        </div>
      </section>

      <section id="app" className={`${WIDE} scroll-mt-20 pb-20 sm:pb-28`}>
        <div data-reveal className="grid gap-x-12 overflow-hidden rounded-3xl bg-brand-soft lg:grid-cols-[1fr_34rem]">
          <div className="px-6 py-12 sm:px-14 sm:py-16">
            <h2 className={`${H2} max-w-[16ch]`}>Your class, on your phone and PC.</h2>
            <p className="mt-5 max-w-[46ch] text-lg text-muted">Live classes, exams, results and Community in the CodeCitadel app, for Android and Windows. It uses the same account as the website.</p>
            <div className="mt-8 flex flex-wrap gap-3"><a href={ANDROID_APP} className={buttonClass("primary", "md", "min-h-13! px-6! text-lg")}>Download for Android</a><a href={WINDOWS_APP} className={buttonClass("secondary", "md", "min-h-13! px-6! text-lg")}>Download for Windows</a></div>
            <ol className="mt-8 max-w-[52ch] list-decimal space-y-1.5 pl-5 text-muted marker:font-semibold marker:text-ink">
              <li>Open the file once it has downloaded.</li>
              <li>If your phone asks, allow installing apps from your browser. If Windows says it doesn&rsquo;t know the app, choose More info, then Run anyway.</li>
              <li>Sign in as you do here.</li>
            </ol>
            <p className="mt-6 max-w-[52ch] text-muted">On iPhone, open this site in Safari, tap Share, then Add to Home Screen.</p>
          </div>
          <div className="flex items-center justify-center gap-4 px-5 pb-12 sm:gap-6 lg:py-14 lg:pr-14 lg:pl-0"><Image src="/phone-android.webp" alt="The Android app's home screen, with classes, this week and an assignment" width={520} height={1081} sizes="240px" className="h-auto w-1/2 max-w-60 transition-transform duration-500 ease-out hover:-translate-y-3 hover:-rotate-2" /><Image src="/phone-iphone.webp" alt="CodeCitadel on an iPhone, showing a syllabus and the class happening now" width={520} height={1064} sizes="240px" className="mt-12 h-auto w-1/2 max-w-60 transition-transform duration-500 ease-out hover:-translate-y-3 hover:rotate-2" /></div>
        </div>
      </section>

      <section className={`${WIDE} pb-16 sm:pb-28`}>
        <div data-reveal className="overflow-hidden rounded-[2rem] bg-[#312e81] text-white">
          <div className="flex flex-col gap-8 px-6 pt-12 sm:px-14 sm:pt-16 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className={`${H2} max-w-[18ch]`}>Want to join a class?</h2>
            <p className="mt-4 max-w-[48ch] text-lg text-[#e0e7ff]">Courses, timings and fees are on The Prime Step&rsquo;s own website. CodeCitadel is where its students learn once they join.</p>
          </div>
          <div className="grid gap-3 sm:flex">
            <a href={PRIME_STEP} target="_blank" rel="noopener" className="inline-flex min-h-13 items-center justify-center rounded-lg bg-white px-6 text-lg font-medium text-[#312e81] transition-colors hover:bg-[#e0e7ff]">Visit The Prime Step</a>
            <Link href="/callback" className="inline-flex min-h-13 items-center justify-center rounded-lg border border-[#a5b4fc] px-6 text-lg font-medium transition-colors hover:bg-[#3730a3]">Ask for a call</Link>
          </div>
          </div>
          <BlockField className="block h-80 w-full sm:h-88" />
        </div>
      </section>

      {/* For employers and colleges checking a student's certificate. Kept low on the page, out of students' way. */}
      <section className={`${WIDE} pb-12 sm:pb-16`}>
        <div className="flex flex-col gap-4 rounded-2xl border border-line px-6 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div>
            <h2 className="text-xl font-semibold">Checking a certificate?</h2>
            <p className="mt-1 text-muted">Type its number to confirm The Prime Step issued it and that it&rsquo;s still valid. No account needed.</p>
          </div>
          <LinkButton href="/verify" variant="secondary" className="shrink-0">Verify a certificate</LinkButton>
        </div>
      </section>
      <JsonLd graph={[
        { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: `${SITE_URL}/`, name: SITE_NAME, alternateName: ["CodeCitadel", "CodeCitadel The Prime Step"], description: DESCRIPTION, inLanguage: "en-IN", publisher: { "@id": `${SITE_URL}/#org` }, author: { "@id": `${SITE_URL}/#author` } },
        { "@type": "WebPage", "@id": `${SITE_URL}/#page`, url: `${SITE_URL}/`, name: SITE_NAME, isPartOf: { "@id": `${SITE_URL}/#website` }, about: { "@id": `${SITE_URL}/#org` }, inLanguage: "en-IN" },
        { "@type": "WebApplication", "@id": `${SITE_URL}/#app`, name: "CodeCitadel", url: SITE_URL, description: DESCRIPTION, applicationCategory: "EducationalApplication", operatingSystem: "Any", featureList: INSIDE.flatMap((g) => g.items.map(([name]) => name)), browserRequirements: "Requires a modern web browser", isAccessibleForFree: true, provider: { "@id": `${SITE_URL}/#org` }, creator: { "@id": `${SITE_URL}/#author` } },
        ORG, PERSON,
        { "@type": "FAQPage", mainEntity: QUESTIONS.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
      ]} />
    </>
  );
}
