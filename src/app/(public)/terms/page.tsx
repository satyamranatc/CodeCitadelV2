import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "@/components/link";
import { seo } from "@/lib/seo";

export const metadata: Metadata = seo({ path: "/terms", title: "Terms and Community Rules", description: "The rules for using CodeCitadel: what is fine to post, what isn't, how to report or block someone, and how exams work." });

const a = "font-medium text-brand-strong underline underline-offset-4";
const Part = ({ title, children }: { title: string; children: ReactNode }) => <section className="mt-10"><h2>{title}</h2><div className="mt-3 space-y-3">{children}</div></section>;

/** People agree to this as they sign in. Google Play asks for it wherever people can post, and for the things that aren't allowed to be named. */
export default function Terms() {
  return (
    <article className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl">Terms and community rules</h1>
      <p className="mt-2 text-muted">For the CodeCitadel website and apps. Last changed 18 December 2026.</p>
      <p className="mt-6">CodeCitadel is the online classroom of The Prime Step, Indore. By signing in, you agree to these rules. If you don&rsquo;t agree, please don&rsquo;t use it.</p>
      <Part title="Your account">
        <p>Use your real name, because it goes on your attendance, results and certificates. Your account is only for you. Don&rsquo;t share it or use someone else&rsquo;s. If you are under 18, ask a parent or guardian first.</p>
      </Part>
      <Part title="What you can&rsquo;t post or send">
        <p>This covers posts, replies, photos, profiles, live classes and private messages.</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Abuse, insults, bullying or threats, in any language or spelling</li>
          <li>Hate about caste, religion, gender, region, looks or disability</li>
          <li>Anything sexual, including jokes, double meanings and asking for photos or numbers</li>
          <li>Violence, self-harm, weapons, drugs, alcohol or betting</li>
          <li>Scams, adverts, hacking into accounts, or help with cheating</li>
          <li>Someone else&rsquo;s phone number, address, password or photo without their permission</li>
          <li>Work that isn&rsquo;t yours to share</li>
        </ul>
        <p>The Community is for technology, learning and your progress, so keep posts close to that.</p>
      </Part>
      <Part title="Checks, reports and blocking">
        <p>An AI checks Community posts and photos before they go up. It can be wrong, so tell us if something good was refused, or something bad got through.</p>
        <p>Open the menu on a post, or press and hold a message, to report it to a teacher. You can also block a person, and then you won&rsquo;t see each other.</p>
        <p>We may remove what breaks these rules, pause someone&rsquo;s posting, or close their account.</p>
      </Part>
      <Part title="What you write stays yours">
        <p>You let us store it and show it to the people it was meant for, so that CodeCitadel can work. Delete it, and we stop showing it.</p>
      </Part>
      <Part title="Exams and certificates">
        <p>Write exams yourself, without help that your teacher hasn&rsquo;t allowed. Some exams note when you leave the screen. Marks and certificates can be withdrawn if an exam wasn&rsquo;t fair.</p>
      </Part>
      <Part title="AI help">
        <p>Feedback from AI can contain mistakes. Check what matters with your teacher.</p>
      </Part>
      <Part title="Our side">
        <p>We work to keep CodeCitadel running and safe, but it may sometimes be down, change or lose something. Keep your own copy of work you care about. Nothing here takes away rights the law gives you. Indian law applies.</p>
        <p>How we handle your information is in the <Link href="/privacy" className={a}>privacy policy</Link>. For questions, <Link href="/callback" className={a}>write to us here</Link>.</p>
      </Part>
    </article>
  );
}
