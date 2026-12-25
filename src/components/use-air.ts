"use client";
import { useEffect, type RefObject } from "react";
import type { Room } from "./aethria-room";

const HOLD = 850;
/**
 * Buttons that can be pressed from afar. A finger that points at one and stays fills a ring, and then it is pressed. A pinch presses it at once.
 * It works for everything inside `data-airs`, and for single things with `data-air`.
 */
export function useAir(room: RefObject<Room | null>, mark: RefObject<HTMLElement | null>, on: boolean) {
  useEffect(() => {
    const r = room.current; if (!r || !on) return; let at: Element | null = null, held = 0, rest = 0, look = 0; const el = mark.current, show = (x: number, y: number, part: number) => { if (!el) return; el.style.opacity = part > 0 ? "1" : "0"; if (part > 0) { el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`; el.style.setProperty("--part", `${Math.round(part * 100)}`); } };
    const under = (x: number, y: number) => { const e = document.elementFromPoint(x, y), b = e?.closest("[data-air]") ?? (e?.closest("[data-airs]") ? e.closest("button, a[href]") : null); return b && !(b as HTMLButtonElement).disabled ? b : null; }, press = (b: Element) => { r.stage.buzz(12); b.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })); at = null; held = 0; rest = 700; };
    const off = r.stage.every((dt) => {
      rest -= dt * 1000; const g = r.stage.grips().find((x) => x.hand && x.sign === "point"); if (!g || rest > 0) { if (at) { at = null; held = 0; } show(0, 0, 0); return; }
      if ((look = (look + 1) % 3) === 0) { const b = under(g.tip.x, g.tip.y); if (b !== at) { at = b; held = 0; } } if (!at) { show(0, 0, 0); return; } held += dt * 1000; show(g.tip.x, g.tip.y, Math.min(1, held / HOLD)); if (held >= HOLD) press(at);
    }), stop = r.reach.on((e) => { if (e.what !== "sign" || e.sign !== "pinch" || !e.on || r.reach.busy(e.hand)) return; const g = r.stage.grips().find((x) => x.id === e.hand), b = g && under(g.x, g.y); if (b) press(b); });
    return () => { off(); stop(); show(0, 0, 0); };
  }, [room, mark, on]);
}
