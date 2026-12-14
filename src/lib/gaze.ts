/** Where a face is turned and where its eyes point, worked out on the student's own device. */
export interface Gaze { yaw: number; pitch: number; across: number; down: number; blink: number }
type Shape = { categoryName: string; score: number };

/** Angles in degrees from the face's 4x4 matrix (column by column), and eye direction from -1 to 1. */
export function gazeOf(matrix: ArrayLike<number>, shapes: Shape[]): Gaze {
  const s = new Map(shapes.map((x) => [x.categoryName, x.score])), v = (k: string) => s.get(k) ?? 0, deg = 180 / Math.PI;
  return {
    yaw: Math.atan2(matrix[8]!, matrix[10]!) * deg, pitch: Math.atan2(-matrix[9]!, Math.hypot(matrix[8]!, matrix[10]!)) * deg,
    across: (v("eyeLookOutLeft") + v("eyeLookInRight") - v("eyeLookInLeft") - v("eyeLookOutRight")) / 2,
    down: (v("eyeLookDownLeft") + v("eyeLookDownRight") - v("eyeLookUpLeft") - v("eyeLookUpRight")) / 2,
    blink: (v("eyeBlinkLeft") + v("eyeBlinkRight")) / 2,
  };
}
/** People sit and place cameras differently, so looking away is measured from how they faced the screen at the start. */
export const average = (all: Gaze[]): Gaze => { const mean = (k: keyof Gaze) => all.reduce((n, g) => n + g[k], 0) / Math.max(1, all.length); return { yaw: mean("yaw"), pitch: mean("pitch"), across: mean("across"), down: mean("down"), blink: 0 }; };
export const lookingAway = (g: Gaze, usual: Gaze) => Math.abs(g.yaw - usual.yaw) > 18 || Math.abs(g.pitch - usual.pitch) > 15 || Math.abs(g.across - usual.across) > 0.4 || Math.abs(g.down - usual.down) > 0.4;
