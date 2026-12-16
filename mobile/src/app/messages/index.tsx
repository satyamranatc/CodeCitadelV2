import type { ChatRow, Chats, Person } from "@api";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { Role } from "@/components/posts";
import { Avatar, Badge, Empty, Field, List, Muted, Page, Press, Ready, Section, T, ui } from "@/components/ui";
import { act, useView } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { ago } from "@/lib/format";
import { useColors } from "@/lib/theme";

const open = (id: string) => router.push(`/messages/${id}` as never);
function Line({ r }: { r: ChatRow }) {
  const c = useColors(), fresh = r.unread > 0;
  return <Press label={`${r.person.name}${fresh ? `, ${r.unread} new` : ""}. ${r.last}`} onPress={() => open(r.person.id)} style={[ui.row, { gap: 14, padding: 14, minHeight: 74 }]}><Avatar name={r.person.name} photo={r.person.photo} size={50} /><View style={{ flex: 1, gap: 2 }}><View style={[ui.row, { gap: 8 }]}><T weight="semi" numberOfLines={1} style={{ flexShrink: 1 }}>{r.person.name}</T><Role role={r.person.role} />{r.isNew && <Badge tone="warn">Request</Badge>}</View><T size="small" numberOfLines={1} weight={fresh ? "semi" : "regular"} color={fresh ? c.ink : c.muted}>{r.mine ? "You: " : ""}{r.last}</T></View><View style={{ alignItems: "flex-end", gap: 5 }}><Muted size="small">{ago(r.at)}</Muted>{fresh && <View style={{ minWidth: 22, height: 22, borderRadius: 22, paddingHorizontal: 6, backgroundColor: c.brand, alignItems: "center", justifyContent: "center" }}><T size="small" weight="semi" color={c.onBrand} allowFontScaling={false}>{Math.min(99, r.unread)}</T></View>}</View></Press>;
}
export default function Messages() {
  const view = useView<Chats>("messages", 15_000), me = useMe(), [words, setWords] = useState(""), [found, setFound] = useState<{ words: string; people: Person[]; error?: string } | null>(null), ask = words.trim();
  useEffect(() => {
    if (ask.length < 2) return;
    let on = true; const t = setTimeout(() => { void act<Person[]>("searchPeople", { words: ask }).then((r) => { if (on) setFound(r.ok ? { words: ask, people: r.data ?? [] } : { words: ask, people: [], error: r.message }); }).catch((e: Error) => { if (on) setFound({ words: ask, people: [], error: e.message }); }); }, 300);
    return () => { on = false; clearTimeout(t); };
  }, [ask]);
  return <Page view={view}><Ready view={view}>{(d) => d.shut ? <Empty title="Messages are closed">{d.shut === "exam" ? "They open again as soon as you submit your exam." : "A teacher removed you from the community. Talk to them about it."}</Empty> : <>
    <Field label="Find someone" value={words} onChangeText={setWords} placeholder="Type a name" autoCorrect={false} returnKeyType="search" />
    {ask.length >= 2 ? (found?.words === ask ? found.people.length ? <List>{found.people.map((p) => <Press key={p.id} label={p.name} onPress={() => open(p.id)} style={[ui.row, { gap: 14, padding: 14 }]}><Avatar name={p.name} photo={p.photo} /><T weight="medium" style={{ flexShrink: 1 }}>{p.name}</T><Role role={p.role} /></Press>)}</List> : <Muted center>{found.error ?? `Nobody called “${ask}” is here.`}</Muted> : <Muted center>Looking…</Muted>) : <>
      {d.aethria && <Press label="Talk to Aethria" onPress={() => open(d.aethria!.id)}><AethriaCard p={d.aethria} /></Press>}
      {d.rows.length ? <Section title="Chats"><List>{d.rows.map((r) => <Line key={r.person.id} r={r} />)}</List></Section> : <Empty title="No messages yet">{me.role === "student" ? "Find a teacher above, or a classmate you both follow." : "Find a student or a teacher above to write to them."}</Empty>}</>}
  </>}</Ready></Page>;
}
function AethriaCard({ p }: { p: Person }) {
  const c = useColors();
  return <View style={[ui.row, { gap: 14, padding: 16, borderRadius: 20, backgroundColor: c.brandSoft }]}><Avatar name={p.name} photo={p.photo} size={52} /><View style={{ flex: 1 }}><T weight="semi">Talk to Aethria</T><Muted size="small">An AI friend for studies, code and bad days.</Muted></View></View>;
}
