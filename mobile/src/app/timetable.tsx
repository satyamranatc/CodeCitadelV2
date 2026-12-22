import type { Timetable } from "@api";
import { View } from "react-native";
import { Card, Empty, Muted, Page, Press, Ready, Section, T, ui, List, Row } from "@/components/ui";
import { useView } from "@/lib/api";
import { learns, useMe } from "@/lib/auth";
import { parts } from "@/lib/format";
import { go, openWeb } from "@/lib/go";
import { colorOf, useColors } from "@/lib/theme";

export default function TimetableScreen() {
  const me = useMe(), staff = !learns(me.role), c = useColors(), view = useView<Timetable>("timetable");
  return <Page view={view}><Ready view={view}>{(t) => {
    const days = t.days.filter((d) => d.items.length);
    return <>
      {days.length ? <View style={{ gap: 18 }}>{t.days.map((d, i) => { const p = parts(d.at); return d.items.length > 0 && <View key={d.day} style={{ flexDirection: "row", gap: 14 }}>
        <View style={{ width: 46, alignItems: "center" }}><T size="small" weight={i ? "regular" : "semi"} color={i ? c.muted : c.brandStrong} maxFontSizeMultiplier={1.1}>{i ? p.weekday : "Today"}</T><View style={{ width: 38, height: 38, borderRadius: 38, marginTop: 3, backgroundColor: i ? undefined : c.brand, alignItems: "center", justifyContent: "center" }}><T size="lead" weight="semi" color={i ? c.ink : c.onBrand} maxFontSizeMultiplier={1.1}>{p.day}</T></View></View>
        <View style={{ flex: 1, gap: 8 }}>{d.items.map((x) => <Press key={x.key} label={`${x.name}, ${x.time}`} onPress={() => go(`/classes/${x.id}`)}><Card pad={false} style={ui.row}><View style={{ width: 5, alignSelf: "stretch", backgroundColor: colorOf(x.id) }} /><View style={{ flex: 1, padding: 14 }}><T weight="semi">{x.name}</T><T size="small">{x.time}</T>{Boolean(x.sub) && <Muted size="small">{x.sub}</Muted>}</View></Card></Press>)}</View>
      </View>; })}</View> : <Empty title={staff ? "Add your batch timings" : "No timings yet"}>{staff ? "Set each class's days and time on the website. Your day then shows up here and on your home screen." : t.classes ? "Your classes show up here once your teacher adds their timings." : "Join a class to see when it meets."}</Empty>}
      {t.without.length > 0 && <Section title="Classes without timings"><List>{t.without.map((k) => <Row key={k.id} title={k.name} sub="Add its timings on the website" onPress={() => void openWeb(`/classes/${k.id}/settings#timings`)} />)}</List></Section>}
    </>;
  }}</Ready></Page>;
}
