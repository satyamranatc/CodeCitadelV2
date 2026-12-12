import { useColorScheme } from "react-native";

const light = {
  bg: "#f7f8fc", surface: "#ffffff", sunken: "#f1f3f9", line: "#e2e8f0", lineStrong: "#7f8ba0", ink: "#0f172a", muted: "#475569",
  brand: "#4f46e5", brandStrong: "#4338ca", brandSoft: "#eef2ff", onBrand: "#ffffff", gold: "#8a5a00", goldSoft: "#fef3c7", goldMark: "#f59e0b",
  danger: "#be123c", dangerSoft: "#fff1f2", warn: "#92500a", warnSoft: "#fef3c7",
};
export type Colors = typeof light;
const dark: Colors = {
  bg: "#000000", surface: "#0c0c0f", sunken: "#16161b", line: "#2a2a32", lineStrong: "#6b7080", ink: "#ffffff", muted: "#b4b8c4",
  brand: "#818cf8", brandStrong: "#a5b4fc", brandSoft: "#1e1b4b", onBrand: "#0b0a24", gold: "#fbbf24", goldSoft: "#33260a", goldMark: "#f59e0b",
  danger: "#fb7185", dangerSoft: "#3a0d18", warn: "#fbbf24", warnSoft: "#33260a",
};
export const useColors = () => (useColorScheme() === "dark" ? dark : light);
export const font = { regular: "AnekLatin_400Regular", medium: "AnekLatin_500Medium", semi: "AnekLatin_600SemiBold", bold: "AnekLatin_700Bold", mono: "SplineSansMono_400Regular" } as const;

/** The same class has the same colour here and on the website. */
const COVERS = ["#4338ca", "#0369a1", "#b45309", "#047857", "#be185d", "#7e22ce"];
export const colorOf = (id: string) => COVERS[parseInt(id.slice(-4), 16) % COVERS.length] ?? COVERS[0]!;
export const seedOf = (id: string) => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
const TINTS = [["#ede9fe", "#6d28d9", "#2e1065", "#c4b5fd"], ["#e0f2fe", "#0369a1", "#082f49", "#7dd3fc"], ["#dcfce7", "#166534", "#052e16", "#86efac"], ["#ffedd5", "#9a3412", "#431407", "#fdba74"], ["#fce7f3", "#9d174d", "#500724", "#f9a8d4"], ["#e0e7ff", "#3730a3", "#1e1b4b", "#a5b4fc"]] as const;
export const tintOf = (name: string, isDark: boolean) => { const t = TINTS[seedOf(name) % TINTS.length]!; return isDark ? { bg: t[2], fg: t[3] } : { bg: t[0], fg: t[1] }; };
