"use client";
import { useRouter } from "next/navigation";
import type { GroupView } from "@/server/groups";
import { createGroup, deleteGroup, editGroup, joinGroup } from "@/server/actions/groups";
import { plural } from "@/lib/format";
import { ActionButton, Modal, useAction, useInstant } from "./client";
import Link from "./link";
import { Button, buttonClass, Field } from "./ui";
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
export const GroupRow = ({ group }: { group: GroupView }) => (
  <li className="flex items-center gap-4 px-5 py-4"><div className="min-w-0 flex-1"><Link href={`/community/groups/${group.id}`} className="font-semibold hover:underline">{group.name}</Link><p className="line-clamp-2 text-muted">{group.about}</p><p className="num mt-0.5 text-sm text-muted">{plural(group.members, "member")}</p></div><JoinGroup group={group} size="sm" /></li>
);
