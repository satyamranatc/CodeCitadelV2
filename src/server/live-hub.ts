import "server-only";
import { LiveSession } from "@/lib/models";
import type { LiveSessionDoc } from "@/lib/types";
import { loadLive, type LiveData } from "./live";

/**
 * One watcher per live class on each server instance, however many people are in it. Every two
 * seconds it makes a single small read to see whether the class changed, and only then reads the
 * questions and answers. Sixty students therefore cost the database the same as one.
 */
const TICK_MS = 2000, FULL_READ_MS = 20_000;
type Listener = (data: LiveData | null) => void;
interface Room { listeners: Set<Listener>; version: string; readAt: number; data: LiveData | null | undefined; timer?: ReturnType<typeof setTimeout> }
const rooms = new Map<string, Room>();

async function tick(id: string, room: Room) {
  try {
    const s = await LiveSession.findOne({ batch: id, status: "live" }).select("updatedAt").lean<LiveSessionDoc & { updatedAt?: Date }>();
    const version = s ? `${s._id}${+new Date(s.updatedAt ?? 0)}` : "";
    // The slower full read covers the original site, which may write without touching the session.
    if (room.data === undefined || version !== room.version || Date.now() - room.readAt > FULL_READ_MS) {
      const data = s ? await loadLive(id) : null;
      Object.assign(room, { version, data, readAt: Date.now() });
      for (const tell of [...room.listeners]) tell(data);
    }
  } catch (err) {
    console.warn("[live hub]", err instanceof Error ? err.message : err); // try again on the next tick
  }
  if (room.listeners.size) room.timer = setTimeout(() => void tick(id, room), TICK_MS);
  else if (rooms.get(id) === room) rooms.delete(id);
}

/** Calls back at once when the class is already loaded, then on every change. Returns the way out. */
export function watchLive(id: string, tell: Listener) {
  let room = rooms.get(id);
  if (room) {
    room.listeners.add(tell);
    if (room.data !== undefined) tell(room.data);
  } else {
    room = { listeners: new Set([tell]), version: "", readAt: 0, data: undefined };
    rooms.set(id, room);
    void tick(id, room);
  }
  const mine = room;
  return () => { mine.listeners.delete(tell); };
}
