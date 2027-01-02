"use client";
import { useSyncExternalStore } from "react";
import { VOICES, type Voice } from "@/lib/career";
import { DEFAULT_VOICE } from "@/lib/communication";

/** A breath of nothing. Phones only let a page speak through a player that a touch has started once. */
export const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
const KEY = "coach-voice", hear = new Set<() => void>();
const read = (): Voice => { try { const v = localStorage.getItem(KEY); return v && Object.hasOwn(VOICES, v) ? (v as Voice) : DEFAULT_VOICE; } catch { return DEFAULT_VOICE; } };
/** The coach someone chose, remembered on this device. */
export function useVoice() {
  const voice = useSyncExternalStore((f) => { hear.add(f); return () => { hear.delete(f); }; }, read, () => DEFAULT_VOICE);
  return [voice, (v: Voice) => { try { localStorage.setItem(KEY, v); } catch { /* Private windows may refuse. */ } hear.forEach((f) => f()); }] as const;
}
export const VoicePick = ({ value, onChange }: { value: Voice; onChange: (v: Voice) => void }) => <label className="flex items-center gap-2.5"><span className="text-sm text-muted">Coach</span><select className="field w-auto!" value={value} onChange={(e) => onChange(e.target.value as Voice)}>{(Object.keys(VOICES) as Voice[]).map((k) => <option key={k} value={k}>{VOICES[k].name}, {VOICES[k].about}</option>)}</select></label>;
