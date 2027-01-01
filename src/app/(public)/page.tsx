import type { Metadata } from "next";
import Image from "next/image";
import { AethriaMascot } from "@/components/aethria-mascot";
import { AethriaShow } from "@/components/aethria-show";
import { Citadel } from "@/components/citadel";
import { ArrowDown, ArrowRight } from "@/components/icons";
import { InstagramBand } from "@/components/instagram";
import Link from "@/components/link";
import { PacketPlay } from "@/components/packet-play";
import { RoadArt } from "@/components/roadmap-art";
import { SeasonToggle } from "@/components/season-toggle";
import { SoundButton } from "@/components/sound-button";
import { Story } from "@/components/story";
import { Tour } from "@/components/tour";
import { buttonClass, LinkButton } from "@/components/ui";
import { TRACKS } from "@/lib/data-lab";
import { TASKS } from "@/lib/design/tasks";
import { LANGS } from "@/lib/labs";
import workbook from "@/lib/logic/workbook.json";
import { isReady, LOOKS, SUBJECTS } from "@/lib/notes";
import { PATHS } from "@/lib/path";
import { ROADMAPS, type ArtName } from "@/lib/roadmaps";
import { JsonLd, ORG, PERSON, seo } from "@/lib/seo";
import { ANDROID_APP, DESCRIPTION, MAC_APP, PRIME_STEP, SITE_NAME, SITE_URL, WINDOWS_APP } from "@/lib/site";

export const metadata: Metadata = seo({ path: "/", plain: true, title: "CodeCitadel by The Prime Step: Learn to Code in Indore", description: "Learn coding with The Prime Step, Indore: live classes, free Python and SQL notes, solved practice problems, code in your browser, and exams with clear feedback." });

/** Said while the page opens: a small block, then threads, then a tree. */
const OPENING: [title: string, body: string][] = [
  ["A tree doesn\u2019t bloom in a day.", "Scroll slowly. Good things take their time."],
  ["A good engineer isn\u2019t built in a day.", "You ask one small question. Then you ask the next one."],
  ["Both start small, and grow every day.", "A little practice, tied together, becomes something strong."],
];

/** Told one after another on large screens while the castle's block climbs its stairs. */
const STEPS: [title: string, body: string][] = [
  ["Every class is a step up.", "Answer live questions from your phone, and see where you stand before the next topic starts."],
  ["Practice makes it stick.", "Solve a little every day, right in the browser. What you turn in comes back with a note on what to fix."],
  ["Then show what you can do.", "Timed exams, simple feedback and a plan for what to learn next, saved in your report card."],
];

const LIST = new Intl.ListFormat("en");
const READY = SUBJECTS.filter(isReady), CHAPTERS = READY.reduce((n, s) => n + s.chapters.filter((c) => c.body).length, 0);
const PROBLEMS = workbook.flatMap((s) => s.levels.flatMap((l) => l.problems)).length;

/** The few subjects shown by picture, one for each kind of learner. The rest are a tap away on /notes. */
const SHOWN = ["python", "react", "sql", "genai", "devops", "excel"].flatMap((slug) => READY.filter((s) => s.slug === slug));

/** A little of each, every day: a drawing, a name, one line and where it is. Programs are open to all; the rest need an account. */
const IN_PERSON: [title: string, body: string][] = [
  ["It teaches out loud", "Pick a topic. It explains one small step at a time, and writes code on a little board."],
  ["It sees your fingers", "Answer a question with two fingers, show your palm to stop it, or nod for yes."],
  ["Show it your notebook", "Hold up a diagram or an error, take one picture, and ask about it."],
  ["It plays too", "Catch falling keywords, draw in the air, or let it stand on your hand."],
];
const signedIn = (path: string) => `/login?as=student&returnTo=${path}`;
const DAILY: [art: ArtName, name: string, what: string, href: string][] = [
  ["snake", "Programs", `${PROBLEMS} questions, from printing your name to puzzles.`, "/practice"],
  ["palette", "Web design", `${TASKS.length} designs to copy, then ${TRACKS.javascript.levels.length} levels of JavaScript and ${TRACKS.react.levels.length} of React.`, signedIn("/design")],
  ["database", "SQL", `${TRACKS.sql.levels.length} levels, from your first table to reports.`, signedIn("/data-lab/sql")],
  ["panda", "Python for data", `${TRACKS.python.levels.length} levels of pandas, NumPy and charts.`, signedIn("/data-lab/python")],
];
/** What a class is like, in words. */
const CLASSROOM: [title: string, body: string][] = [
  ["In class, everyone gets to answer.", "Your teacher asks, the whole room answers from a phone, and the hard part is explained again right then."],
  ["Exams survive a bad connection.", "Your answers stay on your phone and are sent when you’re back online."],
  ["Work comes back with a reply.", "Not just a mark. You see what went well, and what to fix next."],
  ["Knowing it is half. Saying it is the rest.", "A voice coach helps you speak, from your first English sentence to a job interview."],
];
/** For search engines only: what the app can do, by name. */
const FEATURES = ["Live class", "Courses", "Labs", "Homework", "Communication", "Career", "Roadmaps", "Project ideas", "Report card", "Leaderboard", "Exams and quizzes", "Question bank", "Attendance and grades", "Community", "Messages"];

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

/** The apps, each always at its newest. */
const APPS: [name: string, what: string, href: string][] = [["Android", "phone, tablet", ANDROID_APP], ["Windows", "10, 11", WINDOWS_APP], ["Mac", "Apple, Intel", MAC_APP]];
const PICTURE = "CodeCitadel on a MacBook, where Aethria hangs from the notch, and on a Windows laptop, a tablet, an iPhone and an Android phone";

const H2 = "text-[2rem] leading-[1.08] tracking-[-0.022em] sm:text-5xl lg:text-[3.5rem]", GAP = "py-20 sm:py-28 lg:py-32";
const WIDE = "mx-auto max-w-7xl px-4 sm:px-8";

export default function Landing() {
  return (
    <>
      <Story lines={OPENING} steps={STEPS} castle={<Citadel className="size-full" />}>
        <h1 className="text-[2.75rem] leading-[1.04] tracking-[-0.03em] sm:text-6xl xl:text-[4.75rem]">
          <span className="rise"><span>Learn to code at</span></span>{" "}
          <span className="rise"><a href={PRIME_STEP} target="_blank" rel="noopener" className="prime-step whitespace-nowrap">The Prime Step</a></span>
        </h1>
        <p className="mt-6 max-w-[46ch] text-lg text-muted sm:text-xl">CodeCitadel is the institute&rsquo;s classroom online: live classes, courses you can play with, practice in the browser, and feedback that shows you what to learn next.</p>
        <div className="mt-8 grid gap-3 sm:flex">
          <LinkButton href="/login?as=student" className="min-h-13! px-6! text-lg">Start learning</LinkButton>
          <a href="#tour" className={buttonClass("secondary", "md", "min-h-13! px-6! text-lg")}>See how it works</a>
        </div>
      </Story>

      <section className={`${WIDE} pt-16 lg:pt-28`}>
        <h2 id="tour" className={`${H2} scroll-mt-20`}>See how it works</h2>
        <p className="mt-5 max-w-[46ch] text-lg text-muted sm:text-xl">Follow the arrow through the real app, from your first sign in.</p>
        <Tour />
      </section>

      <section className={`${WIDE} pt-32 lg:pt-44`}>
        <div data-reveal className="relative rounded-[2rem] bg-brand-soft px-4 py-12 text-center sm:px-10 sm:py-16">
          <div data-resident className="card-guest"><AethriaMascot quiet stage className="w-full" /></div>
          <h2 className={H2}>Free notes, from friendly faces</h2>
          <p className="mx-auto mt-5 max-w-[46ch] text-balance text-lg text-muted sm:text-xl">{CHAPTERS} chapters in simple English, with drawings. No account needed.</p>
          <ul className="mx-auto mt-10 grid max-w-4xl grid-cols-3 gap-y-6 md:grid-cols-6">{SHOWN.map((s, n) => (
            <li key={s.slug} data-reveal={n}><Link href={`/notes/${s.slug}`} className="group block rounded-2xl px-1 pb-2">
              <span className="block"><RoadArt name={LOOKS[s.slug]![0]} className="mx-auto w-full max-w-24 transition-transform duration-300 ease-out group-hover:-translate-y-1.5 sm:max-w-28" /></span>
              <span className="mt-1 block font-medium leading-tight group-hover:underline group-hover:underline-offset-4">{s.name.replace(/ for .*/, "").replace("Generative AI", "Gen AI")}</span>
            </Link></li>
          ))}</ul>
          <p className="mt-10"><LinkButton href="/notes" variant="secondary" className="min-h-13! border-transparent! px-6! text-lg">See all notes</LinkButton></p>
        </div>
      </section>

      <section className={`${WIDE} ${GAP}`}>
        <div data-reveal className="grid grid-cols-1 items-center gap-x-16 gap-y-12 lg:grid-cols-[1fr_1.15fr]">
          <div>
            <h2 className={H2}><span className="block">Don&rsquo;t just read it.</span> Play with it.</h2>
            <p className="mt-5 max-w-[44ch] text-lg text-muted sm:text-xl">Courses are made of small scenes you can touch. Pass a short test, and the next level opens.</p>
            <p className="mt-8"><LinkButton href="/login?as=student&returnTo=/learn" className="min-h-13! px-6! text-lg">Start a course</LinkButton></p>
          </div>
          <PacketPlay />
        </div>
        <ul className="mt-16 grid grid-cols-1 gap-x-12 sm:grid-cols-2 lg:mt-24 lg:grid-cols-3">{PATHS.map((p, n) => (
          <li key={p.id} data-reveal={n % 3} className="border-t border-line py-6"><h3 className="text-xl">{p.name}</h3><p className="mt-1 text-muted">{p.line}</p></li>
        ))}</ul>
      </section>

      <section className={WIDE}>
        <div data-reveal>
          <h2 className={H2}>A little every day</h2>
          <p className="mt-5 max-w-[46ch] text-lg text-muted sm:text-xl">Ten minutes is enough. Your answer is checked on the spot, and your homework comes from here too.</p>
          <ul className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 sm:gap-x-10 lg:grid-cols-4">{DAILY.map(([art, name, what, href], n) => (
            <li key={name} data-reveal={n}><Link href={href} className="group block rounded-2xl"><span className="block"><RoadArt name={art} className="-ml-2 size-20 transition-transform duration-300 ease-out group-hover:-translate-y-1.5 sm:size-24" /></span><h3 className="mt-3 text-xl">{name}<ArrowRight aria-hidden className="ml-2 inline size-4 text-brand-strong transition-transform duration-300 ease-out group-hover:translate-x-1" /></h3><p className="mt-1 text-muted">{what}</p></Link></li>
          ))}</ul>
        </div>
      </section>

      <section className={`${WIDE} overflow-x-clip pt-20 sm:pt-28 lg:pt-32`}>
        <div data-reveal>
          <div className="text-center">
            <h2 className={H2}>Meet Aethria</h2>
            <p className="mx-auto mt-5 max-w-[46ch] text-balance text-lg text-muted sm:text-xl">An AI friend that lives in the app. Pick something it does, or just poke it.</p>
          </div>
          <AethriaShow />
          <p className="mt-10 text-center"><LinkButton href="/aethria" variant="secondary" className="min-h-13! px-6! text-lg">See Aethria in your room</LinkButton></p>
        </div>
        <div data-reveal className="mt-16 rounded-[2rem] bg-brand-soft px-6 py-12 sm:mt-24 sm:px-14 sm:py-16 lg:grid lg:grid-cols-[1fr_1.15fr] lg:items-center lg:gap-16">
          <div>
            <h2 className={H2}>Now talk to it, face to face</h2>
            <p className="mt-5 max-w-[42ch] text-lg text-muted sm:text-xl">Open your camera and Aethria stands beside you. Ask a doubt out loud, in English or Hinglish, and it answers in its own voice.</p>
            <p className="mt-8"><LinkButton href={signedIn("/companion")} className="min-h-13! px-6! text-lg">Sign in and say hi</LinkButton></p>
          </div>
          <dl className="mt-10 grid grid-cols-1 gap-x-10 gap-y-7 sm:grid-cols-2 lg:mt-0">{IN_PERSON.map(([title, body]) => <div key={title}><dt className="text-xl font-semibold">{title}</dt><dd className="mt-1.5 text-muted">{body}</dd></div>)}</dl>
        </div>
      </section>

      <section className={`${WIDE} ${GAP}`}>
        <div data-reveal className="rounded-[2rem] bg-sunken px-6 py-12 sm:px-14 sm:py-16">
          <h2 className={H2}>And a kind classroom</h2>
          <dl className="mt-10 grid grid-cols-1 gap-x-16 gap-y-9 sm:grid-cols-2">{CLASSROOM.map(([title, body]) => <div key={title}><dt className="text-xl font-semibold">{title}</dt><dd className="mt-1.5 max-w-[46ch] text-lg text-muted">{body}</dd></div>)}</dl>
          <p className="mt-10 max-w-[60ch] text-muted">Teachers run all of it from the same place: live classes, exams, homework, marks and attendance.</p>
        </div>
      </section>

      <section className={`${WIDE} grid gap-x-20 gap-y-20 pb-20 sm:pb-28 lg:grid-cols-2`}>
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
        <div data-reveal className="overflow-clip rounded-[2rem] bg-brand-soft px-4 pt-12 pb-10 text-center sm:px-10 sm:pt-16 sm:pb-14">
            <h2 className={`${H2} mx-auto max-w-[18ch] text-balance`}>Your class, on every screen you have</h2>
            <p className="mx-auto mt-5 max-w-[52ch] text-balance text-lg text-muted sm:text-xl">Begin on your laptop, go on from your phone. One account keeps your classes, homework and marks together.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">{APPS.map(([name, what, href]) => <a key={name} href={href} className={buttonClass("secondary", "md", "min-h-13! w-full border-transparent! px-6! text-lg sm:w-auto")}><ArrowDown className="size-5 text-brand-strong" aria-hidden />{name}<span className="text-base font-normal text-muted">{what}</span></a>)}</div>
            <Image src="/devices.webp" alt={PICTURE} width={2480} height={1320} sizes="(min-width: 1280px) 1160px, 92vw" className="screens mx-auto mt-10 h-auto w-full max-w-[72.5rem] max-sm:hidden" />
            <Image src="/devices-tall.webp" alt={PICTURE} width={1440} height={1400} sizes="92vw" className="screens mt-8 h-auto w-full sm:hidden" />
            <p className="mx-auto mt-8 max-w-[56ch] text-balance text-lg text-muted"><strong className="font-semibold text-ink">New on Mac: Aethria lives in the notch.</strong> It tells you when class starts, keeps time while you study, and comes back when you pull it down.</p>
            <details className="group mx-auto mt-4 max-w-[52ch] text-left">
              <summary className="mx-auto flex min-h-11 w-fit cursor-pointer list-none items-center gap-2.5 font-medium [&::-webkit-details-marker]:hidden">How to install it<span aria-hidden className="text-2xl leading-none text-muted transition-transform group-open:rotate-45">+</span></summary>
              <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-muted marker:font-semibold marker:text-ink">
                <li>Open the file once it has downloaded.</li>
                <li>If your phone asks, allow installing apps from your browser. If Windows says it doesn&rsquo;t know the app, choose More info, then Run anyway.</li>
                <li>On a Mac, drag CodeCitadel to Applications. The first time, macOS says it can&rsquo;t check the app: open System Settings, Privacy &amp; Security, and choose Open Anyway.</li>
                <li>Sign in as you do here.</li>
              </ol>
              <p className="mt-4 text-muted">On iPhone or iPad, open this site in Safari, tap Share, then Add to Home Screen.</p>
            </details>
        </div>
      </section>

      <section className={`${WIDE} pb-16 sm:pb-28`}>
        <div data-reveal className="flex flex-col gap-8 rounded-[2rem] bg-[#312e81] px-6 py-12 text-white sm:px-14 sm:py-16 lg:flex-row lg:items-end lg:justify-between">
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

      <section className={`${WIDE} pb-20 sm:pb-28`}><InstagramBand heading={H2} /></section>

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
      <SeasonToggle variant="landing" />
      <SoundButton />
      <JsonLd graph={[
        { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: `${SITE_URL}/`, name: SITE_NAME, alternateName: ["CodeCitadel", "CodeCitadel The Prime Step"], description: DESCRIPTION, inLanguage: "en-IN", publisher: { "@id": `${SITE_URL}/#org` }, author: { "@id": `${SITE_URL}/#author` } },
        { "@type": "WebPage", "@id": `${SITE_URL}/#page`, url: `${SITE_URL}/`, name: SITE_NAME, isPartOf: { "@id": `${SITE_URL}/#website` }, about: { "@id": `${SITE_URL}/#org` }, inLanguage: "en-IN" },
        { "@type": "WebApplication", "@id": `${SITE_URL}/#app`, name: "CodeCitadel", url: SITE_URL, description: DESCRIPTION, applicationCategory: "EducationalApplication", operatingSystem: "Any", featureList: FEATURES, browserRequirements: "Requires a modern web browser", isAccessibleForFree: true, provider: { "@id": `${SITE_URL}/#org` }, creator: { "@id": `${SITE_URL}/#author` } },
        ORG, PERSON,
        { "@type": "FAQPage", mainEntity: QUESTIONS.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
      ]} />
    </>
  );
}
