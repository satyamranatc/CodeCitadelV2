/** Where the notch is, and what can be drawn around it. Kept apart from the window so every kind of Mac can be tested without owning one. */
const { execFile } = require("node:child_process");

/** The window Aethria moves in. Everything outside the black shape is see-through and lets clicks pass. */
const ROOM = { width: 680, height: 460 };
/** macOS knows the exact size of the notch and Electron doesn't pass it on, so macOS is asked directly. Nothing else runs in this script. */
const ASK = `ObjC.import("AppKit"); const all = $.NSScreen.screens, out = []; for (let i = 0; i < all.count; i++) { const s = all.objectAtIndex(i); out.push({ id: Number(ObjC.unwrap(s.deviceDescription.objectForKey("NSScreenNumber"))), width: s.frame.size.width, top: s.safeAreaInsets.top, left: s.auxiliaryTopLeftArea.size.width, right: s.auxiliaryTopRightArea.size.width }); } JSON.stringify(out)`;
const askMac = () => new Promise((done) => execFile("/usr/bin/osascript", ["-l", "JavaScript", "-e", ASK], { timeout: 4000 }, (e, text) => { try { done(e ? [] : JSON.parse(text)); } catch { done([]); } }));

/** One display, as Electron describes it, with what macOS said about it. A Mac without a notch gets a small one drawn on. */
function shapeOf(display, told) {
  const { bounds, workArea, internal } = display, bar = Math.max(0, workArea.y - bounds.y), said = told.find((t) => t.id === display.id);
  // Only a notch makes the menu bar this tall, so it is found even if macOS didn't answer.
  const real = said ? said.top > 0 : Boolean(internal && bar >= 30);
  const width = !real ? 76 : said ? Math.round(said.width - said.left - said.right) : 200, height = real ? Math.round(said ? said.top : bar) : Math.min(Math.max(bar, 24), 32);
  // The notch isn't always in the exact middle: the space on its two sides can differ by a point.
  const middle = real && said ? said.left + width / 2 : bounds.width / 2;
  return { real, width, height, bounds: { x: Math.round(bounds.x + middle - ROOM.width / 2), y: bounds.y, ...ROOM } };
}
/** The screen with a notch, when the lid is open. Otherwise the main one. */
const homeOf = (displays, main, told) => displays.find((d) => told.some((t) => t.id === d.id && t.top > 0)) ?? displays.find((d) => d.id === main.id) ?? main;
module.exports = { ROOM, askMac, shapeOf, homeOf };
