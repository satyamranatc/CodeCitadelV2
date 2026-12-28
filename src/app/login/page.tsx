import Link from "@/components/link";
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

export default async function Login({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const returnTo = safeReturnTo(typeof sp.returnTo === "string" ? sp.returnTo : null, "");
  if (await getUser()) redirect(returnTo || "/dashboard");
  const invited = returnTo.startsWith("/invite/");
  const afterAuth = withReturnTo("/onboarding", returnTo);
  const to = (signup: boolean) => `/auth/login?returnTo=${encodeURIComponent(afterAuth)}${signup ? "&screen_hint=signup" : ""}`;
  let people: UserDoc[] = [];
  if (devAuthEnabled) { await connectDb(); people = await User.find({ role: { $ne: null } }).sort({ role: -1, name: 1 }).limit(40).lean<UserDoc[]>(); }
  return (
    <Gate title="Sign in">
      <p className="mt-2 text-muted">{invited ? "Then you can accept your invite. New here? Create an account first." : "Use the email the institute knows you by."}</p>
      {sp.again === "1" && <p role="status" className="mt-6 rounded-2xl bg-warn-soft px-5 py-4 text-warn">That sign-in didn’t finish. Please try again.</p>}
      {auth0Configured ? (
        <div className="mt-8 grid gap-3">
          {/* Plain links: the Auth0 routes are full-page redirects, not app pages. */}
          <a className={buttonClass("primary")} href={to(false)}>Sign in</a><a className={buttonClass("secondary")} href={to(true)}>{invited ? "Create an account" : "Create a student account"}</a>
        </div>
      ) : <p className="mt-8 rounded-lg bg-warn-soft p-4 text-warn">Sign-in isn&rsquo;t set up on this server yet. Add the Auth0 settings listed in the README.</p>}
      {!invited && <p className="mt-6 text-muted">Teachers sign in here too, with the email the institute added.</p>}
      <p className="mt-3 text-sm text-muted">By signing in, you agree to the <Link href="/terms" className="font-medium text-brand-strong underline underline-offset-4">terms and community rules</Link> and the <Link href="/privacy" className="font-medium text-brand-strong underline underline-offset-4">privacy policy</Link>.</p>
      {devAuthEnabled && (
        <section className="mt-10 border-t border-line pt-6"><h2>Local test accounts</h2><p className="mt-1 text-sm text-muted">Shown only in development, with DEV_AUTH=1.</p>
          <form action={devSignIn} className="mt-3 grid gap-1">{returnTo && <input type="hidden" name="returnTo" value={returnTo} />}{people.map((p) => <button key={String(p._id)} name="id" value={String(p._id)} className="flex min-h-11 items-center gap-3 rounded-lg px-2 text-left hover:bg-sunken"><Avatar name={p.name} className="size-8 text-xs" /><span className="font-medium">{p.name}</span><span className="ml-auto text-sm text-muted">{p.role}</span></button>)}</form>
        </section>
      )}
    </Gate>
  );
}
