import type { Metadata } from "next";
import Image from "next/image";
import { Citadel } from "@/components/citadel";
import { ExamStage } from "@/components/exam-stage";
import { Hero } from "@/components/hero";
import Link from "@/components/link";
import { LiveDemo } from "@/components/live-demo";
import { Story } from "@/components/story";
import { Badge, buttonClass, LinkButton } from "@/components/ui";
import { isReady, SUBJECTS } from "@/lib/notes";
import { JsonLd, ORG, PERSON, seo } from "@/lib/seo";
import { ANDROID_APP, DESCRIPTION, PRIME_STEP, SITE_NAME, SITE_URL, WINDOWS_APP } from "@/lib/site";

export const metadata: Metadata = seo({ path: "/", plain: true, title: "CodeCitadel by The Prime Step: Learn to Code in Indore", description: "Learn coding with The Prime Step, Indore: live classes, free Python and SQL notes, solved practice problems, code in your browser, and exams with clear feedback." });

/** Told one after another on large screens while the castle's block climbs its stairs. */
const STEPS: [title: string, body: string][] = [
  ["Every class is a step up.", "Answer live questions from your phone, and see where you stand before the next topic starts."],
  ["Practice makes it stick.", "Turn in real code each week. It comes back with marks and a note on what to fix."],
  ["Then show what you can do.", "Timed exams, simple feedback and a plan for what to learn next, saved in your report card."],
];

const INSIDE: { who: string; items: [name: string, what: string][] }[] = [
  { who: "For students", items: [
    ["Live class", "Answer questions as they're asked, from a phone or a laptop. Joining marks you present."],
    ["Labs", "Write and run code in 18 languages, right in the browser, and see how much you practise each day."],
    ["Communication", "Speak to a voice coach. Learn English from the first sentence, and how to explain a topic in an interview."],
    ["Courses", "Video lessons from your teachers, with notes beside them and your place remembered."],
    ["Roadmaps", "Every subject split into modules, with practice assignments and a record of what you've finished."],
    ["Assignments", "Due dates, private questions to your teacher, and work returned with marks."],
    ["Results", "Your score, rank and answer review, once your teacher releases them."],
    ["Leaderboard", "Points from exams, quizzes and live questions, by class and by month."],
  ] },
  { who: "For teachers", items: [
    ["Exams and quizzes", "Multiple choice and coding questions, shuffled for each student, with a timer on the server."],
    ["Live monitor", "See who left the exam, pasted text or lost connection, and message them or add time."],
    ["Question bank", "Reuse questions, import a CSV, or draft a set with AI and edit it."],
    ["Marking", "Choices are marked instantly. Code gets a suggested mark you can change."],
    ["Grades", "One table per class, ready to download."],
  ] },
  { who: "For everyone else", items: [
    ["Course advice", "Leave a number and the institute calls back."],
    ["Community", "Students and teachers share work, photos and doubts in one friendly place."],
  ] },
];

const START = [
  ["Create your account", "Sign up as a student or a teacher. Teacher accounts are approved by the institute."],
  ["Enter your class code", "Your teacher shares six characters. Type them in and the class appears."],
  ["Start learning", "Live classes, assignments and exams show up on your home screen when they're due."],
];

/** The first few are what people ask Google and AI assistants, so each answer makes sense on its own. */
const QUESTIONS = [
  ["What is CodeCitadel?", "CodeCitadel is the online classroom of The Prime Step, a computer institute in Indore. Students join live classes, practise code in the browser, learn to speak in interviews, and take exams that come back with clear feedback."],
  ["Is CodeCitadel free?", "The notes and practice problems are free for everyone, with no account. Classes are for students of The Prime Step, whose courses and fees are on its own website."],
  ["What can I learn here?", "Python, SQL, AI and Generative AI have full notes. There are also solved problems in Python, Java, JavaScript, SQL and DSA, labs for 18 languages, and roadmaps for web development, data and DevOps."],
  ["Can a complete beginner start?", "Yes. The notes start from zero, with everyday examples and simple English. Python is the first subject we suggest."],
  ["Do I need a laptop for a live class?", "No. Live questions, assignments and exams all work in a phone's browser. There is also an Android app you can download from this page."],
  ["What happens if my internet drops during an exam?", "Keep going. Your answers stay on your device and are sent when you're back online. The timer keeps running, and your teacher can add time."],
  ["How are exams kept fair?", "Questions and options are shuffled for each student. Your teacher can see if you leave the exam, paste text or open it on a second device."],
];

function ReturnedWork() {
  return (
    <div className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
      <div className="flex items-start justify-between gap-4">
        <div><p className="font-semibold">Electricity bill calculator</p><p className="text-sm text-muted">Turned in on Monday</p></div>
        <Badge tone="brand">Returned</Badge>
      </div>
      <p className="num mt-5 text-4xl font-semibold [font-stretch:114%]">17<span className="text-xl text-muted"> / 20</span></p>
      <p className="mt-4 rounded-xl bg-sunken p-4">Slabs are right. Try it with 0 units, then put the repeated lines in a function.</p>
    </div>
  );
}

const H2 = "text-[1.875rem] leading-[1.1] tracking-[-0.02em] sm:text-5xl";
const WIDE = "mx-auto max-w-7xl px-4 sm:px-8";

export default function Landing() {
  return (
    <>
      <Hero>
        <h1 className="text-[2.75rem] leading-[1.04] tracking-[-0.03em] sm:text-6xl xl:text-[4.75rem]">
          Learn to code at <a href={PRIME_STEP} target="_blank" rel="noopener" className="prime-step whitespace-nowrap">The Prime Step</a>
        </h1>
        <p className="mt-6 max-w-[46ch] text-lg text-muted sm:text-xl">CodeCitadel is the institute&rsquo;s classroom online: live classes, coding assignments, timed exams, and feedback that shows you what to learn next.</p>
        <div className="mt-8 grid gap-3 sm:flex">
          <LinkButton href="/login?as=student" className="min-h-13! px-6! text-lg">I&rsquo;m a student</LinkButton>
          <LinkButton href="/login?as=teacher" variant="secondary" className="min-h-13! px-6! text-lg">I&rsquo;m a teacher</LinkButton>
        </div>
      </Hero>

      <section className="border-y border-line">
        <div className={`${WIDE} grid gap-x-12 gap-y-4 py-10 lg:grid-cols-[14rem_1fr] lg:items-baseline`}>
          <h2 className="text-lg">{SUBJECTS.length} subjects of notes. {new Intl.ListFormat("en").format(SUBJECTS.filter(isReady).map((s) => s.name))} are ready, and the rest are on the way</h2>
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-lg text-muted">{SUBJECTS.map((s) => <li key={s.slug}><Link href={`/notes/${s.slug}`} className="hover:text-ink hover:underline hover:underline-offset-4">{s.name}</Link></li>)}</ul>
        </div>
      </section>

      <Story steps={STEPS} castle={<Citadel className="size-full" />}>
        <h2 className="max-w-[13ch] text-[1.875rem] leading-[1.1] tracking-[-0.02em] sm:text-6xl sm:leading-[1.04] sm:tracking-[-0.03em] xl:text-[4.25rem]">Nobody climbs a castle in one jump.</h2>
        <p className="mt-6 max-w-[42ch] text-lg text-muted sm:text-xl">You take the next step, then the one after it. Every class, exam and lab here shows you which step that is.</p>
      </Story>

      <section className={`${WIDE} py-20 sm:py-32`}>
        <div data-reveal className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
          <div>
            <h2 className={`${H2} max-w-[16ch]`}>In class, everyone gets to answer.</h2>
            <p className="mt-5 max-w-[48ch] text-lg text-muted">Your teacher sends a question, the whole room answers, and the result appears when it closes. If half the class got it wrong, it gets explained again right then.</p>
          </div>
          <LiveDemo />
        </div>
      </section>

      <section className={WIDE}>
        <div data-reveal>
          <div className="mb-10 grid gap-x-20 gap-y-4 lg:grid-cols-2 lg:items-end">
            <h2 className={`${H2} max-w-[17ch]`}>Exams that survive a bad connection.</h2>
            <p className="max-w-[52ch] text-lg text-muted">Answers are kept on the phone and sent when it&rsquo;s back online. The teacher sees it happen, and can give the lost minutes back.</p>
          </div>
          <ExamStage />
        </div>
      </section>

      <section className={`${WIDE} py-20 sm:py-32`}>
        <div data-reveal className="grid items-center gap-10 lg:grid-cols-[1fr_28rem] lg:gap-20">
          <div>
            <h2 className={`${H2} max-w-[18ch]`}>Work comes back with a reply, not just a mark.</h2>
            <p className="mt-5 max-w-[52ch] text-lg text-muted">Turn in code or a link, ask a private question if you&rsquo;re stuck, and see what to fix next.</p>
          </div>
          <ReturnedWork />
        </div>
      </section>

      <section className="bg-sunken">
        <div className={`${WIDE} py-20 sm:py-28`}>
          <h2 className={H2}>Everything in one place</h2>
          <div className="mt-12 space-y-14">
            {INSIDE.map(({ who, items }) => (
              <div key={who} data-reveal className="grid gap-x-12 gap-y-6 border-t border-line pt-8 lg:grid-cols-[14rem_1fr]">
                <h3 className="text-xl">{who}</h3>
                <dl className="grid gap-x-12 gap-y-7 sm:grid-cols-2">{items.map(([name, what]) => <div key={name}><dt className="font-semibold">{name}</dt><dd className="mt-1 text-muted">{what}</dd></div>)}</dl>
              </div>
            ))}
          </div>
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
          <div className="flex items-center justify-center gap-4 px-5 pb-12 sm:gap-6 lg:py-14 lg:pr-14 lg:pl-0"><Image src="/phone-android.webp" alt="The Android app's home screen, with classes, this week and an assignment" width={520} height={1081} sizes="240px" className="h-auto w-1/2 max-w-60" /><Image src="/phone-iphone.webp" alt="CodeCitadel on an iPhone, showing a syllabus and the class happening now" width={520} height={1064} sizes="240px" className="mt-12 h-auto w-1/2 max-w-60" /></div>
        </div>
      </section>

      <section className={`${WIDE} pb-16 sm:pb-28`}>
        <div data-reveal className="flex flex-col gap-8 rounded-3xl bg-[#312e81] px-6 py-12 text-white sm:px-14 sm:py-16 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className={`${H2} max-w-[18ch]`}>Want to join a class?</h2>
            <p className="mt-4 max-w-[48ch] text-lg text-[#e0e7ff]">Courses, timings and fees are on The Prime Step&rsquo;s own website. CodeCitadel is where its students learn once they join.</p>
          </div>
          <div className="grid gap-3 sm:flex">
            <a href={PRIME_STEP} target="_blank" rel="noopener" className="inline-flex min-h-13 items-center justify-center rounded-lg bg-white px-6 text-lg font-medium text-[#312e81] transition-colors hover:bg-[#e0e7ff]">Visit The Prime Step</a>
            <Link href="/callback" className="inline-flex min-h-13 items-center justify-center rounded-lg border border-[#a5b4fc] px-6 text-lg font-medium transition-colors hover:bg-[#3730a3]">Ask for a call</Link>
          </div>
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
