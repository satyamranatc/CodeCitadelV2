import type { GraphPlan, Piece } from "@api";
import { Image } from "expo-image";
import { useState, type ReactNode } from "react";
import { ScrollView, View } from "react-native";
import Svg, { G, Path, Rect, Text as SvgText } from "react-native-svg";
import { photoSource } from "@/lib/api";
import { font, useColors } from "@/lib/theme";
import { Art } from "./art";
import { Bookmark, ChevronDown } from "./icons";
import { Card, Code, Muted, Press, T, ui } from "./ui";

/** `code`, **strong** and *emphasis*, as on the website. */
function Words({ text, color, center }: { text: string; color?: string; center?: boolean }) {
  const c = useColors();
  return <T size="lead" selectable color={color} center={center}>{text.split(/(`[^`]+`|\*\*.+?\*\*|\*[^*\s][^*]*\*)/g).map((p, i) => p.startsWith("`") && p.length > 2 ? <T key={i} size="lead" style={{ fontFamily: font.mono, fontSize: 15, backgroundColor: c.sunken }} color={c.brandStrong}>{p.slice(1, -1)}</T> : p.startsWith("**") && p.length > 4 ? <T key={i} size="lead" weight="semi" color={color}>{p.slice(2, -2)}</T> : p.startsWith("*") && p.length > 2 ? <T key={i} size="lead" color={color} style={ui.quote}>{p.slice(1, -1)}</T> : p)}</T>;
}
function Diagram({ plan: g }: { plan: GraphPlan }) {
  const c = useColors(), look = { first: [c.brand, c.brand, c.onBrand], middle: [c.brandSoft, c.brandPale, c.ink], last: [c.goldSoft, c.goldMark, c.ink] } as const;
  return <View accessible accessibilityRole="image" accessibilityLabel={g.says} style={{ width: "100%", maxWidth: 460, alignSelf: "center", aspectRatio: 360 / g.high }}><Svg width="100%" height="100%" viewBox={`0 0 360 ${g.high}`}>
    {g.arrows.map((a, i) => { const s = a.back ? c.goldMark : c.brand; return <G key={i} fill="none" stroke={s} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><Path d={a.d} strokeDasharray={a.back ? "5 4" : undefined} /><Path d={a.tip} /></G>; })}
    {g.boxes.map((b, i) => { const [fill, edge, ink] = look[b.kind] ?? look.middle; return <G key={i}><Rect x={b.x} y={b.y} width={b.w} height={b.h} rx={12} fill={fill} stroke={edge} strokeWidth={1.2} />{b.lines.map((l, k) => <SvgText key={k} x={l.x} y={l.y} textAnchor="middle" fontSize={12.5} fontFamily={font.semi} fill={ink}>{l.text}</SvgText>)}</G>; })}
    {g.labels.map((l, i) => <G key={i}><Rect x={l.x - l.w / 2} y={l.y - 9} width={l.w} height={18} rx={9} fill={c.surface} /><SvgText x={l.x} y={l.y + 3.8} textAnchor="middle" fontSize={11} fontFamily={font.regular} fill={c.muted}>{l.text}</SvgText></G>)}
  </Svg></View>;
}
function Ask({ q, children }: { q: string; children: ReactNode }) {
  const c = useColors(), [open, setOpen] = useState(false);
  return <View style={{ borderWidth: 2, borderColor: open ? c.brandPale : c.line, borderRadius: 18, backgroundColor: c.surface }}><Press label={`${q}. ${open ? "Hide" : "Show"} the answer`} onPress={() => setOpen(!open)} style={[ui.row, { gap: 12, padding: 16 }]}><View style={{ flex: 1, gap: 4 }}><T weight="semi" color={c.brandStrong}>Think first, then open</T><Words text={q} /></View><View style={{ transform: [{ rotate: open ? "180deg" : "0deg" }] }}><ChevronDown size={22} color={c.brandStrong} /></View></Press>{open && <View style={{ borderTopWidth: 1, borderColor: c.line, padding: 16, gap: 12 }}>{children}</View>}</View>;
}
function One({ b, art, n }: { b: Piece; art: string; n: number }) {
  const c = useColors();
  switch (b.t) {
    case "h2": return <View style={[ui.row, { gap: 12, alignItems: "flex-start", paddingTop: n > 1 ? 18 : 0 }]}><View style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: c.brand, alignItems: "center", justifyContent: "center" }}><T weight="semi" color={c.onBrand} allowFontScaling={false}>{n}</T></View><T size="h2" accessibilityRole="header" style={{ flex: 1, fontSize: 23, lineHeight: 30, paddingTop: 2 }}>{b.text}</T></View>;
    case "h3": return <T size="h3" accessibilityRole="header" style={{ paddingTop: 8 }}>{b.text}</T>;
    case "p": return <Words text={b.text} />;
    case "ul": case "ol": return <View style={{ gap: 8 }}>{b.items.map((x, i) => <View key={i} style={{ flexDirection: "row", gap: 10 }}>{b.t === "ol" ? <T size="lead" weight="semi" color={c.brandStrong} style={{ minWidth: 20 }}>{i + 1}.</T> : <View style={{ width: 7, height: 7, borderRadius: 7, backgroundColor: c.brand, marginTop: 10, marginLeft: 3 }} />}<View style={{ flex: 1 }}><Words text={x} /></View></View>)}</View>;
    case "table": return <Card pad={false}><ScrollView horizontal contentContainerStyle={{ minWidth: "100%" }}><View style={{ flex: 1 }}>{[b.head, ...b.rows].map((r, i) => <View key={i} style={{ flexDirection: "row", backgroundColor: i ? undefined : c.brandSoft, borderTopWidth: i ? 1 : 0, borderColor: c.line }}>{r.map((x, j) => <View key={j} style={{ flex: 1, minWidth: 130, padding: 12 }}>{i ? <Words text={x} /> : <T weight="semi" color={c.brandStrong}>{x}</T>}</View>)}</View>)}</View></ScrollView></Card>;
    case "code": return <Code>{b.text}</Code>;
    case "note": {
      const inside = b.blocks.map((x, i) => <One key={i} b={x} art={art} n={0} />);
      if (b.kind === "class") return <View style={{ flexDirection: "row", gap: 10, alignItems: "flex-start" }}><Art name={art} size={58} /><View style={{ flex: 1, gap: 8, padding: 16, borderRadius: 20, borderTopLeftRadius: 6, borderWidth: 1.5, borderColor: c.brandPale, backgroundColor: c.brandSoft }}><T weight="bold" size="lead" color={c.brandStrong}>Picture this</T>{inside}</View></View>;
      if (b.kind === "remember") return <View style={{ gap: 8, padding: 18, borderRadius: 6, backgroundColor: c.goldSoft, transform: [{ rotate: "-0.6deg" }] }}><View style={[ui.row, { gap: 8 }]}><Bookmark size={18} filled color={c.gold} /><T weight="bold" size="lead" color={c.gold}>Stick this on your wall</T></View>{inside}</View>;
      return <View style={{ gap: 8, padding: 18, borderRadius: 20, borderWidth: 2, borderStyle: "dashed", borderColor: c.danger, backgroundColor: c.dangerSoft }}><T weight="bold" size="lead" color={c.danger}>Careful, everyone trips here once</T>{inside}</View>;
    }
    case "ask": return <Ask q={b.q}>{b.blocks.map((x, i) => <One key={i} b={x} art={art} n={0} />)}</Ask>;
    case "graph": return <View style={{ gap: 8 }}><Card style={{ padding: 14 }}><Diagram plan={b.plan} /></Card>{Boolean(b.caption) && <Muted center>{b.caption}</Muted>}</View>;
    case "pic": return <Picture id={b.id} caption={b.caption} />;
    default: return null;
  }
}
function Picture({ id, caption }: { id: string; caption: string }) {
  const c = useColors(), [shape, setShape] = useState(1.6);
  return <View style={{ gap: 8 }}><Image source={photoSource(id)} contentFit="contain" cachePolicy="memory" accessibilityLabel={caption || "A picture from the notes"} onLoad={(e) => { if (e.source.height) setShape(e.source.width / e.source.height); }} style={{ width: "100%", aspectRatio: shape, borderRadius: 18, borderWidth: 1, borderColor: c.line, backgroundColor: "#fff" }} />{Boolean(caption) && <Muted center>{caption}</Muted>}</View>;
}
/** A lesson's notes. Main headings are numbered in order. */
export function Pieces({ list, art }: { list: Piece[]; art: string }) {
  const heads = list.filter((b) => b.t === "h2");
  return <View style={{ gap: 18 }}>{list.map((b, i) => <One key={i} b={b} art={art} n={b.t === "h2" ? heads.indexOf(b) + 1 : 0} />)}</View>;
}
