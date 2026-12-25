import { describe, expect, it } from "vitest";
import { classroom, PERSON_SHAPE, settle, type Placed } from "@/lib/classroom";
const SCREENS: [string, number, number][] = [["small phone", 360, 640], ["phone", 390, 844], ["phone on its side", 844, 390], ["tablet", 768, 1024], ["laptop", 1280, 800], ["large", 1920, 1080]];
describe("the classroom", () => {
  it.each(SCREENS)("fits on a %s, wherever the person puts themselves", (_, w, h) => {
    const start = classroom(w, h, null), corners: (Placed | null)[] = [null, ...[[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => settle({ x: x!, y: y!, tall: start.person.tall }, { x: 0, y: 0 }, w, h))];
    for (const mine of corners) {
      const c = classroom(w, h, mine), { board, aethria, person } = c; expect(board.w).toBeGreaterThan(w * 0.5); expect(board.h).toBeGreaterThan(Math.min(200, h * 0.45)); expect(board.x).toBeGreaterThanOrEqual(0); expect(board.x + board.w).toBeLessThanOrEqual(w); expect(board.y + board.h).toBeLessThanOrEqual(h);
      expect(aethria.y - aethria.tall).toBeGreaterThan(-h * 0.06); expect(aethria.y).toBeLessThanOrEqual(h);
      // Neither of them stands on the board.
      const px = person.x * w, py = person.y * h, pw = person.tall * h * PERSON_SHAPE, ph = person.tall * h, over = (x: number, y: number, a: number, b: number) => Math.max(0, Math.min(x + a, board.x + board.w) - Math.max(x, board.x)) * Math.max(0, Math.min(y + b, board.y + board.h) - Math.max(y, board.y)); expect(over(px - pw / 2, py - ph / 2, pw, ph) / (pw * ph), JSON.stringify(mine)).toBeLessThan(0.16);
      expect(over(aethria.x - aethria.tall * 0.35, aethria.y - aethria.tall, aethria.tall * 0.7, aethria.tall) / (aethria.tall ** 2 * 0.7)).toBeLessThan(0.2);
    }
  });
  it("puts a person that is thrown into the corner they fly to, and leaves one in the middle alone", () => { const p = { x: 0.6, y: 0.6, tall: 0.3 }; expect(settle(p, { x: -4000, y: -3000 }, 1280, 800)).toMatchObject({ x: expect.closeTo(0.085, 1), y: expect.closeTo(0.165, 1) }); expect(settle({ x: 0.5, y: 0.5, tall: 0.2 }, { x: 0, y: 0 }, 1280, 800)).toMatchObject({ x: 0.5, y: 0.5 }); });
});
