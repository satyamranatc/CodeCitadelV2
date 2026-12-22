const { BrowserWindow, ipcMain, net, powerMonitor, screen } = require("electron");
const path = require("node:path");
const { askMac, homeOf, shapeOf } = require("./shape.js");
const { SITE, isPage, isNew, nextUp, EARLY } = require("./rules.js");

/** Aethria in the notch: a small see-through window over the menu bar. It sleeps until the pointer comes by, or until there is something to say. */
const LOOK_AGAIN = 10 * 60_000;
let room = null, shape = null, held = false, near = false, home = false, full = false, watch = 0, ask = 0, timers = [], later = [], seen = null, app = null, resting = false;
const tell = (what, value) => { if (room && !room.isDestroyed()) room.webContents.send("notch", what, value); };

/** Only the place of the pointer is read, five times a second, and quicker while it is close. No permission is needed for that. */
function follow() {
  clearTimeout(watch); if (!room || resting) return;
  const p = screen.getCursorScreenPoint(), b = shape.bounds, x = p.x - (b.x + b.width / 2), y = p.y - b.y, was = near;
  near = held || (Math.abs(x) < shape.width / 2 + 60 && y >= 0 && y <= shape.height + 2);
  if (near || was || (home && (Math.abs(x - old.x) + Math.abs(y - old.y) > 6))) { old = { x, y }; tell("pointer", { x, y }); }
  watch = setTimeout(follow, held ? 16 : near ? 33 : home ? 100 : 200);
}
async function settle() {
  const told = await askMac(), all = screen.getAllDisplays(); if (!room) return;
  shape = shapeOf(homeOf(all, screen.getPrimaryDisplay(), told), told);
  room.setBounds(shape.bounds); tell("here", home); tell("shape", { width: shape.width, height: shape.height, real: shape.real });
}
let moved = 0, old = { x: 0, y: 0 };
const screens = () => { clearTimeout(moved); moved = setTimeout(() => void settle(), 400); };

/** What the class has planned, in the same words the phone gets. */
async function look() {
  clearTimeout(ask); if (!app || resting) return; ask = setTimeout(look, LOOK_AGAIN);
  const token = app.token(); if (!token) { later = []; plan(); return tell("next", { signedIn: false }); }
  try {
    const r = await net.fetch(`${SITE}/api/app/view/reminders`, { headers: { Authorization: `Bearer ${token}` } }); if (!r.ok) return;
    const got = await r.json(), fresh = isNew(got.news, seen);
    // The first time, everything already there is old news.
    if (seen === null) app.remember(got.news.map((n) => n.key)); else if (fresh.length) { app.remember([...fresh.map((n) => n.key), ...seen]); app.news(fresh.length); say(fresh[0]); }
    seen = app.seen(); later = got.later; plan();
  } catch { /* No internet. It looks again in a while. */ }
}
function plan() {
  timers.forEach(clearTimeout); const now = Date.now();
  timers = later.filter((r) => r.at - now < 24 * 3_600_000).map((r) => setTimeout(() => { say({ ...r, until: r.key.startsWith("c:") ? r.at + EARLY : undefined }); later = later.filter((x) => x !== r); next(); }, r.at - now));
  next();
}
const next = () => tell("next", { signedIn: Boolean(app?.token()), item: nextUp(later, Date.now()) });
const say = ({ title, body, href, until, mood }) => room ? tell("say", { title, body, href, until, mood }) : app?.notify({ title, body, href });

const plugged = () => say({ title: "Yum. Electricity.", body: "Your Mac is charging, and so am I.", mood: "zap" });
const rest = () => { resting = true; clearTimeout(watch); clearTimeout(ask); tell("rest"); }, wake = () => { if (!resting) return; resting = false; follow(); void look(); };

function open() {
  if (room) return;
  room = new BrowserWindow({ width: 680, height: 460, show: false, type: "panel", frame: false, transparent: true, hasShadow: false, resizable: false, movable: false, minimizable: false, maximizable: false, fullscreenable: false, skipTaskbar: true, roundedCorners: false, enableLargerThanScreen: true, acceptFirstMouse: true, title: "Aethria", webPreferences: { preload: path.join(__dirname, "notch-preload.js"), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false } });
  room.setAlwaysOnTop(true, "screen-saver"); room.setIgnoreMouseEvents(true); room.setHiddenInMissionControl(true);
  // On every desktop, but not over a film or a class in full screen.
  room.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false, skipTransformProcessType: true });
  room.webContents.on("will-navigate", (e) => e.preventDefault()); room.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  room.on("closed", () => { room = null; clearTimeout(watch); });
  room.webContents.once("did-finish-load", async () => { await settle(); if (!room) return; room.showInactive(); follow(); void look(); });
  void room.loadFile(path.join(__dirname, "notch.html"));
}
function close() { clearTimeout(watch); room?.destroy(); room = null; held = false; }

/** While CodeCitadel is in front, Aethria hangs under the notch on every page, in the strip kept free for it. Over other people's films it stays away. */
function here(on, big) {
  home = on; tell("here", on); if (!room || full === (on && big)) return;
  full = on && big; room.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: full, skipTransformProcessType: true });
}

/** `given` is how it reaches the rest of the app: the key, the window, and what was already told. */
function start(given, on) {
  app = given; seen = app.seen();
  ipcMain.on("notch", (e, what, value) => {
    if (!room || e.sender !== room.webContents) return;
    if (what === "hold") { held = Boolean(value); if (!held) { room.setIgnoreMouseEvents(true); if (room.isFocused()) room.blur(); } follow(); }
    // Clicks are taken only while the pointer is on something of Aethria's. Everything around it still belongs to the app below.
    else if (what === "grab") room.setIgnoreMouseEvents(!value);
    else if (what === "open" && isPage(value)) app.show(value);
    else if (what === "ask" && typeof value === "string") app.show(`/messages/aethria?say=${encodeURIComponent(value.slice(0, 500))}`);
    else if (what === "signin") app.signIn();
    else if (what === "done") app.bounce();
  });
  for (const e of ["display-added", "display-removed", "display-metrics-changed"]) screen.on(e, screens);
  powerMonitor.on("on-ac", plugged);
  for (const e of ["suspend", "lock-screen"]) powerMonitor.on(e, rest);
  for (const e of ["resume", "unlock-screen"]) powerMonitor.on(e, wake);
  if (on) open(); else void look();
}
module.exports = { start, look, here, toggle: (on) => (on ? open() : close()) };
