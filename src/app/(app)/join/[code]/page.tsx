import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { JoinInvite } from "@/components/invite";
import { Avatar, Empty, LinkButton, Panel } from "@/components/ui";
import { UserError } from "@/lib/action";
import { requirePageUser } from "@/lib/session";
import { inviteFor } from "@/server/invite";
export const metadata: Metadata = { title: "Join a class", robots: { index: false } };

/** Where an invite link or its QR code leads. Someone without an account signs up first and is then brought back here. */
export default async function Join({ params }: PageProps<"/join/[code]">) {
  const user = await requirePageUser(), { code } = await params;
  const found = await inviteFor(code, user).catch((e) => { if (e instanceof UserError) return e.message; throw e; });
  const classes = <LinkButton href="/classes" variant="secondary">Your classes</LinkButton>;
  if (typeof found === "string") return <Empty title="Please wait a little" action={classes}>{found}</Empty>;
  if (!found) return <Empty title="This invite doesn’t work any more" action={classes}>The class may have a new code. Ask your teacher for a new link.</Empty>;
  if (found.inside) redirect(`/classes/${found.id}`);
  return (
    <Panel className="mx-auto mt-4 max-w-lg p-6 text-center sm:mt-12 sm:p-10">
      <p className="text-muted">You’re invited to</p>
      <h1 className="mt-1 text-3xl break-words">{found.name}</h1>
      {found.section && <p className="mt-1 text-lg text-muted">{found.section}</p>}
      {found.teacher && <p className="mt-5 flex items-center justify-center gap-3"><Avatar name={found.teacher.name} photo={found.teacher.photo} /><span><span className="block text-left font-medium">{found.teacher.name}</span><span className="block text-left text-sm text-muted">Class teacher</span></span></p>}
      <div className="mt-7 flex justify-center">{found.canJoin ? <JoinInvite code={found.code} /> : <p className="text-muted">This invite is for students. Your account can’t join a class as a student.</p>}</div>
      <p className="mt-5 text-sm text-muted">Signed in as {user.email}</p>
    </Panel>
  );
}
