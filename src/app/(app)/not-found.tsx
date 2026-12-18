import { Empty, LinkButton } from "@/components/ui";
import { OtherAccount } from "@/components/wrong-link";
import { getUser } from "@/lib/session";

/** A wrong link, a deleted page and somebody else's page all look the same here, so nobody can find out which ones exist. The menu stays. */
export default async function NotFound() {
  const user = await getUser();
  return (
    <Empty title="This page isn’t here for you" action={<div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2"><LinkButton href="/dashboard">Go to your home page</LinkButton><OtherAccount /></div>}>
      It may have been removed, or it belongs to a class or account you&rsquo;re not part of. If someone sent you this link, ask them to check it.{user && <> You&rsquo;re signed in as {user.email}.</>}
    </Empty>
  );
}
