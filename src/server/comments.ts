import "server-only";
import { Comment, User } from "@/lib/models";
import type { AnyId, CommentDoc, UserDoc } from "@/lib/types";
import type { CommentView } from "@/components/stream";

export async function commentsFor(parents: AnyId[], viewer: { id: string; canTeach: boolean }, privateFor: string | null = null) {
  const rows = await Comment.find({ parent: { $in: parents }, privateFor }).sort({ createdAt: 1 }).limit(500).lean<CommentDoc[]>();
  const names = new Map((await User.find({ _id: { $in: rows.map((r) => r.author) } }).select("name photo").lean<UserDoc[]>()).map((u) => [String(u._id), u]));
  const out = new Map<string, CommentView[]>();
  for (const r of rows) {
    const key = String(r.parent);
    out.set(key, [...(out.get(key) ?? []), { id: String(r._id), author: names.get(String(r.author))?.name ?? "Former member", photo: names.get(String(r.author))?.photo, text: r.text, at: new Date(r.createdAt).toISOString(), canDelete: viewer.canTeach || String(r.author) === viewer.id }]);
  }
  return out;
}
