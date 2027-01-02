import type { Metadata } from "next";
import Link from "@/components/link";
import { LinkButton } from "@/components/ui";
import { seo } from "@/lib/seo";

export const metadata: Metadata = seo({ path: "/delete-account", title: "Delete Your Account", description: "How to delete your CodeCitadel account, what is deleted with it, and what stays." });

/** The address given to Google Play, so it has to make sense to someone who no longer has the app. */
export default function DeleteAccount() {
  return (
    <article className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl">Delete your CodeCitadel account</h1>
      <p className="mt-2 text-muted">You can do this on the website or in the app. You don&rsquo;t need to have the app installed.</p>
      <section className="mt-10"><h2>How to do it</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5"><li>Sign in to CodeCitadel.</li><li>On the website, open Settings and choose Delete account. In the app, it is at the bottom of More.</li><li>Confirm. We delete your account within 30 days.</li></ol>
        <p className="mt-3 text-muted">Until it is deleted, you can change your mind in Settings on the website.</p>
        <LinkButton href="/settings#delete" className="mt-5">Open Settings</LinkButton>
        <p className="mt-5">Can&rsquo;t sign in any more? <Link href="/callback" className="font-medium text-brand-strong underline underline-offset-4">Write to us here</Link> and say that you want your account deleted. We will check that it is yours first.</p>
      </section>
      <section className="mt-10"><h2>What is deleted</h2>
        <p className="mt-3">Your profile and photo, class memberships, attendance, homework, exam answers and marks, practice and code, notes progress, resumes, interviews, Community posts and replies, what you wrote in the Suggestion box, and private messages. Chats are deleted for the other person too.</p>
      </section>
      <section className="mt-10"><h2>What stays</h2>
        <p className="mt-3">Certificates you were given stay with your name, course and date, so that an employer can still check them. Backups kept by our database company may hold older copies for a short time before they are replaced.</p>
      </section>
    </article>
  );
}
