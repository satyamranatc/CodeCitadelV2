import type { FeedPage, Person, Post } from "@api";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Bookmark, Ellipsis, Heart, MessageCircle } from "lucide-react-native";
import { memo, useState, type ReactElement } from "react";
import { ActivityIndicator, FlatList, Platform, RefreshControl, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from "react-native-reanimated";
import { act, call, patch, photoSource, useView } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { ago } from "@/lib/format";
import { openLink } from "@/lib/go";
import { useColors } from "@/lib/theme";
import { Avatar, Badge, Button, Card, Code, confirm, Empty, Link, Muted, Press, Sheet, T, ui, useAct, useToast } from "./ui";

/** One change to a post, shown in every list that has it. */
export const patchPost = (id: string, f: (p: Post) => Post | null) => patch("community", (v) => {
  const x = v as Partial<FeedPage> & { post?: Post };
  if (x.posts) return { ...x, posts: x.posts.flatMap((p) => (p.id === id ? f(p) ?? [] : p)) };
  return x.post?.id === id ? { ...x, post: f(x.post) ?? x.post } : v;
});
const openPerson = (id: string) => { if (id) router.push(`/community/people/${id}`); };
export function Role({ role }: { role: Person["role"] }) { return role === "student" ? null : <Badge tone="brand">{role === "teacher" ? "Teacher" : "Office"}</Badge>; }

/** Makes #tags and web links in what people write pressable. */
export function Rich({ text, size = "body" }: { text: string; size?: "body" | "lead" }) {
  const c = useColors(), bits = text.split(/((?:^|(?<=\s))#[\p{L}\p{N}_]{2,30}|https?:\/\/[^\s<>"]+)/gu);
  return <T size={size} selectable>{bits.map((b, i) => /^https?:/.test(b) ? <T key={i} size={size} color={c.brandStrong} accessibilityRole="link" onPress={() => openLink(b.replace(/[.,;:!?)]+$/, ""))}>{b}</T> : b.startsWith("#") && b.length > 2 ? <T key={i} size={size} weight="medium" color={c.brandStrong} accessibilityRole="link" onPress={() => router.navigate({ pathname: "/community", params: { tag: b.slice(1).toLowerCase() } })}>{b}</T> : b)}</T>;
}

export const PostCard = memo(function PostCard({ p, full, onGone }: { p: Post; full?: boolean; onGone?: () => void }) {
  const c = useColors(), me = useMe(), toast = useToast(), { run } = useAct(), [menu, setMenu] = useState(false), [big, setBig] = useState(false);
  const pop = useSharedValue(1), heart = useAnimatedStyle(() => ({ transform: [{ scale: pop.get() }] }));
  /** Shows the change at once and takes it back if the server refuses. */
  const toggle = async (name: "likePost" | "savePost", on: boolean) => {
    const set = (v: boolean) => patchPost(p.id, (x) => (name === "savePost" ? { ...x, saved: v } : { ...x, liked: v, likes: Math.max(0, x.likes + (v === x.liked ? 0 : v ? 1 : -1)) }));
    set(on);
    if (name === "likePost" && on) { pop.set(withSequence(withSpring(1.35, { duration: 160 }), withSpring(1))); if (Platform.OS !== "web") void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }
    try { const r = await act(name, { id: p.id, on }); if (!r.ok) { set(!on); toast(r.message, true); } } catch (e) { set(!on); toast((e as Error).message, true); }
  };
  const open = full ? undefined : () => router.push(`/community/${p.id}`), long = !full && p.text.length > 420;
  const body = <>{Boolean(p.text) && <Rich text={long ? `${p.text.slice(0, 400).trimEnd()}…` : p.text} size={full ? "lead" : "body"} />}{long && <Link onPress={open!}>Read more</Link>}</>;
  return (
    <Card style={{ gap: 14 }}>
      <View style={[ui.row, { gap: 12 }]}><Press label={`${p.author.name}'s profile`} onPress={() => openPerson(p.author.id)} style={[ui.row, { gap: 12, flex: 1 }]}><Avatar name={p.author.name} /><View style={{ flex: 1 }}><View style={[ui.row, { gap: 8 }]}><T weight="semi" numberOfLines={1} style={{ flexShrink: 1 }}>{p.author.name}</T><Role role={p.author.role} /></View><Muted size="small">{ago(p.at)}</Muted></View></Press><Press label="More actions" onPress={() => setMenu(true)} style={ui.icon}><Ellipsis size={20} color={c.muted} /></Press></View>
      {body}
      {Boolean(p.code) && <Code>{p.code}</Code>}
      {p.image && <Press label="Open photo" onPress={() => setBig(true)}><Image source={photoSource(p.image.id)} contentFit="cover" transition={160} cachePolicy="memory" accessibilityLabel={`Photo from ${p.author.name}`} style={{ width: "100%", aspectRatio: Math.max(0.8, p.image.width / p.image.height), borderRadius: 14, backgroundColor: c.sunken }} /></Press>}
      <View style={[ui.row, { gap: 4, marginLeft: -10, marginVertical: -6 }]}>
        <Press label={`${p.liked ? "Unlike" : "Like"}, ${p.likes} likes`} selected={p.liked} onPress={() => void toggle("likePost", !p.liked)} style={act_}><Animated.View style={heart}><Heart size={21} color={p.liked ? c.danger : c.muted} fill={p.liked ? c.danger : "transparent"} /></Animated.View><T weight="medium" color={p.liked ? c.danger : c.muted}>{p.likes}</T></Press>
        <Press label={`${p.replies} replies`} onPress={open} style={act_}><MessageCircle size={21} color={c.muted} /><Muted weight="medium">{p.replies}</Muted></Press><View style={{ flex: 1 }} />
        <Press label={p.saved ? "Remove from saved" : "Save"} selected={p.saved} onPress={() => void toggle("savePost", !p.saved)} style={act_}><Bookmark size={21} color={p.saved ? c.brandStrong : c.muted} fill={p.saved ? c.brandStrong : "transparent"} /></Press>
      </View>
      {p.reports > 0 && me.role !== "student" && <View style={[ui.row, { gap: 10 }]}><Badge tone="warn">{`Reported by ${p.reports}`}</Badge><Link onPress={() => void run("clearReports", { id: p.id, what: "post" }, () => patchPost(p.id, (x) => ({ ...x, reports: 0 })))}>Keep post</Link></View>}
      <Sheet open={menu} onClose={() => setMenu(false)} title="Post"><Button kind="secondary" onPress={() => { setMenu(false); openPerson(p.author.id); }}>{`See ${p.author.name.split(" ")[0]}'s profile`}</Button>{p.author.id !== me.id && <Button kind="secondary" disabled={p.reported} onPress={() => { setMenu(false); void run("report", { id: p.id, what: "post" }, () => patchPost(p.id, (x) => ({ ...x, reported: true }))); }}>{p.reported ? "You reported this" : "Report to a teacher"}</Button>}{p.canDelete && <Button kind="danger" onPress={() => confirm("Delete this post?", "Its replies and photo go too. This can't be undone.", "Delete", () => { setMenu(false); void run("deletePost", { id: p.id }, () => { onGone?.(); patchPost(p.id, () => null); }); })}>Delete post</Button>}</Sheet>
      {p.image && <Sheet open={big} onClose={() => setBig(false)} title={p.author.name}><Image source={photoSource(p.image.id)} contentFit="contain" accessibilityLabel={`Photo from ${p.author.name}`} style={{ width: "100%", aspectRatio: p.image.width / p.image.height }} /></Sheet>}
    </Card>
  );
});
const act_ = { flexDirection: "row", alignItems: "center", gap: 7, minHeight: 44, paddingHorizontal: 10 } as const;

export function Feed({ path, header, empty, top = 0 }: { path: string; header?: ReactElement; empty: string; top?: number }) {
  const c = useColors(), view = useView<FeedPage>(path, 0, 120_000), [more, setMore] = useState(false), toast = useToast(), d = view.data;
  const next = async () => {
    if (!d?.next || more) return;
    setMore(true);
    try { const page = await call<FeedPage>(`/api/app/view/${path}${path.includes("?") ? "&" : "?"}before=${encodeURIComponent(d.next)}`); view.set((old) => { const seen = new Set(old.posts.map((p) => p.id)); return { posts: [...old.posts, ...page.posts.filter((p) => !seen.has(p.id))], next: page.next }; }); }
    catch (e) { toast((e as Error).message, true); }
    setMore(false);
  };
  return (
    <FlatList data={d?.posts ?? []} keyExtractor={(p) => p.id} renderItem={({ item }) => <PostCard p={item} />} keyboardShouldPersistTaps="handled" ItemSeparatorComponent={Gap} ListHeaderComponent={header && <View style={{ marginBottom: 18 }}>{header}</View>}
      contentContainerStyle={{ padding: 16, paddingTop: top + 16, paddingBottom: 40, width: "100%", maxWidth: 720, alignSelf: "center" }} style={{ flex: 1, backgroundColor: c.bg }} onEndReached={() => void next()} onEndReachedThreshold={0.6} initialNumToRender={5} windowSize={9}
      refreshControl={<RefreshControl refreshing={view.refreshing} onRefresh={() => void view.refresh()} tintColor={c.brand} colors={[c.brand]} progressViewOffset={top} />}
      ListFooterComponent={more ? <ActivityIndicator style={{ margin: 24 }} color={c.brand} /> : undefined}
      ListEmptyComponent={d ? <Empty title="Nothing here yet">{empty}</Empty> : view.error ? <Empty title="That didn't load" action={<Button onPress={() => void view.load()}>Try again</Button>}>{view.error}</Empty> : <ActivityIndicator style={{ margin: 60 }} color={c.brand} />} />
  );
}
const Gap = () => <View style={{ height: 14 }} />;
