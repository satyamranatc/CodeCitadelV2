import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Gate } from "@/components/gate";
import { Avatar, buttonClass } from "@/components/ui";
import { auth0Configured } from "@/lib/auth0";
import { connectDb } from "@/lib/db";
import { devAuthEnabled } from "@/lib/dev-auth";
import { User } from "@/lib/models";
import { getUser } from "@/lib/session";
import { safeReturnTo, withReturnTo } from "@/lib/nav";
import type { UserDoc } from "@/lib/types";
import { devSignIn } from "@/server/actions/account";

export const metadata: Metadata = { title: "Sign in" };

const COPY = {
  student: ["Student sign in", "Use the email your teacher knows you by.", "teacher", "I'm a teacher"],
  teacher: ["Teacher sign in", "New teacher accounts are approved by the institute before they open.", "student", "I'm a student"],
} as const;

export default async function Login({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const returnTo = safeReturnTo(typeof sp.returnTo === "string" ? sp.returnTo : null, "");
  if (await getUser()) redirect(returnTo || "/dashboard");
  const as = sp.as === "teacher" ? "teacher" : "student";
  const [title, lead, other, otherLabel] = COPY[as];
  const afterAuth = withReturnTo(`/onboarding?as=${as}`, returnTo);
  const to = (signup: boolean) => `/auth/login?returnTo=${encodeURIComponent(afterAuth)}${signup ? "&screen_hint=signup" : ""}`;
  let people: UserDoc[] = [];
  if (devAuthEnabled) { await connectDb(); people = await User.find({ role: { $ne: null } }).sort({ role: -1, name: 1 }).limit(40).lean<UserDoc[]>(); }
  return (
    <Gate title={title}>
      <p className="mt-2 text-muted">{lead}</p>
      {auth0Configured ? (
        <div className="mt-8 grid gap-3">
          {/* Plain links: the Auth0 routes are full-page redirects, not app pages. */}
          <a className={buttonClass("primary")} href={to(false)}>Sign in</a><a className={buttonClass("secondary")} href={to(true)}>Create {as === "teacher" ? "a teacher" : "a student"} account</a>
        </div>
      ) : <p className="mt-8 rounded-lg bg-warn-soft p-4 text-warn">Sign-in isn&rsquo;t set up on this server yet. Add the Auth0 settings listed in the README.</p>}
      <a className="mt-6 self-start font-medium text-brand-strong underline underline-offset-4" href={withReturnTo(`/login?as=${other}`, returnTo)}>{otherLabel}</a>
      {devAuthEnabled && (
        <section className="mt-10 border-t border-line pt-6"><h2>Local test accounts</h2><p className="mt-1 text-sm text-muted">Shown only in development, with DEV_AUTH=1.</p>
          <form action={devSignIn} className="mt-3 grid gap-1">{returnTo && <input type="hidden" name="returnTo" value={returnTo} />}{people.map((p) => <button key={String(p._id)} name="id" value={String(p._id)} className="flex min-h-11 items-center gap-3 rounded-lg px-2 text-left hover:bg-sunken"><Avatar name={p.name} className="size-8 text-xs" /><span className="font-medium">{p.name}</span><span className="ml-auto text-sm text-muted">{p.role}</span></button>)}</form>
        </section>
      )}
    </Gate>
  );
}
