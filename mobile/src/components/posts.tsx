import type { FeedPage, Person, Post } from "@api";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Bookmark, CirclePlay, Ellipsis, Heart, MessageCircle, Plus } from "./icons";
import { memo, useRef, useState, type ReactElement, type ReactNode } from "react";
import { ActivityIndicator, FlatList, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { act, call, patch, photoSource, useView } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { ago, first, plural } from "@/lib/format";
import { openLink } from "@/lib/go";
import { blend, colorOf, font, useColors } from "@/lib/theme";
import { Avatar, Badge, Button, confirm, Empty, Link, Muted, Press, Sheet, T, ui, useAct, useToast, Wall } from "./ui";

/** One change to a post, shown in every list that has it. */
export const patchPost = (id: string, f: (p: Post) => Post | null) => patch("community", (v) => {
  const x = v as Partial<FeedPage> & { post?: Post };
  if (x.posts) return { ...x, posts: x.posts.flatMap((p) => (p.id === id ? f(p) ?? [] : p)) };
  return x.post?.id === id ? { ...x, post: f(x.post) ?? x.post } : v;
});
const openPerson = (id: string) => { if (id) router.push(`/community/people/${id}`); };
export function Role({ role }: { role: Person["role"] }) { return role === "student" ? null : <Badge tone="brand">{role === "admin" ? "The Architect" : role === "management" ? "Management" : role === "tester" ? "Tester" : role === "fellowship" ? "Fellowship" : "Educator"}</Badge>; }

/** Makes #tags and web links in what people write pressable. */
export function Rich({ text, size = "body", poster }: { text: string; size?: "body" | "lead"; poster?: boolean }) {
  const c = useColors(), bits = text.split(/((?:^|(?<=\s))#[\p{L}\p{N}_]{2,30}|https?:\/\/[^\s<>"]+)/gu);
  return <T size={size} selectable={!poster} center={poster} weight={poster ? "semi" : undefined} style={poster ? POSTER : undefined}>{bits.map((b, i) => /^https?:/.test(b) ? <T key={i} size={size} color={c.brandStrong} accessibilityRole="link" onPress={() => openLink(b.replace(/[.,;:!?)]+$/, ""))}>{b}</T> : b.startsWith("#") && b.length > 2 ? <T key={i} size={size} weight={poster ? "semi" : "medium"} style={poster ? POSTER : undefined} color={c.brandStrong} accessibilityRole="link" onPress={() => router.navigate({ pathname: "/community", params: { tag: b.slice(1).toLowerCase() } })}>{b}</T> : b)}</T>;
}

const POSTER = { fontSize: 23, lineHeight: 31 } as const;
/** Something short is shown large on a wall in the writer's colour, as on the website. */
const SHORT = 180;

/** The big part of a post. One tap opens it, and two taps like it. */
function Media({ p, onOpen, onLike }: { p: Post; onOpen?: () => void; onLike: () => void }) {
  const c = useColors(), tap = useRef<{ at: number; wait?: ReturnType<typeof setTimeout> }>({ at: 0 }), love = useSharedValue(0);
  const heart = useAnimatedStyle(() => ({ opacity: Math.min(1, love.get() * 1.5), transform: [{ scale: 0.5 + love.get() * 0.6 }, { rotate: "-6deg" }] }));
  const press = () => {
    const now = Date.now(), twice = now - tap.current.at < 280;
    clearTimeout(tap.current.wait);
    tap.current = { at: twice ? 0 : now, wait: twice || !onOpen ? undefined : setTimeout(onOpen, 285) };
    if (twice) { love.set(withSequence(withSpring(1, { duration: 260 }), withDelay(320, withTiming(0, { duration: 220 })))); onLike(); }
  };
  const hue = colorOf(p.author.id);
  const inside = p.image ? <Image source={photoSource(p.image.id)} contentFit="cover" transition={160} cachePolicy="memory" accessibilityLabel={`Photo from ${p.author.name}`} style={{ width: "100%", aspectRatio: Math.max(0.8, p.image.width / p.image.height), backgroundColor: c.sunken }} />
    : p.code ? <View style={{ backgroundColor: "#1e1b4b" }}><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ padding: 18, minWidth: "100%" }}><Text style={{ fontFamily: font.mono, fontSize: 14, lineHeight: 22, color: "#e0e7ff" }} onPress={press}>{p.code}</Text></ScrollView></View>
    : <View style={{ minHeight: 250, paddingHorizontal: 26, paddingVertical: 36, alignItems: "center", justifyContent: "center", backgroundColor: blend(hue, c.surface, 0.11) }}><Wall id={p.id} fill={hue} strong={1.1} /><Rich poster text={p.text} /></View>;
  return <Pressable accessible={Boolean(p.image)} accessibilityLabel={p.image ? `${p.image.video ? "Play the video" : "Photo"} from ${p.author.name}` : undefined} onPress={press}>{inside}{p.image?.video && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]}><CirclePlay size={72} filled color="#ffffff" /></View>}<Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }, heart]}><Heart size={104} filled color="#ffffff" /></Animated.View></Pressable>;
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
  const open = full ? undefined : () => router.push(`/community/${p.id}`), media = Boolean(p.image || p.code) || p.text.length <= SHORT, words = p.text && (p.image || p.code || !media), long = !full && p.text.length > 420;
  return (
    <View style={{ backgroundColor: c.surface, borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.line, marginHorizontal: -16 }}>
      <View style={[ui.row, { paddingLeft: 16, paddingRight: 6, paddingVertical: 8 }]}><Press label={`${p.author.name}'s profile`} onPress={() => openPerson(p.author.id)} style={[ui.row, { gap: 11, flex: 1 }]}><Avatar name={p.author.name} photo={p.author.photo} size={36} /><T weight="semi" numberOfLines={1} style={{ flexShrink: 1 }}>{p.author.name}</T>{p.author.role !== "student" && <View style={{ justifyContent: "center" }}><Role role={p.author.role} /></View>}<Muted size="small">{ago(p.at)}</Muted></Press><Press label="More actions" onPress={() => setMenu(true)} style={ui.icon}><Ellipsis size={20} color={c.ink} /></Press></View>
      {media && <Media p={p} onOpen={p.image?.video ? () => openLink(p.image!.video!.url) : p.image ? () => setBig(true) : open} onLike={() => { if (!p.liked) void toggle("likePost", true); else if (Platform.OS !== "web") void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }} />}
      <View style={{ paddingHorizontal: 16, paddingBottom: 14 }}>
        <View style={[ui.row, { marginHorizontal: -10 }]}>
          <Press label={`${p.liked ? "Unlike" : "Like"}, ${p.likes} likes`} selected={p.liked} onPress={() => void toggle("likePost", !p.liked)} style={ui.icon}><Animated.View style={heart}><Heart size={26} color={p.liked ? c.danger : c.ink} filled={p.liked} /></Animated.View></Press>
          <Press label={`${p.replies} replies`} onPress={open} style={ui.icon}><MessageCircle size={26} color={c.ink} /></Press><View style={{ flex: 1 }} />
          <Press label={p.saved ? "Remove from saved" : "Save"} selected={p.saved} buzz onPress={() => void toggle("savePost", !p.saved)} style={ui.icon}><Bookmark size={25} color={c.ink} filled={p.saved} /></Press>
        </View>
        {p.likes > 0 && <T weight="semi">{plural(p.likes, "like")}</T>}
        {Boolean(words) && <View style={{ marginTop: p.likes ? 2 : 0 }}><Rich text={long ? `${p.text.slice(0, 380).trimEnd()}…` : p.text} />{long && <Link onPress={open!}>Read more</Link>}</View>}
        {!full && <Press role="link" label="Open replies" onPress={open} style={{ paddingTop: 6, alignSelf: "flex-start" }}><Muted>{p.replies > 0 ? `View ${p.replies === 1 ? "1 reply" : `all ${p.replies} replies`}` : "Be the first to reply"}</Muted></Press>}
      </View>
      {p.reports > 0 && me.role !== "student" && <View style={[ui.row, { gap: 10, paddingHorizontal: 16, paddingBottom: 14 }]}><Badge tone="warn">{`Reported by ${p.reports}`}</Badge><Link onPress={() => void run("clearReports", { id: p.id, what: "post" }, () => patchPost(p.id, (x) => ({ ...x, reports: 0 })))}>Keep post</Link></View>}
      <Sheet open={menu} onClose={() => setMenu(false)} title="Post"><Button kind="secondary" onPress={() => { setMenu(false); openPerson(p.author.id); }}>{`See ${p.author.name.split(" ")[0]}'s profile`}</Button>{p.author.id !== me.id && <Button kind="secondary" disabled={p.reported} onPress={() => { setMenu(false); void run("report", { id: p.id, what: "post" }, () => patchPost(p.id, (x) => ({ ...x, reported: true }))); }}>{p.reported ? "You reported this" : "Report to a teacher"}</Button>}{p.canDelete && <Button kind="danger" onPress={() => confirm("Delete this post?", "Its replies and photo go too. This can't be undone.", "Delete", () => { setMenu(false); void run("deletePost", { id: p.id }, () => { onGone?.(); patchPost(p.id, () => null); }); })}>Delete post</Button>}</Sheet>
      {p.image && <Sheet open={big} onClose={() => setBig(false)} title={p.author.name}><Image source={photoSource(p.image.id)} contentFit="contain" accessibilityLabel={`Photo from ${p.author.name}`} style={{ width: "100%", aspectRatio: p.image.width / p.image.height }} /></Sheet>}
    </View>
  );
});
/** A post in a grid, the way profiles and photos are browsed. */
function Tile({ p }: { p: Post }) {
  const c = useColors();
  return <Press label={`Post by ${p.author.name}. ${p.text.slice(0, 60) || (p.image ? "A photo" : "Code")}`} onPress={() => router.push(`/community/${p.id}`)} style={{ flex: 1, aspectRatio: 1, overflow: "hidden", backgroundColor: p.code && !p.image ? "#1e1b4b" : blend(colorOf(p.author.id), c.surface, 0.11) }}>{p.image ? <Image source={photoSource(p.image.id)} contentFit="cover" transition={160} cachePolicy="memory" style={{ width: "100%", height: "100%" }} /> : p.code ? <Text style={{ fontFamily: font.mono, fontSize: 9, lineHeight: 14, color: "#e0e7ff", padding: 9 }}>{p.code.slice(0, 260)}</Text> : <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 8 }}><T size="small" weight="semi" center numberOfLines={5}>{p.text}</T></View>}</Press>;
}
const face = (name: string, photo: string | undefined, ring: string, gap: string) => <View style={{ padding: 2.5, borderRadius: 80, backgroundColor: ring }}><View style={{ padding: 2.5, borderRadius: 80, backgroundColor: gap }}><Avatar name={name} photo={photo} size={58} /></View></View>;
/** People who posted today have a bright ring. Others from the institute follow. */
export function PeopleRow({ today, others }: { today: Person[]; others: Person[] }) {
  const me = useMe(), c = useColors(), seen = new Set([me.id, ...today.map((p) => p.id)]);
  const one = (p: { id: string; name: string; photo?: string }, on: boolean) => <Press key={p.id} label={`${p.name}'s profile`} onPress={() => openPerson(p.id)} style={{ width: 72, alignItems: "center", gap: 5 }}>{face(p.name, p.photo, on ? c.brand : c.line, c.bg)}<T size="small" numberOfLines={1}>{first(p.name)}</T></Press>;
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
    <Press label="Write a post" onPress={() => router.push("/community/new")} style={{ width: 72, alignItems: "center", gap: 5 }}>{face(me.name, me.photo, today.some((p) => p.id === me.id) ? c.brand : c.line, c.bg)}<View style={{ position: "absolute", top: 44, right: 2, width: 25, height: 25, borderRadius: 25, borderWidth: 3, borderColor: c.bg, backgroundColor: c.brand, alignItems: "center", justifyContent: "center" }}><Plus size={13} color={c.onBrand} /></View><T size="small">Your post</T></Press>
    {today.filter((p) => p.id !== me.id).map((p) => one(p, true))}{others.filter((p) => !seen.has(p.id)).map((p) => one(p, false))}
  </ScrollView>;
}
/** Who has posted in the last day, newest first. */
export const recentPeople = (posts: Post[] | undefined, now: number) => [...new Map((posts ?? []).filter((p) => p.author.id && now - +new Date(p.at) < 86_400_000).map((p) => [p.author.id, p.author])).values()];

type Item = { key: string; post?: Post; row?: Post[]; node?: ReactNode };
/** The first card leads, then one more after every two posts, as on the website's home. */
function arrange(posts: Post[], cards: { key: string; node: ReactNode }[], grid?: boolean): Item[] {
  if (grid) return Array.from({ length: Math.ceil(posts.length / 3) }, (_, i) => ({ key: posts[i * 3]!.id, row: posts.slice(i * 3, i * 3 + 3) }));
  const rest = [...cards], out: Item[] = rest.length ? [rest.shift()!] : [];
  posts.forEach((post, i) => { out.push({ key: post.id, post }); if (i % 2 && rest.length) out.push(rest.shift()!); });
  return [...out, ...rest];
}

export function Feed({ path, header, empty, top = 0, cards = [], grid, off, onRefresh }: { path: string; header?: ReactElement; empty: string; top?: number; cards?: { key: string; node: ReactNode }[]; grid?: boolean; /** Shows the cards alone, while an exam keeps the community shut. */ off?: boolean; onRefresh?: () => void }) {
  const c = useColors(), view = useView<FeedPage>(off ? null : path, 0, 120_000), [more, setMore] = useState(false), toast = useToast(), d = view.data;
  const next = async () => {
    if (!d?.next || more) return;
    setMore(true);
    try { const page = await call<FeedPage>(`/api/app/view/${path}${path.includes("?") ? "&" : "?"}before=${encodeURIComponent(d.next)}`); view.set((old) => { const seen = new Set(old.posts.map((p) => p.id)); return { posts: [...old.posts, ...page.posts.filter((p) => !seen.has(p.id))], next: page.next }; }); }
    catch (e) { toast((e as Error).message, true); }
    setMore(false);
  };
  return (
    <FlatList data={arrange(d?.posts ?? [], cards, grid)} keyExtractor={(x) => x.key} renderItem={({ item: x }) => x.post ? <PostCard p={x.post} /> : x.row ? <View style={{ flexDirection: "row", gap: 2, marginHorizontal: -16 }}>{x.row.map((p) => <Tile key={p.id} p={p} />)}{Array.from({ length: 3 - x.row.length }, (_, i) => <View key={i} style={{ flex: 1 }} />)}</View> : <>{x.node}</>} keyboardShouldPersistTaps="handled" ItemSeparatorComponent={grid ? Hair : Gap} ListHeaderComponent={header && <View style={{ marginBottom: 18 }}>{header}</View>}
      contentContainerStyle={{ padding: 16, paddingTop: top + 16, paddingBottom: 40, width: "100%", maxWidth: 720, alignSelf: "center" }} style={{ flex: 1, backgroundColor: c.bg }} onEndReached={() => void next()} onEndReachedThreshold={0.6} initialNumToRender={5} windowSize={9}
      refreshControl={<RefreshControl refreshing={view.refreshing} onRefresh={() => { onRefresh?.(); void view.refresh(); }} tintColor={c.brand} colors={[c.brand]} progressViewOffset={top} />}
      ListFooterComponent={more ? <ActivityIndicator style={{ margin: 24 }} color={c.brand} /> : undefined}
      ListEmptyComponent={off ? undefined : d ? <Empty title="Nothing here yet">{empty}</Empty> : view.error ? <Empty title="That didn't load" action={<Button onPress={() => void view.load()}>Try again</Button>}>{view.error}</Empty> : <ActivityIndicator style={{ margin: 60 }} color={c.brand} />} />
  );
}
const Gap = () => <View style={{ height: 12 }} />, Hair = () => <View style={{ height: 2 }} />;
