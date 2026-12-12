import type { Tone } from "@api";
import * as Haptics from "expo-haptics";
import { ChevronRight, X } from "lucide-react-native";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, useColorScheme, View, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle } from "react-native";
import Animated, { FadeIn, FadeInDown, FadeOutUp, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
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
export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  const t = tintOf(name, useColorScheme() === "dark");
  return <View accessibilityElementsHidden importantForAccessibility="no" style={{ width: size, height: size, borderRadius: size, backgroundColor: t.bg, alignItems: "center", justifyContent: "center" }}><Text allowFontScaling={false} style={{ fontFamily: font.semi, fontSize: size * 0.36, color: t.fg }}>{initials(name)}</Text></View>;
}
export function DateTile({ at, strong, icon }: { at: string | null; strong?: boolean; icon?: ReactNode }) {
  const c = useColors(), fg = strong ? c.onBrand : c.ink, p = at ? parts(at) : null;
  return <View style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: strong ? c.brand : c.sunken, alignItems: "center", justifyContent: "center" }}>{p ? <><Text allowFontScaling={false} style={{ fontFamily: font.semi, fontSize: 18, lineHeight: 21, color: fg }}>{p.day}</Text><Text allowFontScaling={false} style={{ fontFamily: font.regular, fontSize: 12, lineHeight: 14, color: strong ? c.onBrand : c.muted }}>{p.month}</Text></> : icon}</View>;
}
export function Meter({ value }: { value: number }) { const c = useColors(); return <View style={{ height: 8, borderRadius: 8, backgroundColor: c.sunken, overflow: "hidden" }}><View style={{ height: 8, borderRadius: 8, width: `${Math.max(0, Math.min(100, value))}%`, backgroundColor: c.brand }} /></View>; }
export function Ring({ value, size = 48, label }: { value: number; size?: number; label?: string }) {
  const c = useColors(), w = size > 60 ? 8 : 5, r = (size - w) / 2, len = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }} accessible accessibilityLabel={label ?? `${Math.round(value)} percent`}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}><Circle cx={size / 2} cy={size / 2} r={r} stroke={c.line} strokeWidth={w} fill="none" /><Circle cx={size / 2} cy={size / 2} r={r} stroke={c.brand} strokeWidth={w} fill="none" strokeLinecap="round" strokeDasharray={`${len}`} strokeDashoffset={len * (1 - Math.max(0, Math.min(100, value)) / 100)} transform={`rotate(-90 ${size / 2} ${size / 2})`} /></Svg>
      <Text allowFontScaling={false} style={{ fontFamily: font.semi, fontSize: size > 60 ? size * 0.22 : 13, color: c.ink }}>{label ?? `${Math.round(value)}%`}</Text>
    </View>
  );
}
/** The citadel wall from the website, different for every class. */
export function Cover({ id, children, style }: { id: string; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const seed = seedOf(id), bg = id === "brand" ? "#4338ca" : colorOf(id);
  return (
    <View style={[{ backgroundColor: bg, borderRadius: 22, overflow: "hidden", padding: 22 }, style]}>
      <Svg width="100%" height="100%" viewBox="0 0 180 100" preserveAspectRatio="xMaxYMax meet" style={StyleSheet.absoluteFill}>
        {Array.from({ length: 9 }, (_, i) => { const y = 88 - i * 7 - ((seed >> (i * 3)) & 7) * 3, x = i * 20; return <Path key={i} d={`M${x} 130V${y}h6v5h8v-5h6V130z`} fill="#fff" fillOpacity={0.05 + i * 0.012} />; })}
      </Svg>{children}
    </View>
  );
}
export function Logo({ size = 40, plain }: { size?: number; plain?: boolean }) { return <Svg width={size} height={size} viewBox="0 0 32 32">{!plain && <Path d="M7.5 0h17A7.5 7.5 0 0132 7.5v17a7.5 7.5 0 01-7.5 7.5h-17A7.5 7.5 0 010 24.5v-17A7.5 7.5 0 017.5 0z" fill="#4f46e5" />}<Path d="M5 5h4.8v3h3.8V5h4.8v3h3.8V5H27v8H13v6h4.7v2.6h4.7v2.7H27V27H5z" fill="#fff" /></Svg>; }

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
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={top ? 0 : inset.top + 44} style={{ flex: 1, backgroundColor: c.bg }}>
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
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: c.bg }}>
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
