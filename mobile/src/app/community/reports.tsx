import type { Post, Reply } from "@api";
import { router } from "expo-router";
import { View } from "react-native";
import { PostCard } from "@/components/posts";
import { Button, Card, confirm, Empty, Link, Muted, Page, Ready, Section, T, ui, useAct } from "@/components/ui";
import { useView } from "@/lib/api";

type Reports = { posts: Post[]; replies: (Reply & { post: string })[] };
/** What students have reported, for teachers and the office. */
export default function ReportsScreen() {
  const view = useView<Reports>("community/reports"), { busy, run } = useAct(), again = () => void view.load();
  return <Page view={view}><Ready view={view}>{(r) => !r.posts.length && !r.replies.length ? <Empty title="Nothing to review">Reported posts and replies appear here.</Empty> : <>
    {r.posts.length > 0 && <Section title="Posts"><View style={{ gap: 14 }}>{r.posts.map((p) => <PostCard key={p.id} p={p} onGone={again} />)}</View></Section>}
    {r.replies.length > 0 && <Section title="Replies"><View style={{ gap: 14 }}>{r.replies.map((x) => <Card key={x.id} style={{ gap: 12 }}><Muted>{x.author.name}</Muted><T>{x.text}</T><View style={[ui.row, { gap: 10 }]}><Button small kind="danger" disabled={busy} onPress={() => confirm("Delete this reply?", "This can't be undone.", "Delete", () => void run("deleteReply", { id: x.id }, again))}>Delete</Button><Button small kind="secondary" disabled={busy} onPress={() => void run("clearReports", { id: x.id, what: "reply" }, again)}>Keep</Button><Link onPress={() => router.push(`/community/${x.post}`)}>See post</Link></View></Card>)}</View></Section>}
  </>}</Ready></Page>;
}
