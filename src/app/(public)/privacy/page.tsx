import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "@/components/link";
import { PRIME_STEP } from "@/lib/site";
import { seo } from "@/lib/seo";

export const metadata: Metadata = seo({ path: "/privacy", title: "Privacy Policy", description: "What CodeCitadel by The Prime Step keeps about you, why, who helps us run it, and how to have it deleted." });

const a = "font-medium text-brand-strong underline underline-offset-4";
const Part = ({ title, children }: { title: string; children: ReactNode }) => <section className="mt-10"><h2>{title}</h2><div className="mt-3 space-y-3">{children}</div></section>;
const Points = ({ of }: { of: [string, ReactNode][] }) => <ul className="space-y-2.5">{of.map(([name, text]) => <li key={name}><strong className="font-medium">{name}.</strong> <span className="text-muted">{text}</span></li>)}</ul>;

/** Says only what the code really does. Change it together with anything that collects, shares or deletes something. */
export default function Privacy() {
  return (
    <article className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl">Privacy policy</h1>
      <p className="mt-2 text-muted">For the CodeCitadel website and apps. Last changed 2 January 2027.</p>
      <p className="mt-6">CodeCitadel is the online classroom of <a href={PRIME_STEP} className={a}>The Prime Step</a> Computer Classes, Indore, India. We keep what a classroom needs. We don&rsquo;t sell your information, and there are no ads.</p>

      <Part title="What we keep">
        <Points of={[
          ["Your account", "Name, email address, roll number, class, and a profile photo if you have one. If you sign in with Google, the photo comes from there. You can change or hide it in Settings."],
          ["Your class work", "Classes you join, attendance, homework, exam answers, marks, certificates and feedback."],
          ["How an exam was written", "In a watched exam we note things like leaving the exam screen, so a teacher can check it was fair."],
          ["Your practice", "Code you write, questions you solve, lessons and notes you read, and the time you spend learning. For class recordings, how much of each one you watched. Your teacher can see that."],
          ["Interviews, resumes and speaking", "The text of a resume you upload, your interview answers as text, and the reports made from them. Voice recordings are turned into text and not kept. If you turn the camera on in a practice interview, the video is looked at only inside your browser and is never sent to us."],
          ["Talking with Aethria", "On the Aethria page your voice is turned into text to answer you, and the talk isn’t saved. The camera’s picture is looked at only on your device, to find your face, hands and body. A picture leaves your device only when you press the button to show Aethria something. An AI service reads it once, and we don’t keep it."],
          ["Live classes", "Screens and voices go to the people in the class and aren’t kept. The Architect can record a class on their own computer: their screen and their microphone. Your voice, name and messages aren’t added to it, but something you say can be heard if it comes out of their speakers. Everybody in the video sees when a class is being recorded. When a teacher says a student’s name, that student’s screen can light up. For that, the teacher’s browser turns the teacher’s own voice into words, on their computer or with the browser’s speech service, which is Google’s in Chrome. We never get those words."],
          ["Open meetings", "Some meetings can be joined with a link and a name, without an account. We keep that name, and the answers and messages sent under it, with the meeting. Code from its lab is deleted after 7 days. Meetings aren’t recorded and no attendance is taken."],
          ["What you share", "Community posts, photos, replies, likes, your bio and who you follow. Other signed-in people can see these."],
          ["Private messages", "Only you and the other person can read them and see the photos in them. An AI service checks each photo for nudity, violence and abuse before it is sent. If one of you reports a message, our teachers see that message and a few before it. Messages are deleted after 6 hours."],
          ["Telegram, if you connect it", "The number Telegram gives your chat with our bot, so we can tell you about class timings and news there. We get your phone number only if you tap Share my number there. Send /stop to the bot, or disconnect it in Settings, and we forget it."],
          ["Your mobile number, if you turn on calls", "You give it to us in Settings, or on Telegram with Share my number. Used only for a recorded call when your class is off. Turn calls off in Settings, or send /stop to the bot, and we delete it."],
          ["Complaints, suggestions and feedback", "What you write in the Suggestion box, with your name, and the answers to it. Only The Architect and management can read it, not your teachers or classmates. If you ask the AI to help you write, Groq gets your words for that, without your name."],
          ["Announcements you read", "When you press Got it, the person who wrote the announcement sees how many students read it, not who."],
          ["If you ask for a call", "Your name, phone number, and class or college, so we can call you back."],
          ["When you are online", "That you are on CodeCitadel and what you are doing, such as writing an exam or reading notes. Only the person who runs CodeCitadel sees this. It never says who you write to, and it is forgotten an hour after you leave."],
          ["Technical details", "An address for your phone or browser if you turn on notifications, and your internet address for a short time to stop misuse. We also measure how fast pages load."],
        ]} />
      </Part>

      <Part title="Why we keep it">
        <p>To teach your classes, run and mark exams, show you and your teachers your progress, tell you about class news, and keep the Community safe. We don&rsquo;t use it for anything else.</p>
      </Part>

      <Part title="Who can see it">
        <p>Your teachers and the office see your class work, exams and practice. Classmates see your name, photo, Community activity and your place on the leaderboard. Anyone who has a certificate number can check that certificate.</p>
      </Part>

      <Part title="Companies that help us run it">
        <p>They get only what their part of the job needs.</p>
        <Points of={[
          ["Auth0 and Google", "signing you in."],
          ["Vercel and MongoDB", "running the website and storing its data."],
          ["Cloudinary", "storing photos."],
          ["Groq and Google Gemini", "AI that gives feedback, answers questions, helps you write to the office, turns speech into text, and checks Community posts and photos before they go up."],
          ["Cartesia", "turning the words of the AI interviewer, the speaking coach and Aethria into a voice."],
          ["Resend", "sending emails."],
          ["Telegram", "telling you about class timings and our news, if you connect it."],
          ["Fast2SMS", "calling you when your class is off, if you give us your number for it. It gets the number and nothing else."],
          ["Expo and Google Firebase", "carrying notifications to your phone."],
          ["Google, Apple, Mozilla and Microsoft", "carrying notifications to your browser, if you turn them on. The one who made your browser does it, and the words are locked so that only your browser can read them."],
          ["OneCompiler and YouTube", "the code editor and videos shown on some pages. Their own privacy policies apply there."],
        ]} />
        <p>The Architect can connect their own YouTube channel through YouTube API Services. We keep the channel&rsquo;s name and a locked key for adding videos, and nothing about you. The <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className={a}>Google Privacy Policy</a> applies there.</p>
        <p>Some of them work outside India. We may also share information if the law requires it.</p>
      </Part>

      <Part title="How long we keep it">
        <p>For as long as you have an account. You can delete your account whenever you like, and we finish it within 30 days. <Link href="/delete-account" className={a}>See how, and what is deleted</Link>.</p>
      </Part>

      <Part title="How we protect it">
        <p>Everything travels over an encrypted connection. You sign in through Auth0, so we never see your password. What each person can open depends on their role. No system is perfectly safe, so tell us at once if something looks wrong with your account.</p>
      </Part>

      <Part title="Students under 18">
        <p>If you are under 18, ask a parent or guardian before you join. A parent can ask us to see, correct or delete their child&rsquo;s information.</p>
      </Part>

      <Part title="Your choices">
        <p>You can correct your profile, hide your photo, turn off emails and notifications, and delete your posts yourself. For anything else, including a question or a complaint about your information, <Link href="/callback" className={a}>write to us here</Link> or speak to the office at The Prime Step.</p>
        <p>If this policy changes in an important way, we will say so on CodeCitadel and change the date at the top.</p>
      </Part>
    </article>
  );
}
