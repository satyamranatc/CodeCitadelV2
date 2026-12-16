import { useMemo } from "react";
import { View } from "react-native";
import { SvgXml } from "react-native-svg";
import { ART } from "@/lib/art";
import { useColors } from "@/lib/theme";

/** The website's characters, in this theme's colours. A name this app doesn't know yet shows the rocket. */
export function Art({ name, size = 64 }: { name: string; size?: number }) {
  const c = useColors(), xml = useMemo(() => (ART[name] ?? ART.rocket!).replace(/\{(\w+)\}/g, (_, k: string) => c[k as "brand"]), [name, c]);
  return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: size, height: size }}><SvgXml xml={xml} width={size} height={size} /></View>;
}
