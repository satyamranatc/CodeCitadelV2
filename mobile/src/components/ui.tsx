import type { Tone } from "@api";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { ChevronRight, X } from "./icons";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle } from "react-native";
import Animated, { FadeIn, FadeInDown, FadeOutUp, useAnimatedStyle, useAnimatedProps, useSharedValue, withDelay, withTiming, Easing } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";
import { act } from "@/lib/api";
import { initials, parts } from "@/lib/format";
import { colorOf, font, seedOf, tintOf, useColors } from "@/lib/theme";

/* ---- Words ---- */
const SIZES = { small: [14, 20], body: [16, 24], lead: [18, 26], h3: [17, 23], h2: [20, 26], h1: [28, 34], big: [32, 38] } as const;
export function T({ size = "body", weight, color, style, center, ...p }: TextProps & { size?: keyof typeof SIZES; weight?: keyof typeof font; color?: string; center?: boolean }) {
  const c = useColors(), [fontSize, lineHeight] = SIZES[size], heading = size[0] === "h" || size === "big";
  return <Text maxFontSizeMultiplier={1.6} {...p} style={[{ fontFamily: font[weight ?? (heading ? "semi" : "regular")], fontSize, lineHeight, color: color ?? c.ink, textAlign: center ? "center" : undefined }, style]} />;
}
export const Muted = (p: Parameters<typeof T>[0]) => { const c = useColors(); return <T color={c.muted} {...p} />; };
export function Code({ children }: { children: string }) {
  const c = useColors();
  return <ScrollView horizontal style={{ backgroundColor: c.sunken, borderRadius: 10 }} contentContainerStyle={{ padding: 14 }}><Text selectable style={{ fontFamily: font.mono, fontSize: 14, lineHeight: 22, color: c.ink }}>{children}</Text></ScrollView>;
}

/* ---- Touch ---- */
const AP = Animated.createAnimatedComponent(Pressable);
/** Everything you can press gives a little under the finger. */
export function Press({ children, onPress, style, label, disabled, role = "button", selected, buzz }: { children: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; label?: string; disabled?: boolean; role?: "button" | "link" | "radio" | "tab" | "checkbox"; selected?: boolean; buzz?: boolean }) {
  const s = useSharedValue(1), a = useAnimatedStyle(() => ({ transform: [{ scale: s.get() }] }));
  return (
    <AP accessibilityRole={role} accessibilityLabel={label} accessibilityState={{ disabled, ...(role === "checkbox" || role === "radio" ? { checked: selected } : { selected }) }} disabled={disabled || !onPress} hitSlop={6}
      onPressIn={() => { s.set(withTiming(0.97, { duration: 90 })); }} onPressOut={() => { s.set(withTiming(1, { duration: 160 })); }}
      onPress={() => { if (buzz && Platform.OS !== "web") void Haptics.selectionAsync(); onPress?.(); }} style={[style, a]}>{children}</AP>
  );
}
type Kind = "primary" | "secondary" | "quiet" | "danger" | "light";
export function Button({ children, onPress, kind = "primary", busy, disabled, small, icon, style }: { children: string; onPress: () => void; kind?: Kind; busy?: boolean; disabled?: boolean; small?: boolean; icon?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  const look = { primary: [c.brand, c.onBrand, c.brand], secondary: [c.surface, c.ink, c.lineStrong], quiet: ["transparent", c.brandStrong, "transparent"], danger: [c.surface, c.danger, c.danger], light: ["#ffffff", "#1e1b4b", "#ffffff"] }[kind] as [string, string, string];
  return (
    <Press onPress={onPress} disabled={disabled || busy} label={children} style={[{ minHeight: small ? 38 : 48, paddingHorizontal: small ? 14 : 20, borderRadius: 12, borderWidth: 1, borderColor: look[2], backgroundColor: look[0], flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, opacity: disabled && !busy ? 0.5 : 1 }, style]}>
      {busy ? <ActivityIndicator size="small" color={look[1]} /> : icon}<T weight="semi" size={small ? "small" : "body"} color={look[1]}>{children}</T>
    </Press>
  );
}

/* ---- Surfaces ---- */
export function Card({ children, style, pad = true }: { children: ReactNode; style?: StyleProp<ViewStyle>; pad?: boolean }) {
  const c = useColors();
  return <View style={[{ backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, borderRadius: 18, overflow: "hidden" }, pad && { padding: 18 }, style]}>{children}</View>;
}
export function List({ children }: { children: ReactNode[] }) {
  const c = useColors();
  return <Card pad={false}>{children.filter(Boolean).map((x, i) => <View key={i} style={i ? { borderTopWidth: 1, borderColor: c.line } : undefined}>{x}</View>)}</Card>;
}
export function Row({ lead, title, sub, end, onPress, chevron = true }: { lead?: ReactNode; title: string; sub?: string; end?: ReactNode; onPress?: () => void; chevron?: boolean }) {
  const c = useColors();
  const inside = <View style={[ui.row, { gap: 14, padding: 14, minHeight: 64 }]}>{lead}<View style={{ flex: 1 }}><T weight="medium">{title}</T>{Boolean(sub) && <Muted size="small">{sub}</Muted>}</View>{end ? <View>{end}</View> : null}{onPress && chevron && <ChevronRight size={18} color={c.lineStrong} />}</View>;
  return onPress ? <Press onPress={onPress} label={[title, sub].filter(Boolean).join(", ")}>{inside}</Press> : inside;
}
export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return <View style={{ gap: 12 }}><View style={[ui.row, { justifyContent: "space-between", minHeight: 30 }]}><T size="h2" accessibilityRole="header" style={{ flex: 1 }}>{title}</T>{action}</View>{children}</View>;
}
export function Link({ children, onPress }: { children: string; onPress: () => void }) { const c = useColors(); return <Press role="link" onPress={onPress} label={children} style={{ paddingVertical: 4 }}><T weight="medium" color={c.brandStrong}>{children}</T></Press>; }
export function Badge({ children, tone = "neutral" }: { children: string; tone?: Tone }) {
  const c = useColors(), [bg, fg] = { brand: [c.brandSoft, c.brandStrong], warn: [c.warnSoft, c.warn], danger: [c.dangerSoft, c.danger], neutral: [c.sunken, c.muted] }[tone] as [string, string];
  return <View style={{ backgroundColor: bg, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 3, alignSelf: "flex-start" }}><T size="small" weight="medium" color={fg}>{children}</T></View>;
}
/** The person's Google photo, or their first letters when there is none or it doesn't load. */
export function Avatar({ name, photo, size = 44 }: { name: string; photo?: string; size?: number }) {
  const t = tintOf(name, useColors());
  return <View accessibilityElementsHidden importantForAccessibility="no" style={{ width: size, height: size, borderRadius: size, backgroundColor: t.bg, alignItems: "center", justifyContent: "center" }}><Text allowFontScaling={false} style={{ fontFamily: font.semi, fontSize: size * 0.36, color: t.fg }}>{initials(name)}</Text>{photo ? <Image source={photo} recyclingKey={photo} cachePolicy="memory-disk" transition={120} contentFit="cover" style={[StyleSheet.absoluteFill, { borderRadius: size }]} /> : null}</View>;
}
export function DateTile({ at, strong, icon }: { at: string | null; strong?: boolean; icon?: ReactNode }) {
  const c = useColors(), fg = strong ? c.onBrand : c.ink, p = at ? parts(at) : null;
  return <View style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: strong ? c.brand : c.sunken, alignItems: "center", justifyContent: "center" }}>{p ? <><Text allowFontScaling={false} style={{ fontFamily: font.semi, fontSize: 18, lineHeight: 21, color: fg }}>{p.day}</Text><Text allowFontScaling={false} style={{ fontFamily: font.regular, fontSize: 12, lineHeight: 14, color: strong ? c.onBrand : c.muted }}>{p.month}</Text></> : icon}</View>;
}
const SLOW = { duration: 700, easing: Easing.out(Easing.cubic) }, pct = (v: number) => Math.max(0, Math.min(100, v));
export function Meter({ value }: { value: number }) {
  const c = useColors(), v = useSharedValue(0), a = useAnimatedStyle(() => ({ width: `${v.get()}%` }));
  useEffect(() => { v.set(withTiming(pct(value), SLOW)); }, [v, value]);
  return <View style={{ height: 8, borderRadius: 8, backgroundColor: c.line, overflow: "hidden" }}><Animated.View style={[{ height: 8, borderRadius: 8, backgroundColor: c.brand }, a]} /></View>;
}
const ArcPath = Animated.createAnimatedComponent(Circle);
export function Ring({ value, size = 48, label }: { value: number; size?: number; label?: string }) {
  const c = useColors(), w = size > 60 ? 8 : 5, r = (size - w) / 2, len = 2 * Math.PI * r, v = useSharedValue(0), arc = useAnimatedProps(() => ({ strokeDashoffset: len * (1 - v.get() / 100) }));
  useEffect(() => { v.set(withDelay(120, withTiming(pct(value), SLOW))); }, [v, value]);
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }} accessible accessibilityLabel={label ?? `${Math.round(value)} percent`}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}><Circle cx={size / 2} cy={size / 2} r={r} stroke={c.line} strokeWidth={w} fill="none" />{value > 0 && <ArcPath animatedProps={arc} cx={size / 2} cy={size / 2} r={r} stroke={c.brand} strokeWidth={w} fill="none" strokeLinecap="round" strokeDasharray={`${len}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />}</Svg>
      <Text allowFontScaling={false} style={{ fontFamily: font.semi, fontSize: size > 60 ? size * 0.22 : 13, color: c.ink }}>{label ?? `${Math.round(value)}%`}</Text>
    </View>
  );
}
/** The citadel wall from the website, different for every class. */
export function Wall({ id, fill = "#fff", strong = 1 }: { id: string; fill?: string; strong?: number }) {
  const seed = seedOf(id);
  return <Svg width="100%" height="100%" viewBox="0 0 180 100" preserveAspectRatio="xMaxYMax meet" style={StyleSheet.absoluteFill}>{Array.from({ length: 9 }, (_, i) => { const y = 88 - i * 7 - ((seed >> (i * 3)) & 7) * 3, x = i * 20; return <Path key={i} d={`M${x} 130V${y}h6v5h8v-5h6V130z`} fill={fill} fillOpacity={(0.05 + i * 0.012) * strong} />; })}</Svg>;
}
export function Cover({ id, children, style }: { id: string; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ backgroundColor: id === "brand" ? "#4338ca" : colorOf(id), borderRadius: 22, overflow: "hidden", padding: 22 }, style]}><Wall id={id} />{children}</View>;
}
const WORD = "M12.4 0.62Q6.94 0.62 4.24 -1.96Q1.56 -4.52 1.56 -9.22V-10.38Q1.56 -14.96 4.24 -17.52Q6.94 -20.08 12.36 -20.08Q13.86 -20.08 15.18 -19.86Q16.48 -19.64 17.56 -19.26Q18.64 -18.9 19.44 -18.48L19.98 -13.56Q18.7 -14.26 17.1 -14.74Q15.5 -15.22 13.46 -15.22Q10.44 -15.22 9.02 -13.96Q7.6 -12.7 7.6 -10.34V-9.32Q7.6 -6.92 9.1 -5.62Q10.58 -4.32 13.62 -4.32Q15.62 -4.32 17.2 -4.78Q18.78 -5.24 20.18 -5.94L19.66 -1.02Q18.4 -0.34 16.54 0.14Q14.7 0.62 12.4 0.62ZM33.7 0.64Q28.26 0.64 25.4 -1.86Q22.56 -4.36 22.56 -8.98V-10.42Q22.56 -15.04 25.4 -17.56Q28.26 -20.08 33.7 -20.08Q39.16 -20.08 42.02 -17.56Q44.86 -15.04 44.86 -10.42V-8.98Q44.86 -4.36 42.02 -1.86Q39.16 0.64 33.7 0.64ZM33.7 -4.06Q36.18 -4.06 37.5 -5.3Q38.84 -6.54 38.84 -8.88V-10.52Q38.84 -12.88 37.52 -14.14Q36.18 -15.38 33.7 -15.38Q31.24 -15.38 29.92 -14.14Q28.58 -12.88 28.58 -10.52V-8.88Q28.58 -6.54 29.92 -5.3Q31.24 -4.06 33.7 -4.06ZM56.22 0.54Q52.1 0.54 49.84 -1.86Q47.56 -4.28 47.56 -8.98V-10.34Q47.56 -15.08 49.86 -17.52Q52.16 -19.96 56.38 -19.96Q58.56 -19.96 60.06 -19.32Q61.58 -18.7 62.5 -17.54Q63.42 -16.38 63.78 -14.78H65.54L63.98 -10.54Q63.92 -12.04 63.26 -13.08Q62.6 -14.12 61.42 -14.66Q60.24 -15.18 58.58 -15.18Q56.22 -15.18 54.92 -14.02Q53.6 -12.84 53.6 -10.56V-9Q53.6 -6.74 54.9 -5.56Q56.18 -4.38 58.56 -4.38Q59.96 -4.38 61.08 -4.84Q62.2 -5.3 62.98 -6.1Q63.76 -6.88 64.12 -7.9L65.68 -4.62H63.84Q63.52 -3.2 62.62 -2.02Q61.72 -0.84 60.14 -0.16Q58.58 0.54 56.22 0.54ZM63.88 0 64.08 -5.32 63.98 -6.52V-13.24L64 -14.14L63.9 -19.76V-26.36H69.86V0ZM85.1 0.62Q79.18 0.62 76.3 -1.88Q73.42 -4.4 73.42 -9.1V-10.34Q73.42 -15 76.16 -17.54Q78.92 -20.08 84.1 -20.08Q87.62 -20.08 89.96 -18.96Q92.32 -17.86 93.5 -15.82Q94.68 -13.78 94.68 -11V-10.6Q94.68 -9.9 94.62 -9.18Q94.56 -8.46 94.44 -7.9H88.96Q89.06 -8.78 89.08 -9.68Q89.12 -10.6 89.12 -11.3Q89.12 -12.7 88.58 -13.68Q88.02 -14.66 86.92 -15.18Q85.8 -15.7 84.1 -15.7Q81.58 -15.7 80.36 -14.52Q79.14 -13.32 79.14 -11.22V-10.08L79.16 -9.54V-8.36Q79.16 -7.5 79.46 -6.72Q79.76 -5.94 80.52 -5.32Q81.28 -4.7 82.64 -4.34Q84 -4 86.14 -4Q88.34 -4 90.4 -4.44Q92.44 -4.88 94.34 -5.66L93.78 -1.2Q92.16 -0.34 89.98 0.14Q87.8 0.62 85.1 0.62ZM76.32 -7.9V-11.58H93.28V-7.9ZM108.1 0.62Q102.64 0.62 99.94 -1.96Q97.26 -4.52 97.26 -9.22V-10.38Q97.26 -14.96 99.94 -17.52Q102.64 -20.08 108.06 -20.08Q109.56 -20.08 110.88 -19.86Q112.18 -19.64 113.26 -19.26Q114.34 -18.9 115.14 -18.48L115.68 -13.56Q114.4 -14.26 112.8 -14.74Q111.2 -15.22 109.16 -15.22Q106.14 -15.22 104.72 -13.96Q103.3 -12.7 103.3 -10.34V-9.32Q103.3 -6.92 104.8 -5.62Q106.28 -4.32 109.32 -4.32Q111.32 -4.32 112.9 -4.78Q114.48 -5.24 115.88 -5.94L115.36 -1.02Q114.1 -0.34 112.24 0.14Q110.4 0.62 108.1 0.62ZM119.2 0V-19.4H125.18V0ZM138.62 0.5Q135.6 0.5 133.84 -0.38Q132.08 -1.24 131.32 -2.98Q130.58 -4.72 130.58 -7.28V-16.8H136.52V-8.06Q136.52 -6.24 137.38 -5.38Q138.22 -4.54 140.52 -4.54Q141.8 -4.54 143.1 -4.82Q144.38 -5.1 145.4 -5.56L144.84 -0.68Q143.64 -0.12 142.06 0.18Q140.46 0.5 138.62 0.5ZM127.36 -14.62V-19.26H145.28L144.7 -14.62ZM130.68 -18.8 130.66 -24.18 136.58 -24.68 136.38 -18.8ZM161.82 0 162.02 -5.18 161.92 -5.84V-10.98L161.9 -11.84Q161.9 -13.64 160.64 -14.52Q159.4 -15.42 156.64 -15.42Q154.2 -15.42 152.1 -14.84Q149.98 -14.26 148.14 -13.52L148.7 -18.08Q149.78 -18.58 151.14 -19.02Q152.5 -19.46 154.12 -19.72Q155.76 -20 157.66 -20Q160.6 -20 162.56 -19.34Q164.52 -18.68 165.66 -17.5Q166.78 -16.32 167.28 -14.74Q167.76 -13.18 167.76 -11.34V0ZM154.1 0.54Q150.7 0.54 148.88 -0.96Q147.08 -2.44 147.08 -5.16V-5.52Q147.08 -8.6 149.22 -9.96Q151.38 -11.34 155.72 -11.76L162.38 -12.4L162.58 -8.92L156.34 -8.26Q154.44 -8.06 153.68 -7.58Q152.92 -7.08 152.92 -6.06V-5.94Q152.92 -4.98 153.68 -4.44Q154.44 -3.9 156.08 -3.9Q157.72 -3.9 158.92 -4.36Q160.12 -4.8 160.9 -5.56Q161.66 -6.3 162 -7.18L162.94 -4.5H161.8Q161.44 -3.1 160.58 -1.96Q159.72 -0.82 158.16 -0.14Q156.6 0.54 154.1 0.54ZM179.7 0.54Q175.58 0.54 173.32 -1.86Q171.04 -4.28 171.04 -8.98V-10.34Q171.04 -15.08 173.34 -17.52Q175.64 -19.96 179.86 -19.96Q182.04 -19.96 183.54 -19.32Q185.06 -18.7 185.98 -17.54Q186.9 -16.38 187.26 -14.78H189.02L187.46 -10.54Q187.4 -12.04 186.74 -13.08Q186.08 -14.12 184.9 -14.66Q183.72 -15.18 182.06 -15.18Q179.7 -15.18 178.4 -14.02Q177.08 -12.84 177.08 -10.56V-9Q177.08 -6.74 178.38 -5.56Q179.66 -4.38 182.04 -4.38Q183.44 -4.38 184.56 -4.84Q185.68 -5.3 186.46 -6.1Q187.24 -6.88 187.6 -7.9L189.16 -4.62H187.32Q187 -3.2 186.1 -2.02Q185.2 -0.84 183.62 -0.16Q182.06 0.54 179.7 0.54ZM187.36 0 187.56 -5.32 187.46 -6.52V-13.24L187.48 -14.14L187.38 -19.76V-26.36H193.34V0ZM208.58 0.62Q202.66 0.62 199.78 -1.88Q196.9 -4.4 196.9 -9.1V-10.34Q196.9 -15 199.64 -17.54Q202.4 -20.08 207.58 -20.08Q211.1 -20.08 213.44 -18.96Q215.8 -17.86 216.98 -15.82Q218.16 -13.78 218.16 -11V-10.6Q218.16 -9.9 218.1 -9.18Q218.04 -8.46 217.92 -7.9H212.44Q212.54 -8.78 212.56 -9.68Q212.6 -10.6 212.6 -11.3Q212.6 -12.7 212.06 -13.68Q211.5 -14.66 210.4 -15.18Q209.28 -15.7 207.58 -15.7Q205.06 -15.7 203.84 -14.52Q202.62 -13.32 202.62 -11.22V-10.08L202.64 -9.54V-8.36Q202.64 -7.5 202.94 -6.72Q203.24 -5.94 204 -5.32Q204.76 -4.7 206.12 -4.34Q207.48 -4 209.62 -4Q211.82 -4 213.88 -4.44Q215.92 -4.88 217.82 -5.66L217.26 -1.2Q215.64 -0.34 213.46 0.14Q211.28 0.62 208.58 0.62ZM199.8 -7.9V-11.58H216.76V-7.9ZM221.68 0V-26.36H227.68V0Z";
/** The name as it is drawn on the website. */
export function Wordmark({ height = 22, color, dot }: { height?: number; color?: string; dot?: string }) {
  const c = useColors();
  return <View accessible accessibilityLabel="CodeCitadel"><Svg width={(height * 226.13) / 28.22} height={height} viewBox="1.56 -27.70 226.13 28.22"><Path d={WORD} fill={color ?? c.ink} /><Path d="M119.02 -27.7h6.34v6.34h-6.34z" fill={dot ?? c.brand} /></Svg></View>;
}

/* ---- Pages ---- */
export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  const c = useColors();
  return <Card style={{ alignItems: "center", paddingVertical: 36, gap: 8 }}><Svg width={118} height={46} viewBox="0 0 118 46">{[12, 16, 22, 28, 34, 46].map((h, i) => <Path key={i} d={`M${i * 20} 46V${46 - h}h5v4h8v-4h5V46z`} fill={c.brand} fillOpacity={i === 5 ? 1 : 0.25} />)}</Svg><T size="h3" center style={{ marginTop: 8 }}>{title}</T>{typeof children === "string" ? <Muted center>{children}</Muted> : children}{action && <View style={{ marginTop: 10 }}>{action}</View>}</Card>;
}
export function Waiting() { const c = useColors(); return <View style={{ paddingVertical: 80, alignItems: "center" }}><ActivityIndicator color={c.brand} accessibilityLabel="Loading" /></View>; }
/** Shows the data, or why it isn't there. */
export function Ready<T>({ view, children }: { view: { data: T | undefined; error: string; load: () => Promise<void> }; children: (data: T) => ReactNode }) {
  if (view.data !== undefined) return <Animated.View entering={FadeIn.duration(180)} style={{ gap: 28 }}>{view.error ? <Note tone="warn">Showing what was saved. {view.error}</Note> : null}{children(view.data)}</Animated.View>;
  if (view.error) return <Empty title="That didn't load" action={<Button onPress={() => void view.load()}>Try again</Button>}>{view.error}</Empty>;
  return <Waiting />;
}
export function Note({ children, tone = "brand" }: { children: ReactNode; tone?: Tone }) { const c = useColors(); const [bg, fg] = { brand: [c.brandSoft, c.ink], warn: [c.warnSoft, c.warn], danger: [c.dangerSoft, c.danger], neutral: [c.sunken, c.ink] }[tone] as [string, string]; return <View style={{ backgroundColor: bg, borderRadius: 14, padding: 14 }}><T color={fg}>{children}</T></View>; }
export function Page({ children, view, top, title, lead, end }: { children: ReactNode; view?: { refreshing: boolean; refresh: () => Promise<void> }; top?: boolean; title?: string; lead?: string; end?: ReactNode }) {
  const c = useColors(), inset = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={top ? 0 : inset.top + BAR} style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" contentContainerStyle={{ padding: 16, paddingTop: top ? inset.top + 18 : 16, paddingBottom: inset.bottom + 40, gap: 28, width: "100%", maxWidth: 720, alignSelf: "center" }}
        refreshControl={view && <RefreshControl refreshing={view.refreshing} onRefresh={() => void view.refresh()} tintColor={c.brand} colors={[c.brand]} progressViewOffset={top ? inset.top : 0} />}>
        {title && <View style={[ui.row, { justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: -8 }]}><View style={{ flex: 1, gap: 2 }}><T size="h1" accessibilityRole="header">{title}</T>{Boolean(lead) && <Muted>{lead}</Muted>}</View>{end}</View>}
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
export function Segments<K extends string>({ items, value, onChange, label }: { items: readonly (readonly [K, string])[]; value: K; onChange: (k: K) => void; label: string }) {
  const c = useColors(), strip = useRef<ComponentRef<typeof ScrollView>>(null), at = useRef(new Map<K, number>());
  const show = useCallback((k: K, animated = true) => { const x = at.current.get(k); if (x !== undefined) strip.current?.scrollTo({ x: Math.max(0, x - 90), animated }); }, []);
  useEffect(() => { show(value); }, [value, show]);
  return <ScrollView ref={strip} horizontal showsHorizontalScrollIndicator={false} accessibilityLabel={label} style={{ marginHorizontal: -16, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>{items.map(([k, text]) => { const on = k === value; return <View key={k} onLayout={(e) => { at.current.set(k, e.nativeEvent.layout.x); if (on) show(k, false); }}><Press role="tab" selected={on} buzz onPress={() => onChange(k)} label={text} style={{ minHeight: 42, justifyContent: "center", paddingHorizontal: 17, borderRadius: 42, borderWidth: 1, borderColor: on ? c.brand : c.line, backgroundColor: on ? c.brand : c.surface }}><T weight="medium" color={on ? c.onBrand : c.muted}>{text}</T></Press></View>; })}</ScrollView>;
}

/** Tabs that share the full width, with a line under the open one. */
/** How tall the bar at the top is. On both phones the keyboard covers the app, so every screen makes room for it itself. */
export const BAR = Platform.OS === "ios" ? 44 : 56;
export function Tabs<K extends string>({ items, value, onChange, label }: { items: readonly (readonly [K, string])[]; value: K; onChange: (k: K) => void; label: string }) {
  const c = useColors(), [wide, setWide] = useState(0), at = Math.max(0, items.findIndex(([k]) => k === value)), x = useSharedValue(0), line = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] })), one = wide / items.length;
  useEffect(() => { x.set(withTiming(at * one, { duration: 220, easing: Easing.out(Easing.cubic) })); }, [x, at, one]);
  return <View accessibilityRole="tablist" accessibilityLabel={label} onLayout={(e) => setWide(e.nativeEvent.layout.width)} style={{ borderBottomWidth: 1, borderColor: c.line }}><View style={ui.row}>{items.map(([k, text]) => <Press key={k} role="tab" selected={k === value} buzz label={text} onPress={() => onChange(k)} style={{ flex: 1, minHeight: 46, alignItems: "center", justifyContent: "center" }}><T weight={k === value ? "semi" : "medium"} color={k === value ? c.brandStrong : c.muted} maxFontSizeMultiplier={1.2} numberOfLines={1}>{text}</T></Press>)}</View><Animated.View style={[{ height: 2.5, width: one, backgroundColor: c.brand, borderRadius: 2, marginBottom: -1 }, line]} /></View>;
}

/* ---- Forms ---- */
export function Field({ label, mono, style, ...p }: TextInputProps & { label: string; mono?: boolean }) {
  const c = useColors(), [on, setOn] = useState(false);
  return <View style={{ gap: 6 }}><T weight="medium" size="small">{label}</T><TextInput accessibilityLabel={label} placeholderTextColor={c.muted} selectionColor={c.brand} {...p} onFocus={(e) => { setOn(true); p.onFocus?.(e); }} onBlur={(e) => { setOn(false); p.onBlur?.(e); }} style={[{ borderWidth: 1, borderColor: on ? c.brand : c.lineStrong, borderRadius: 12, backgroundColor: c.surface, color: c.ink, paddingHorizontal: 14, paddingVertical: 12, minHeight: p.multiline ? 110 : 48, fontSize: 16, fontFamily: mono ? font.mono : font.regular, textAlignVertical: p.multiline ? "top" : "center" }, style]} /></View>;
}
const straight = (s: string) => s.replace(/[“”„]/g, '"').replace(/[‘’‚]/g, "'").replace(/[–—]/g, "-");
const KEYS = ["    ", ":", "(", ")", "[", "]", "{", "}", "=", '"', "'", "_", ".", ",", "<", ">", "+", "-", "*", "/", "%", "#", ";", "&", "|", "!"];
/** Writing code on a phone: plain quotes, no autocorrect, and the keys a phone keyboard hides. */
export function CodeField({ label, value, onChange, locked, max = 50_000 }: { label: string; value: string; onChange: (v: string) => void; locked?: boolean; max?: number }) {
  const c = useColors(), at = useRef({ start: value.length, end: value.length });
  const insert = (k: string) => { const { start, end } = at.current; onChange((value.slice(0, start) + k + value.slice(end)).slice(0, max)); at.current = { start: start + k.length, end: start + k.length }; };
  const type = (next: string) => {
    const v = straight(next), { start } = at.current;
    // A new line keeps the indent of the one above, and adds a step after a colon or an opening brace.
    if (v.length === value.length + 1 && v[start] === "\n") {
      const above = v.slice(0, start).split("\n").pop()!, pad = (above.match(/^\s*/)?.[0] ?? "") + (/[:{]\s*$/.test(above) ? "    " : "");
      if (pad) { at.current = { start: start + 1 + pad.length, end: start + 1 + pad.length }; return onChange((v.slice(0, start + 1) + pad + v.slice(start + 1)).slice(0, max)); }
    }
    onChange(v.slice(0, max));
  };
  return (
    <View style={{ gap: 8 }}>
      <Field label={label} mono multiline value={value} onChangeText={type} onSelectionChange={(e) => { at.current = e.nativeEvent.selection; }} autoCapitalize="none" autoCorrect={false} spellCheck={false} autoComplete="off" keyboardType={Platform.OS === "ios" ? "ascii-capable" : "default"} contextMenuHidden={locked} scrollEnabled={false} style={{ minHeight: 220, fontSize: 15, lineHeight: 23 }} />
      <ScrollView horizontal keyboardShouldPersistTaps="always" showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>{KEYS.map((k) => <Pressable key={k} accessibilityRole="button" accessibilityLabel={k.trim() ? `Insert ${k}` : "Indent"} onPress={() => insert(k)} style={{ minWidth: 42, height: 42, paddingHorizontal: 10, borderRadius: 10, backgroundColor: c.sunken, alignItems: "center", justifyContent: "center" }}><Text style={{ fontFamily: font.mono, fontSize: 16, color: c.ink }}>{k.trim() || "Tab"}</Text></Pressable>)}</ScrollView>
    </View>
  );
}
/** One answer out of several. */
export function Option({ letter, text, on, onPress, disabled, tone }: { letter: string; text: string; on: boolean; onPress?: () => void; disabled?: boolean; tone?: "right" | "wrong" }) {
  const c = useColors(), edge = tone === "wrong" ? c.danger : on || tone === "right" ? c.brand : c.line;
  return <Press role="radio" selected={on} buzz disabled={disabled} onPress={onPress} label={`${letter}. ${text}${tone === "right" ? ", correct answer" : tone === "wrong" ? ", your answer, not correct" : ""}`} style={{ flexDirection: "row", alignItems: "center", gap: 14, minHeight: 58, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14, borderWidth: 1.5, borderColor: edge, backgroundColor: tone === "wrong" ? c.dangerSoft : on || tone === "right" ? c.brandSoft : c.surface }}><View style={{ width: 34, height: 34, borderRadius: 9, backgroundColor: tone === "wrong" ? c.danger : on || tone === "right" ? c.brand : c.sunken, alignItems: "center", justifyContent: "center" }}><T weight="semi" color={on || tone ? c.onBrand : c.muted}>{letter}</T></View><T size="lead" style={{ flex: 1 }}>{text}</T></Press>;
}
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const c = useColors(), inset = useSafeAreaInsets();
  return (
    <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: c.bg }}>
        <View style={[ui.row, { justifyContent: "space-between", paddingHorizontal: 16, paddingTop: Platform.OS === "ios" ? 14 : inset.top + 8, paddingBottom: 12, borderBottomWidth: 1, borderColor: c.line, backgroundColor: c.surface }]}><T size="h2" style={{ flex: 1 }} numberOfLines={2}>{title}</T><Press onPress={onClose} label="Close" style={ui.icon}><X size={22} color={c.muted} /></Press></View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: inset.bottom + 32, gap: 18 }}>{children}</ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/* ---- Doing things ---- */
const ToastCtx = createContext<(text: string, bad?: boolean) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const c = useColors(), inset = useSafeAreaInsets(), [toast, setToast] = useState<{ text: string; bad?: boolean; n: number } | null>(null);
  const show = useCallback((text: string, bad?: boolean) => setToast((t) => ({ text, bad, n: (t?.n ?? 0) + 1 })), []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), toast.bad ? 4500 : 2600); return () => clearTimeout(t); }, [toast]);
  return <ToastCtx.Provider value={show}>{children}{toast && <Animated.View key={toast.n} entering={FadeInDown.duration(200)} exiting={FadeOutUp.duration(160)} accessibilityLiveRegion="assertive" accessibilityRole="alert" pointerEvents="none" style={{ position: "absolute", top: inset.top + 10, left: 16, right: 16, alignItems: "center", zIndex: 99 }}><View style={{ backgroundColor: toast.bad ? c.danger : c.ink, borderRadius: 14, paddingHorizontal: 18, paddingVertical: 12, maxWidth: 480 }}><T weight="medium" color={toast.bad ? (c.bg === "#000000" ? "#1b0509" : "#fff") : c.bg}>{toast.text}</T></View></Animated.View>}</ToastCtx.Provider>;
}
/** Runs a change on the server, says how it went, and stops double taps. */
export function useAct() {
  const toast = useToast(), [busy, setBusy] = useState(false), lock = useRef(false);
  const run = useCallback(async <D,>(name: string, input: unknown, then?: (data: D | undefined) => void, quiet = false) => {
    if (lock.current) return false;
    lock.current = true; setBusy(true);
    try {
      const r = await act<D>(name, input);
      if (!r.ok) { toast(r.message, true); return false; }
      if (r.message && !quiet) toast(r.message);
      then?.(r.data);
      return true;
    } catch (e) { toast((e as Error).message, true); return false; }
    finally { lock.current = false; setBusy(false); }
  }, [toast]);
  return { busy, run };
}
export function confirm(title: string, body: string, yes: string, then: () => void, danger = true) {
  if (Platform.OS === "web") { if (window.confirm(`${title}\n${body}`)) then(); return; }
  Alert.alert(title, body, [{ text: "Cancel", style: "cancel" }, { text: yes, style: danger ? "destructive" : "default", onPress: then }]);
}
export const ui = StyleSheet.create({ row: { flexDirection: "row", alignItems: "center" }, wrap: { flexDirection: "row", flexWrap: "wrap" }, icon: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: 44 } as ViewStyle, quote: { fontStyle: "italic" } as TextStyle });
