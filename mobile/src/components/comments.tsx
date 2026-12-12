import type { Comment } from "@api";
import { Send, Trash2 } from "./icons";
import { useState } from "react";
import { TextInput, View } from "react-native";
import { ago } from "@/lib/format";
import { font, useColors } from "@/lib/theme";
import { Avatar, confirm, Muted, Press, T, ui, useAct } from "./ui";

export function SendBox({ label, onSend, busy, max }: { label: string; onSend: (text: string, clear: () => void) => void; busy: boolean; max: number }) {
  const c = useColors(), [text, setText] = useState(""), ready = text.trim().length > 0 && !busy;
  return <View style={[ui.row, { gap: 8, alignItems: "flex-end" }]}><TextInput accessibilityLabel={label} placeholder={label} placeholderTextColor={c.muted} value={text} onChangeText={setText} multiline maxLength={max} style={{ flex: 1, minHeight: 46, maxHeight: 130, borderRadius: 23, backgroundColor: c.sunken, color: c.ink, paddingHorizontal: 18, paddingTop: 12, paddingBottom: 12, fontSize: 16, fontFamily: font.regular }} /><Press label="Send" disabled={!ready} onPress={() => onSend(text.trim(), () => setText(""))} style={[ui.icon, { width: 46, height: 46, backgroundColor: ready ? c.brand : c.sunken }]}><Send size={19} color={ready ? c.onBrand : c.muted} /></Press></View>;
}
export function Comments({ classId, parent, items, canComment, label = "Add a class comment", privateFor, onDone }: { classId: string; parent: string; items: Comment[]; canComment: boolean; label?: string; privateFor?: string; onDone: () => void }) {
  const c = useColors(), { busy, run } = useAct();
  return (
    <View style={{ gap: 14 }}>
      {items.map((x) => <View key={x.id} style={[ui.row, { gap: 12, alignItems: "flex-start" }]}><Avatar name={x.author} photo={x.photo} size={34} /><View style={{ flex: 1 }}><T size="small" weight="medium">{x.author} <Muted size="small">{ago(x.at)}</Muted></T><T selectable>{x.text}</T></View>{x.canDelete && <Press label="Delete comment" style={ui.icon} onPress={() => confirm("Delete this comment?", "This can't be undone.", "Delete", () => void run("deleteComment", { id: classId, commentId: x.id }, onDone, true))}><Trash2 size={16} color={c.muted} /></Press>}</View>)}
      {canComment ? <SendBox label={label} busy={busy} max={2000} onSend={(text, clear) => void run("addComment", { id: classId, parent, text, ...(privateFor ? { privateFor } : {}) }, () => { clear(); onDone(); })} /> : !items.length && <Muted size="small">Comments are turned off in this class.</Muted>}
    </View>
  );
}
