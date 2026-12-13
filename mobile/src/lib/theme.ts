import { useSyncExternalStore } from "react";
import { Appearance, Platform, useColorScheme } from "react-native";
import { readLook, saveLook } from "./store";

const light = {
  bg: "#f7f8fc", surface: "#ffffff", sunken: "#f1f3f9", line: "#e2e8f0", lineStrong: "#7f8ba0", ink: "#0f172a", muted: "#475569",
  brand: "#4f46e5", brandStrong: "#4338ca", brandPale: "#c7d2fe", brandMid: "#818cf8", brandSoft: "#eef2ff", onBrand: "#ffffff", gold: "#8a5a00", goldSoft: "#fef3c7", goldMark: "#f59e0b",
  danger: "#be123c", dangerSoft: "#fff1f2", warn: "#92500a", warnSoft: "#fef3c7",
};
export type Colors = typeof light;
const dark: Colors = {
  bg: "#000000", surface: "#0c0c0f", sunken: "#16161b", line: "#2a2a32", lineStrong: "#6b7080", ink: "#ffffff", muted: "#b4b8c4",
  brand: "#818cf8", brandStrong: "#a5b4fc", brandPale: "#3730a3", brandMid: "#6366f1", brandSoft: "#1e1b4b", onBrand: "#0b0a24", gold: "#fbbf24", goldSoft: "#33260a", goldMark: "#f59e0b",
  danger: "#fb7185", dangerSoft: "#3a0d18", warn: "#fbbf24", warnSoft: "#33260a",
};
/* ---- Light, dark, or whatever the phone uses ---- */
export type Look = "light" | "dark" | "phone";
const saved = readLook(), hear = new Set<() => void>();
let look: Look = saved === "light" || saved === "dark" ? saved : "phone";
/** Tells the phone too, so the keyboard, alerts and pickers match. */
const tellPhone = () => { if (Platform.OS !== "web") Appearance.setColorScheme(look === "phone" ? "unspecified" : look); };
tellPhone();
export const setLook = (v: Look) => { look = v; saveLook(v); tellPhone(); hear.forEach((f) => f()); };
export const useLook = () => useSyncExternalStore((f) => { hear.add(f); return () => { hear.delete(f); }; }, () => look, () => look);
export const useDark = () => { const phone = useColorScheme() === "dark", mine = useLook(); return mine === "phone" ? phone : mine === "dark"; };
export const useColors = () => (useDark() ? dark : light);
/** Mixes two colours, `part` of the first. */
export const blend = (a: string, b: string, part: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * part + parseInt(b.slice(i, i + 2), 16) * (1 - part)).toString(16).padStart(2, "0")).join("")}`;
export const font = { regular: "AnekLatin_400Regular", medium: "AnekLatin_500Medium", semi: "AnekLatin_600SemiBold", bold: "AnekLatin_700Bold", mono: "SplineSansMono_400Regular" } as const;

/** The same class has the same colour here and on the website. */
const COVERS = ["#4338ca", "#0369a1", "#b45309", "#047857", "#be185d", "#7e22ce"];
export const colorOf = (id: string) => COVERS[parseInt(id.slice(-4), 16) % COVERS.length] ?? COVERS[0]!;
export const seedOf = (id: string) => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
/** The same tint for a name as on the website. */
const TINTS = ["#4f46e5", "#0284c7", "#b45309", "#059669", "#db2777", "#9333ea"];
export const tintOf = (name: string, c: Colors) => { const t = TINTS[[...name].reduce((n, x) => n + x.charCodeAt(0), 0) % TINTS.length]!; return { bg: blend(t, c.surface, 0.15), fg: blend(t, c.ink, 0.72) }; };
