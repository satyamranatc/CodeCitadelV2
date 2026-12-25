import "server-only";
import { Announcement, User } from "@/lib/models";
import { extOf, filesInWords, fileUrl, fmtSize, linksIn, resourcesInWords } from "@/lib/post-files";
import type { ResourceType, SharedResource } from "@/lib/class-resources";
import type { AnnouncementDoc, Id, UserDoc } from "@/lib/types";

/** A link with nothing else on its line is named by the line above it. That is how Share writes them. */
const named = (text: string, url: string) => { const l = text.split("\n").map((x) => x.trim()), at = l.indexOf(url); return (at > 0 && l[at - 1]!.length <= 120 && !/^https?:/.test(l[at - 1]!) && l[at - 1]) || ""; };

/** Words we wrote ourselves name everything on it, so a search for one file would find the others too. */
const made = ({ message, files = [], links = [] }: AnnouncementDoc) => message === resourcesInWords([...files.map((f) => f.title ?? f.name), ...links.map((l) => l.label)]) || message === filesInWords(files);

/** Everything that was shared with a class, newest first: what is on its Resources, and files on announcements from before they had types. */
export async function resourcesOf(batch: Id | string): Promise<SharedResource[]> {
  const posts = await Announcement.find({ batchId: batch, liveMeta: null, kind: { $nin: ["casual", "timing", "off"] } }).select("message kind files links createdBy createdAt").sort({ createdAt: -1 }).limit(300).lean<AnnouncementDoc[]>();
  const names = new Map((await User.find({ _id: { $in: posts.map((p) => p.createdBy) } }).select("name").lean<UserDoc[]>()).map((u) => [String(u._id), u.name]));
  return posts.flatMap((p): SharedResource[] => {
    const all = { at: new Date(p.createdAt).toISOString(), by: names.get(String(p.createdBy)) ?? "Teacher", note: made(p) ? "" : p.message.slice(0, 300) }, key = String(p._id);
    const files = (p.files ?? []).map((f): SharedResource => { const url = fileUrl(String(batch), f.id), type: ResourceType = f.kind === "photo" ? "image" : f.kind; return { ...all, key: f.id, type, title: f.title ?? f.name, about: `${type === "image" ? "Image" : type === "pdf" ? "PDF" : extOf(f.name)}, ${fmtSize(f.bytes)}`, url: type === "doc" ? "" : url, save: `${url}?save` }; });
    const own = new Map((p.links ?? []).map((l) => [l.url, l.label])), found = p.kind === "resource" ? linksIn([...own.keys()].join("\n") + "\n" + p.message, 20, true) : [];
    return [...files, ...found.map((l, i): SharedResource => ({ ...all, key: `${key}:${i}`, type: l.video ? "video" : "link", title: own.get(l.url) || named(p.message, l.url) || (l.video ? "Video on YouTube" : l.site), about: l.site, url: l.url, ...(l.video && { video: l.video }) }))];
  });
}
