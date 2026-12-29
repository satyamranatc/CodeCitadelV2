import "server-only";
import { APP_PATH, doing, HERE_MS, KEEP_SECONDS, type Look, type OnlineNow, plainPath, type Present } from "@/lib/presence";
import { taskOf } from "@/lib/design/tasks";
import { roleOf } from "@/lib/admins";
import { Batch, Course, Exam, LiveSession, Presence, User } from "@/lib/models";
import { PATHS } from "@/lib/path";
import type { PresenceDoc, Role, UserDoc } from "@/lib/types";
import { findTask } from "./data-lab";
import { problemOf } from "./logic";

/** Writes down that this person is here, and on which page. One small document each, which the database forgets an hour after they leave. */
export async function seen(user: string, path: string) {
  const now = new Date(), away = new Date(+now - HERE_MS);
  // Coming back after a break starts a new visit. The two steps can't clash: only one of them ever matches.
  const still = await Presence.updateOne({ _id: user, at: { $gt: away } }, { $set: { at: now, path: plainPath(path) } });
  if (!still.matchedCount) await Presence.updateOne({ _id: user }, { $set: { at: now, path: plainPath(path), since: now } }, { upsert: true });
}
const last = new Map<string, number>();
/** The phone app asks for things rather than opening pages, so any request of its own counts, at most one a minute. */
export async function seenInApp(user: string) {
  const now = Date.now(); if (now - (last.get(user) ?? 0) < 60_000) return;
  if (last.size > 2000) last.clear();
  last.set(user, now); await seen(user, APP_PATH).catch(() => {});
}

const ID = /^[a-f\d]{24}$/i;
/** The names of the exams, classes and questions people have open, each asked for once. */
async function namesOf(all: { kind: Look; id: string }[]) {
  const of = (k: Look) => [...new Set(all.filter((x) => x.kind === k && ID.test(x.id)).map((x) => x.id))], map = new Map<string, string>();
  const read = async (k: Look, load: (ids: string[]) => Promise<{ _id: unknown; name: string }[]>) => { const ids = of(k); if (ids.length) for (const r of await load(ids)) map.set(`${k}:${String(r._id)}`, r.name); };
  type T = { _id: unknown; title: string }; const titled = (rows: T[]) => rows.map((r) => ({ _id: r._id, name: r.title }));
  await Promise.all([
    read("exam", async (ids) => titled(await Exam.find({ _id: { $in: ids } }).select("title").lean<T[]>())), read("learn", async (ids) => titled(await Course.find({ _id: { $in: ids } }).select("title").lean<T[]>())),
    read("class", (ids) => Batch.find({ _id: { $in: ids } }).select("name").lean<{ _id: unknown; name: string }[]>().exec()),
    read("live", async (ids) => { const live = await LiveSession.find({ _id: { $in: ids } }).select("title batch").lean<{ _id: unknown; title: string; batch: unknown }[]>(), rooms = new Map((await Batch.find({ _id: { $in: live.map((l) => l.batch) } } as object).select("name").lean<{ _id: unknown; name: string }[]>()).map((b) => [String(b._id), b.name])); return live.map((l) => ({ _id: l._id, name: [rooms.get(String(l.batch)), l.title].filter(Boolean).join(", ") })); }),
  ]);
  return ({ kind, id }: { kind: Look; id: string }) => (kind === "problem" ? problemOf(id)?.title : kind === "design" ? taskOf(id)?.title : kind === "data" ? findTask(id)?.task.title : kind === "path" ? PATHS.find((p) => p.id === id)?.name : map.get(`${kind}:${id}`)) ?? "";
}
/** Returns the subset of user IDs currently active on CodeCitadel (within HERE_MS). */
export async function onlineIds(ids: string[]): Promise<Set<string>> {
  const uniq = [...new Set(ids.filter(Boolean))];
  if (!uniq.length) return new Set();
  const rows = await Presence.find({ _id: { $in: uniq }, at: { $gt: new Date(Date.now() - HERE_MS) } }).select("_id").lean<{ _id: string }[]>();
  return new Set(rows.map((r) => String(r._id)));
}

/** Everybody who is here, and who left within the hour. For The Architect only; whoever calls this has checked. */
export async function whoIsOnline(): Promise<OnlineNow> {
  const now = Date.now(), rows = await Presence.find({ at: { $gt: new Date(now - KEEP_SECONDS * 1000) } }).sort({ at: -1 }).limit(500).lean<PresenceDoc[]>();
  const did = rows.map((r) => doing(r.path)), [people, name] = await Promise.all([User.find({ _id: { $in: rows.map((r) => r._id) } }).select("name photo photoHidden role email").lean<UserDoc[]>(), namesOf(did.flatMap((d) => (d.look ? [d.look] : [])))]), by = new Map(people.map((p) => [String(p._id), p]));
  const all = rows.flatMap((r, i): Present[] => { const u = by.get(r._id), d = did[i]!; return u ? [{ id: r._id, name: u.name, photo: u.photoHidden ? "" : (u.photo ?? ""), role: (roleOf(u) as Role | null) ?? "", text: d.text, about: d.look ? name(d.look) : "", area: d.area, ago: Math.max(0, now - +new Date(r.at)), since: Math.max(0, Math.round((+new Date(r.at) - +new Date(r.since)) / 60_000)) }] : []; });
  return { here: all.filter((p) => p.ago < HERE_MS).sort((a, b) => a.name.localeCompare(b.name)), left: all.filter((p) => p.ago >= HERE_MS) };
}
