import { useKeepAwake } from "expo-keep-awake";
import * as ScreenOrientation from "expo-screen-orientation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { View } from "react-native";
import { WebView } from "react-native-webview";
import { BASE } from "@/lib/api";
import { openLink } from "@/lib/go";
import { address, follow, LISTEN, type Told, type VideoProps } from "./video.shared";

const page = (src: string, title: string) => `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="strict-origin-when-cross-origin"><style>html,body{margin:0;height:100%;background:#000;overflow:hidden}iframe{border:0;width:100%;height:100%}</style><iframe src="${src}" title="${title.replace(/[^\p{L}\p{N} ]/gu, " ")}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe><script>function SEND(m){window.ReactNativeWebView.postMessage(JSON.stringify(m))}${LISTEN}</script>`;
const upright = () => void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});

/** A YouTube video inside the lesson. The page around it carries our address, which YouTube asks for, and nothing of the person's. */
export function Video({ video, title, start = 0, onTime, onDone }: VideoProps) {
  useKeepAwake();
  const [html] = useState(() => page(address(video, start), title)), time = useEffectEvent((s: number) => onTime?.(s)), done = useEffectEvent(() => onDone?.()), tell = useRef<((t: Told) => void) | null>(null);
  useEffect(() => { tell.current = follow({ onTime: (s) => time(s), onDone: () => done() }); return () => { tell.current = null; upright(); }; }, []);
  const hear = (text: string) => {
    let m: Told & { full?: boolean }; try { m = JSON.parse(text) as typeof m; } catch { return; }
    if (typeof m.full === "boolean") { if (m.full) void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE).catch(() => {}); else upright(); return; }
    tell.current?.(m);
  };
  return <View style={{ aspectRatio: 16 / 9, backgroundColor: "#000" }}>
    <WebView source={{ html, baseUrl: BASE }} originWhitelist={["https://*"]} allowsFullscreenVideo allowsInlineMediaPlayback mediaPlaybackRequiresUserAction={false} setSupportMultipleWindows={false} scrollEnabled={false} bounces={false} style={{ flex: 1, backgroundColor: "#000" }} onMessage={(e) => hear(e.nativeEvent.data)}
      // Only the video lives here. "Watch on YouTube" and the like open outside.
      onShouldStartLoadWithRequest={(r) => { if (r.isTopFrame === false || r.url === "about:blank" || r.url.replace(/\/$/, "") === BASE || r.url.startsWith("data:")) return true; openLink(r.url); return false; }} />
  </View>;
}
