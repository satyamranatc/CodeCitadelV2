import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Gate } from "@/components/gate";
import { Avatar, Button } from "@/components/ui";
import { whoIsThis } from "@/lib/session";
export const metadata: Metadata = { title: "Sign in to the app", robots: { index: false } };

/** The phone app opens this page. Pressing the button is what signs the app in, so a stray link can't. */
export default async function Connect({ searchParams }: PageProps<"/app/connect">) {
  const sp = await searchParams, challenge = String(sp.challenge ?? ""), state = String(sp.state ?? "");
  if (!/^[\w-]{43}$/.test(challenge) || !/^[\w-]{16,64}$/.test(state)) return <Gate title="Open this from the app"><p className="mt-3 text-muted">Start from the Sign in button in the CodeCitadel app on your phone.</p></Gate>;
  const back = encodeURIComponent(`/app/connect?challenge=${challenge}&state=${state}`);
  const who = await whoIsThis();
  if (who.state === "anonymous") redirect(`/auth/login?returnTo=${back}`);
  if (who.state !== "ok") redirect("/verify-email");
  return (
    <Gate title="Sign in to the app">
      <p className="mt-3 text-muted">The CodeCitadel app on this phone will use this account.</p>
      <div className="mt-8 flex items-center gap-4 rounded-2xl border border-line p-5"><Avatar name={who.user.name} className="size-12" /><div className="min-w-0"><p className="truncate font-semibold">{who.user.name}</p><p className="truncate text-muted">{who.user.email}</p></div></div>
      <form method="post" action="/app/connect/approve" className="mt-6 grid"><input type="hidden" name="challenge" value={challenge} /><input type="hidden" name="state" value={state} /><Button type="submit">Continue as {who.user.name.split(" ")[0]}</Button></form>
      <a className="mt-6 self-start font-medium text-brand-strong underline underline-offset-4" href={`/auth/login?prompt=login&returnTo=${back}`}>Use another account</a>
    </Gate>
  );
}
