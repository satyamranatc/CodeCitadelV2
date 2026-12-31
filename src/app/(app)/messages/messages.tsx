import { redirect } from "next/navigation";
import { Messenger } from "@/components/messenger";
import { Empty } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { isStaffRole } from "@/lib/rbac";
import { requirePageUser } from "@/lib/session";
import { backToExam } from "@/server/community";
import { aethriaFor, blockedPeople, chatClasses, chatRows, chatWith, followingContacts, messagesShut } from "@/server/messages";
import { needsClass } from "@/server/once";

/** Both addresses show the same screen: the list, and the chat that is open, if any. */
export async function Messages({ with: other, say }: { with?: string; say?: string }) {
  const user = await requirePageUser();
  await connectDb();
  await backToExam(user);
  const shut = await messagesShut(user);
  if (shut) return shut === "tester" ? <Empty title="Messages are disabled for testing accounts">Testing accounts have full learning access without social connections.</Empty> : <Empty title="Messages are closed to you">A teacher has removed your access to the community. Talk to your teacher if you think this is a mistake.</Empty>;
  const soon = chatRows(user), [rows, following, chat, blocked, helper, noClass, classes] = await Promise.all([soon, followingContacts(user), other ? chatWith(user, other) : null, blockedPeople(user), aethriaFor(user, soon), needsClass(user), chatClasses(user)]);
  // Your own link, or someone who has left: the list is more use than a page that says nothing is here.
  if (other && !chat) redirect("/messages");
  return <Messenger helper={helper} rows={rows} following={following} chat={chat} blocked={blocked} say={say} staff={isStaffRole(user.role)} noClass={noClass} classes={classes ?? undefined} />;
}
