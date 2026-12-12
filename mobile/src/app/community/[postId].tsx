import type { Post, Reply } from "@api";
import { router, useLocalSearchParams } from "expo-router";
import { Flag, Trash2 } from "@/components/icons";
import { View } from "react-native";
import { SendBox } from "@/components/comments";
import { patchPost, PostCard, Rich, Role } from "@/components/posts";
import { Avatar, Badge, Card, confirm, Link, Muted, Page, Press, Ready, Section, T, ui, useAct } from "@/components/ui";
import { useView } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { ago, plural } from "@/lib/format";
import { useColors } from "@/lib/theme";

type Thread = { post: Post; replies: Reply[] };
export default function PostScreen() {
  const { postId } = useLocalSearchParams<{ postId: string }>(), view = useView<Thread>(`community/${postId}`, 30_000), me = useMe(), c = useColors(), { busy, run } = useAct();
  const setReplies = (replies: Reply[]) => { view.set((t) => ({ ...t, replies })); patchPost(postId, (p) => ({ ...p, replies: replies.length })); };
  return (
    <Page view={view}><Ready view={view}>{({ post, replies }) => <>
      <PostCard p={post} full onGone={() => router.back()} />
      <Section title={replies.length ? plural(replies.length, "reply", "replies") : "Replies"}>
        <SendBox label="Write a reply" busy={busy} max={600} onSend={(text, clear) => void run<Reply[]>("replyTo", { id: postId, text }, (d) => { clear(); if (d) setReplies(d); })} />
        {replies.map((r) => <Card key={r.id} style={{ gap: 10 }}><View style={[ui.row, { gap: 10 }]}><Press label={`${r.author.name}'s profile`} onPress={() => router.push(`/community/people/${r.author.id}`)} style={[ui.row, { gap: 10, flex: 1 }]}><Avatar name={r.author.name} photo={r.author.photo} size={34} /><T weight="medium" style={{ flexShrink: 1 }} numberOfLines={1}>{r.author.name}</T><Role role={r.author.role} /><Muted size="small">{ago(r.at)}</Muted></Press>
          {r.canDelete ? <Press label="Delete reply" style={ui.icon} onPress={() => confirm("Delete this reply?", "This can't be undone.", "Delete", () => void run("deleteReply", { id: r.id }, () => setReplies(replies.filter((x) => x.id !== r.id))))}><Trash2 size={17} color={c.muted} /></Press> : <Press label={r.reported ? "You reported this reply" : "Report reply"} disabled={r.reported} style={ui.icon} onPress={() => confirm("Report this reply?", "A teacher will look at it.", "Report", () => void run("report", { id: r.id, what: "reply" }, () => setReplies(replies.map((x) => (x.id === r.id ? { ...x, reported: true } : x)))), false)}><Flag size={16} color={r.reported ? c.danger : c.muted} /></Press>}</View><Rich text={r.text} />
          {r.reports > 0 && me.role !== "student" && <View style={[ui.row, { gap: 10 }]}><Badge tone="warn">{`Reported by ${r.reports}`}</Badge><Link onPress={() => void run("clearReports", { id: r.id, what: "reply" }, () => setReplies(replies.map((x) => (x.id === r.id ? { ...x, reports: 0 } : x))))}>Keep reply</Link></View>}</Card>)}
        {!replies.length && <Muted center>Be the first to reply.</Muted>}
      </Section>
    </>}</Ready></Page>
  );
}
