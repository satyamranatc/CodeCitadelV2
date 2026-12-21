"use client";
import { useRouter } from "next/navigation";
import type { GroupMemberView, GroupView } from "@/server/groups";
import { createGroup, deleteGroup, editGroup, joinGroup, removeFromGroup } from "@/server/actions/groups";
import { plural } from "@/lib/format";
import { roleLabel } from "@/lib/rbac";
import { ActionButton, Modal, useAction, useInstant } from "./client";
import { FollowButton } from "./community";
import Link from "./link";
import { Avatar, Badge, Button, buttonClass, Field } from "./ui";
import { Check, Plus } from "./icons";

function Fields({ group }: { group?: GroupView }) {
  return <>
    <Field label="Name"><input name="name" className="field" required minLength={3} maxLength={40} defaultValue={group?.name} placeholder="React beginners" /></Field>
    <Field label="What is it for?" hint="Groups are for learning and building together."><textarea name="about" className="field" rows={3} maxLength={200} defaultValue={group?.about} placeholder="We build one small React project a week and help each other finish it." /></Field>
  </>;
}
const read = (form: HTMLFormElement) => { const f = new FormData(form); return { name: String(f.get("name")), about: String(f.get("about")) }; };

export function NewGroup() {
  const { pending, run } = useAction(), router = useRouter();
  return <Modal title="Create a group" trigger={<Button><Plus aria-hidden />Create a group</Button>}>{(close) => (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); run(() => createGroup(read(e.currentTarget)), (id) => { close(); if (id) router.push(`/community/groups/${id}`); }); }}><Fields /><Button type="submit" disabled={pending}>{pending ? "Creating" : "Create group"}</Button></form>
  )}</Modal>;
}
export function JoinGroup({ group, size }: { group: GroupView; size?: "sm" | "md" }) {
  const router = useRouter(), [now, change] = useInstant(group.joined, async (on) => { const r = await joinGroup({ id: group.id, on }); if (r.ok) router.refresh(); return r; });
  return <button type="button" aria-pressed={now} className={buttonClass(now ? "secondary" : "primary", size)} onClick={() => change(!now)}>{now && <Check aria-hidden />}{now ? "Joined" : "Join"}</button>;
}
export function ManageGroup({ group }: { group: GroupView }) {
  const { pending, run } = useAction();
  return <Modal title="Edit group" trigger={<Button variant="secondary">Edit</Button>}>{(close) => <>
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); const v = read(e.currentTarget); run(() => editGroup({ id: group.id, ...v }), close); }}><Fields group={group} /><Button type="submit" disabled={pending}>Save</Button></form>
    <div className="mt-6 border-t border-line pt-5"><ActionButton variant="danger" size="sm" action={deleteGroup.bind(null, { id: group.id })} goTo="/community/groups" confirm={{ title: `Delete ${group.name}?`, body: "Everyone is taken out of it. The posts stay in the community.", cta: "Delete group" }}>Delete group</ActionButton></div>
  </>}</Modal>;
}
export function GroupMembers({ groupId, count, members }: { groupId: string; count: number; members: GroupMemberView[] }) {
  return (
    <Modal title={`${plural(count, "member")}`} trigger={<button type="button" className="num -mt-4 mb-5 inline-flex items-center font-medium text-muted underline decoration-line-strong underline-offset-4 transition-colors hover:text-brand-strong hover:decoration-brand">{plural(count, "member")}</button>}>
      {members.length ? (
        <ul className="max-h-[60vh] divide-y divide-line overflow-y-auto -mx-2 px-2">
          {members.map((m) => (
            <li key={m.id} className="flex items-center gap-3 py-3">
              <Link href={`/community/people/${m.id}`} tabIndex={-1} aria-hidden><Avatar name={m.name} photo={m.photo} className="size-10 text-sm" /></Link>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2">
                  <Link href={`/community/people/${m.id}`} className="truncate font-medium hover:underline">{m.name}</Link>
                  {m.isMe && <span className="text-sm text-muted">(you)</span>}
                  {m.role !== "student" && <Badge tone="brand">{roleLabel(m.role)}</Badge>}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {!m.isMe && <FollowButton id={m.id} on={m.isFollowed} size="sm" />}
                {m.canRemove && <ActionButton size="sm" variant="quiet" action={removeFromGroup.bind(null, { groupId, userId: m.id })} confirm={{ title: `Remove ${m.name} from this group?`, body: "They can still see the community, but won't be a member of this group.", cta: "Remove" }}>Remove</ActionButton>}
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="text-muted">No members yet.</p>}
    </Modal>
  );
}

export const GroupRow = ({ group }: { group: GroupView }) => (
  <li className="flex items-center gap-4 px-5 py-4"><div className="min-w-0 flex-1"><Link href={`/community/groups/${group.id}`} className="font-semibold hover:underline">{group.name}</Link><p className="line-clamp-2 text-muted">{group.about}</p><p className="num mt-0.5 text-sm text-muted">{plural(group.members, "member")}</p></div><JoinGroup group={group} size="sm" /></li>
);
