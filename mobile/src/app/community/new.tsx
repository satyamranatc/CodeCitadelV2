import type { FeedPage, Post } from "@api";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { Camera, CodeXml, ImageIcon, X } from "@/components/icons";
import { useState } from "react";
import { View } from "react-native";
import { Button, CodeField, confirm, Field, Muted, Page, Press, T, ui, useAct, useToast } from "@/components/ui";
import { patch } from "@/lib/api";
import { useAuth, useMe } from "@/lib/auth";
import { useColors } from "@/lib/theme";

interface Photo { uri: string; data: string; width: number; height: number }
/** Shrinks a photo until it fits the server's limit. Saving it again also removes its location and camera details. */
async function shrink(uri: string, width: number, height: number): Promise<Photo | null> {
  for (const [side, compress] of [[1280, 0.72], [1080, 0.6], [900, 0.5], [720, 0.45], [560, 0.4]] as const) {
    const scale = Math.min(1, side / Math.max(width, height)), job = ImageManipulator.manipulate(uri);
    if (scale < 1) job.resize({ width: Math.round(width * scale) });
    const out = await (await job.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress, base64: true }), data = (out.base64 ?? "").replace(/^data:[^,]*,/, "");
    if (data && data.length * 0.75 < 190_000) return { uri: out.uri, data, width: out.width, height: out.height };
  }
  return null;
}
export default function NewPost() {
  const me = useMe(), { reload } = useAuth(), c = useColors(), toast = useToast(), { busy, run } = useAct(), [text, setText] = useState(""), [code, setCode] = useState<string | null>(null), [photo, setPhoto] = useState<Photo | null>(null), [loading, setLoading] = useState(false);
  const pick = async (camera: boolean) => {
    try {
      if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return toast("Allow the camera in your phone's settings to take a photo.", true);
      const r = await (camera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync)({ mediaTypes: ["images"], quality: 1, exif: false });
      if (r.canceled || !r.assets[0]) return;
      setLoading(true);
      const a = r.assets[0], small = await shrink(a.uri, a.width, a.height);
      if (small) setPhoto(small); else toast("That photo is too detailed to shrink. Try another one.", true);
    } catch { toast("That photo couldn't be read. Try another one.", true); }
    finally { setLoading(false); }
  };
  const has = Boolean(text.trim() || code?.trim() || photo);
  const send = () => void run<Post>("createPost", { text, code: code ?? "", image: photo && { data: photo.data, width: photo.width, height: photo.height } }, (p) => { if (me.unlock) void reload(); if (p) patch("community?tab=all", (v) => { const f = v as FeedPage; return { ...f, posts: [p, ...f.posts] }; }); router.back(); });
  const tool = (label: string, Icon: typeof Camera, f: () => void) => <Press label={label} disabled={loading} onPress={f} style={[ui.row, { gap: 8, minHeight: 44, paddingHorizontal: 14, borderRadius: 12, backgroundColor: c.sunken }]}><Icon size={18} color={c.ink} /><T weight="medium" size="small">{label}</T></Press>;
  return (
    <Page>
      <Field label="Your post" placeholder={me.role === "management" || me.role === "admin" ? "Share news or an announcement with everyone" : me.role === "teacher" ? "Share a tip, news or something useful for your students" : "What did you learn, build or get stuck on?"} value={text} onChangeText={setText} multiline autoFocus maxLength={1000} style={{ minHeight: 150 }} />
      {photo && <View><Image source={photo.uri} contentFit="cover" accessibilityLabel="Your photo" style={{ width: "100%", aspectRatio: Math.max(0.8, photo.width / photo.height), borderRadius: 16 }} /><Press label="Remove photo" onPress={() => setPhoto(null)} style={[ui.icon, { position: "absolute", top: 10, right: 10, backgroundColor: c.surface }]}><X size={20} color={c.ink} /></Press></View>}
      {code !== null && <View style={{ gap: 8 }}><CodeField label="Code" value={code} onChange={setCode} max={4000} /><Button small kind="quiet" onPress={() => (code.trim() ? confirm("Remove the code?", "What you typed will be lost.", "Remove", () => setCode(null)) : setCode(null))}>Remove code</Button></View>}
      <View style={[ui.wrap, { gap: 10 }]}>{!photo && tool(loading ? "Preparing" : "Photo", ImageIcon, () => void pick(false))}{!photo && tool("Camera", Camera, () => void pick(true))}{code === null && tool("Code", CodeXml, () => setCode(""))}</View>
      <View style={{ gap: 10 }}><Button busy={busy} disabled={!has || loading} onPress={send}>Post</Button><Muted center size="small">Everyone at The Prime Step can see it. Use #tags so others can find it.</Muted></View>
    </Page>
  );
}
