/** The height map both versions of the citadel (SVG and WebGL) are built from, so they line up exactly. */
export const SIZE = 13, MID = 6;

export type Column = { top: number; bottom: number; stair: boolean };

export function column(i: number, j: number): Column | null {
  const di = Math.abs(i - MID), dj = Math.abs(j - MID), d = Math.max(di, dj);
  if (i < 0 || j < 0 || i >= SIZE || j >= SIZE || (di === MID && dj === MID)) return null;
  const jagged = ((i * 7 + j * 13) % 5) * 0.35;
  const bottom = -(0.6 + (2 * MID - di - dj) * 0.62 + jagged);
  if (i === MID && j > MID) return { top: (SIZE - j) * 1.5, bottom, stair: true };
  const tower = di === dj && (d === 5 || d === 3);
  // Outer rows of each tier carry battlements: every second block stands a little proud.
  const battlement = (d === 5 || d === 3) && (di + dj) % 2 === 1 ? 0.55 : 0;
  const tier = d === 0 ? 14 : d === 1 ? 10 : d <= 3 ? 6 : d <= 5 ? 3 : 0.5;
  return { top: tier + (tower ? 2.4 : battlement), bottom, stair: false };
}

/** Loose blocks drifting around it, in SVG units. */
export const LOOSE = [{ x: -252, y: -30, s: 1}, { x: 250, y: -82, s: 0.7}, { x: 214, y: 318, s: 0.85}, { x: -214, y: 340, s: 0.55}];

/** Where the story is: the landing page animates these numbers and the scene follows. `climb` runs 0 to 6, one per step and then the tower. */
export interface View { climb: number; turn: number; tilt: number; zoom: number; rise: number; /** Goes up by one each time the block reaches the top, and the blocks ripple. */ strikes: number; /** How much of it stands, and whether the block has landed on its first stair. Only the opening of the page changes these. */ built: number; landed: boolean; /** Where the first stair is on the screen just now, from the middle of the drawing, and how far the citadel is turned. */ seat?: { x: number; y: number; turn: number } }
export const START: View = { climb: 0, turn: 0, tilt: 0, zoom: 1, rise: 0, strikes: 0, built: 1, landed: true };
