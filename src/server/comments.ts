import "server-only";
import { Comment, User } from "@/lib/models";
import type { AnyId, CommentDoc, UserDoc } from "@/lib/types";
import type { CommentView } from "@/components/stream";
import { isAethria } from "./community";

export async function commentsFor(parents: AnyId[], viewer: { id: string; canTeach: boolean }, privateFor: string | null = null) {
  // Of very many the newest stay, or nobody would ever see what was just written.
  const rows = (await Comment.find({ parent: { $in: parents }, privateFor }).sort({ createdAt: -1, _id: -1 }).limit(500).lean<CommentDoc[]>()).reverse();
  const names = new Map((await User.find({ _id: { $in: rows.map((r) => r.author) } }).select("name photo email").lean<UserDoc[]>()).map((u) => [String(u._id), u]));
  const out = new Map<string, CommentView[]>();
  for (const r of rows) {
    const key = String(r.parent);
    out.set(key, [...(out.get(key) ?? []), { id: String(r._id), author: names.get(String(r.author))?.name ?? "Former member", photo: names.get(String(r.author))?.photo, ...(names.has(String(r.author)) && isAethria(names.get(String(r.author))!) && { ai: true as const }), text: r.text, ...(r.mentions?.length && { mentions: r.mentions }), at: new Date(r.createdAt).toISOString(), canDelete: viewer.canTeach || String(r.author) === viewer.id }]);
  }
  return out;
}
