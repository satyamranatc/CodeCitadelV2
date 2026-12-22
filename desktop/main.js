const { app, BrowserWindow, WebContentsView, Menu, Notification, clipboard, desktopCapturer, dialog, nativeTheme, net, safeStorage, screen, session, shell } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const { SITE, isOurs, isSignIn, isSignOut, mayOpenOutside, mayUse, newSignIn, codeFrom, lastPlace, firstSize, PLACES } = require("./rules.js");

/** CodeCitadel in a window of its own. The website does the work, so it is always up to date. This file only keeps the window safe and signs people in. */
let win = null, view = null, token = null, pending = null, unseen = 0;
const tokenFile = () => path.join(app.getPath("userData"), "session");
function readToken() { try { return safeStorage.decryptString(fs.readFileSync(tokenFile())); } catch { return null; } }
/** The system encrypts it for this account on this computer. Where that isn't possible it lasts until the app is closed. */
function saveToken(value) {
  token = value;
  if (!value) return fs.rmSync(tokenFile(), { force: true });
  if (safeStorage.isEncryptionAvailable()) fs.writeFileSync(tokenFile(), safeStorage.encryptString(value), { mode: 0o600 });
}

/** How tall the empty strip above every page is, on a Mac. */
const STRIP = 30;
const placeFile = () => path.join(app.getPath("userData"), "window.json"), mac = process.platform === "darwin";
function savedPlace() { try { return lastPlace(JSON.parse(fs.readFileSync(placeFile(), "utf8")), screen.getAllDisplays().map((d) => d.workArea)); } catch { return {}; } }
/** A teacher sharing their screen in a live class picks what to share. A Mac has its own picker, and elsewhere this menu asks. */
async function pickScreen(request, answer) {
  let done = false; const say = (source) => { if (done) return; done = true; try { answer(source ? { video: source } : {}); } catch { /* Nothing was picked, and the page is told so. */ } };
  if (!isOurs(request.securityOrigin)) return say();
  try {
    const all = await desktopCapturer.getSources({ types: ["screen", "window"], thumbnailSize: { width: 48, height: 27 } }), line = (s) => ({ label: s.name.slice(0, 60), icon: s.thumbnail.isEmpty() ? undefined : s.thumbnail, click: () => say(s) });
    const screens = all.filter((s) => s.id.startsWith("screen")), windows = all.filter((s) => !s.id.startsWith("screen"));
    Menu.buildFromTemplate([{ label: "What do you want to share?", enabled: false }, ...screens.map(line), ...(windows.length ? [{ type: "separator" }, ...windows.map(line)] : [])]).popup({ window: win, callback: () => setTimeout(say, 200) });
  } catch { say(); }
}
/** Aethria in the notch, and the menu line that sends it home. */
const notch = mac ? require("./notch.js") : null, notesFile = () => path.join(app.getPath("userData"), "notch.json");
let notes = { on: true, seen: null };
const keepNotes = (more) => { notes = { ...notes, ...more }; try { fs.writeFileSync(notesFile(), JSON.stringify(notes)); } catch { /* It asks again next time. */ } };
/** The page itself. On a Mac it is a view inside the window, below the strip. */
const inner = () => (view ?? win)?.webContents;
const show = (page) => inner()?.loadURL(`${SITE}${page}`).catch(() => {});
/** Moves to a page the way a click in the menu does, without loading the whole site again. Anywhere else, the page is opened afresh. */
async function visit(page) {
  if (!token) return void local("signin-wait");
  if (!isOurs(inner()?.getURL())) return void show(page);
  const moved = await inner().executeJavaScript(`!!window.next?.router?.push && !!document.querySelector("[data-shell]") && (window.next.router.push(${JSON.stringify(page)}), true)`).catch(() => false);
  if (!moved) void show(page);
}
const zoom = (by) => { const p = inner(); p?.setZoomLevel(by ? Math.max(-3, Math.min(4, p.getZoomLevel() + by)) : 0); };
/** Brings the window up, opening one if it was closed. */
function front(page) { if (win) { if (win.isMinimized()) win.restore(); win.show(); if (page) void visit(page); } else open(page); if (mac) app.focus({ steal: true }); win.focus(); }
const local = (state) => inner()?.loadFile(path.join(__dirname, "offline.html"), { hash: state }).catch(() => {});
function signIn() { pending = newSignIn(); void shell.openExternal(pending.url); void local("signin"); }
async function signOut() {
  const old = token; saveToken(null);
  if (old) await net.fetch(`${SITE}/api/app/token`, { method: "DELETE", headers: { Authorization: `Bearer ${old}` } }).catch(() => {});
  await session.defaultSession.clearStorageData();
  notch?.look(); void local("signin-wait");
}
async function finishSignIn(link) {
  const code = codeFrom(link, pending?.state);
  if (!code) return;
  const { verifier } = pending; pending = null;
  try {
    const r = await net.fetch(`${SITE}/api/app/token`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, verifier }) }), got = await r.json();
    if (!r.ok || !got.token) throw new Error(got.message);
    saveToken(got.token); void show("/dashboard"); front(); notch?.look();
  } catch (e) { void local("signin-wait"); dialog.showErrorBox("Couldn't sign in", e.message || "Check your connection and try again."); }
}

/** Where a click may lead. Ours stays here, the rest opens in the person's own browser. */
function go(event, url) {
  if (url === "codecitadel://signin") { event.preventDefault(); return signIn(); }
  if (url === "codecitadel://retry") { event.preventDefault(); return void show("/dashboard"); }
  if (isSignOut(url)) { event.preventDefault(); return void signOut(); }
  if (isSignIn(url)) { event.preventDefault(); if (token) saveToken(null); return void local("signin-wait"); }
  if (isOurs(url)) return;
  event.preventDefault();
  if (mayOpenOutside(url)) void shell.openExternal(url);
}
/** What a right click offers in every other app: copy, paste, spelling, and the system's own look up. */
function rightClick(_e, p) {
  const page = inner(), can = p.editFlags, items = [];
  for (const word of p.dictionarySuggestions.slice(0, 4)) items.push({ label: word, click: () => page.replaceMisspelling(word) });
  if (p.misspelledWord) items.push({ label: "Add to dictionary", click: () => page.session.addWordToSpellCheckerDictionary(p.misspelledWord) }, { type: "separator" });
  if (mac && p.selectionText.trim()) items.push({ label: `Look up “${p.selectionText.trim().slice(0, 24)}”`, click: () => page.showDefinitionForSelection() }, { type: "separator" });
  if (p.isEditable) items.push({ role: "cut", enabled: can.canCut }, { role: "copy", enabled: can.canCopy }, { role: "paste", enabled: can.canPaste }, { role: "selectAll" });
  else if (p.selectionText) items.push({ role: "copy" });
  if (p.linkURL && /^https:/.test(p.linkURL)) items.push({ label: "Copy link", click: () => clipboard.writeText(p.linkURL) });
  if (!items.length) items.push({ label: "Back", enabled: page.navigationHistory.canGoBack(), click: () => page.navigationHistory.goBack() }, { label: "Reload", click: () => page.reload() });
  Menu.buildFromTemplate(items).popup({ window: win });
}
function open(first = "/dashboard") {
  const area = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea, prefs = { v8CacheOptions: "bypassHeatCheck", contextIsolation: true, sandbox: true, nodeIntegration: false, webviewTag: false, spellcheck: true };
  const paint = (dark) => { const c = dark ? "#000000" : "#f7f8fc"; win?.setBackgroundColor(c); view?.setBackgroundColor(c); };
  win = new BrowserWindow({ ...(mac ? { ...firstSize(area), titleBarStyle: "hidden", trafficLightPosition: { x: 14, y: 9 } } : { width: 1280, height: 820 }), show: !mac, ...savedPlace(), minWidth: 380, minHeight: 560, backgroundColor: nativeTheme.shouldUseDarkColors ? "#000000" : "#f7f8fc", title: "CodeCitadel", autoHideMenuBar: true, webPreferences: prefs });
  const mine = win;
  if (mac) {
    // The page starts below a strip as tall as a title bar. Every page keeps its own full height, and Aethria has room under the notch.
    view = new WebContentsView({ webPreferences: prefs }); win.contentView.addChildView(view); void win.loadFile(path.join(__dirname, "strip.html"));
    const fit = () => { const { width, height } = mine.getContentBounds(); view?.setBounds({ x: 0, y: STRIP, width, height: height - STRIP }); };
    fit(); win.on("resize", fit); paint(nativeTheme.shouldUseDarkColors);
    // It appears with its page already in it, or after a moment on a slow connection.
    const up = () => { clearTimeout(late); if (!mine.isDestroyed() && !mine.isVisible()) mine.show(); }, late = setTimeout(up, 1500); view.webContents.once("did-finish-load", up);
    view.webContents.on("did-change-theme-color", (_e, color) => paint(color ? /^#0/.test(color) : nativeTheme.shouldUseDarkColors));
    view.webContents.on("page-title-updated", (_e, title) => mine.setTitle(title));
    const here = () => notch.here(!mine.isDestroyed() && mine.isFocused(), !mine.isDestroyed() && mine.isFullScreen());
    win.on("focus", () => { unseen = 0; app.setBadgeCount(0); view?.webContents.focus(); here(); });
    for (const e of ["blur", "enter-full-screen", "leave-full-screen", "closed"]) win.on(e, here);
    win.on("swipe", (_e, way) => { const h = inner().navigationHistory; if (way === "left") h.goBack(); else if (way === "right") h.goForward(); });
  }
  const page = inner();
  page.on("context-menu", rightClick);
  page.on("will-navigate", (e) => { if (e.isMainFrame) go(e, e.url); });
  page.on("will-redirect", (e) => { if (e.isMainFrame) go(e, e.url); });
  // The website moves between pages without loading them again, so a session that has ended is noticed here.
  page.on("did-navigate-in-page", (_e, url, main) => { if (main && isSignIn(url)) { saveToken(null); void local("signin-wait"); } });
  page.setWindowOpenHandler(({ url }) => { if (isOurs(url)) void page.loadURL(url); else if (mayOpenOutside(url)) void shell.openExternal(url); return { action: "deny" }; });
  page.on("did-fail-load", (_e, code, _text, url, main) => { if (main && code !== -3 && isOurs(url)) void local("offline"); });
  page.on("render-process-gone", () => void show("/dashboard"));
  win.on("close", () => { try { fs.writeFileSync(placeFile(), JSON.stringify(win.getNormalBounds())); } catch { /* It opens at the usual size next time. */ } });
  win.on("closed", () => { view?.webContents.close(); view = win = null; });
  void (token ? show(first) : local("signin-wait"));
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  if (process.defaultApp) app.setAsDefaultProtocolClient("codecitadel", process.execPath, [path.resolve(process.argv[1])]); else app.setAsDefaultProtocolClient("codecitadel");
  // Windows hands the sign-in link to a second copy of the app, which passes it on and closes.
  app.on("second-instance", (_e, args) => { front(); const link = args.find((a) => a.startsWith("codecitadel://")); if (link) void finishSignIn(link); });
  app.on("open-url", (_e, link) => void finishSignIn(link));
  app.whenReady().then(() => {
    const s = session.defaultSession; token = readToken(); if (mac) try { notes = { ...notes, ...JSON.parse(fs.readFileSync(notesFile(), "utf8")) }; } catch { /* The first time. */ }
    s.setPermissionRequestHandler((_w, permission, answer, d) => answer(mayUse(permission, d.securityOrigin || d.requestingUrl)));
    s.setPermissionCheckHandler((_w, permission, origin) => mayUse(permission, origin));
    s.setDisplayMediaRequestHandler(pickScreen, { useSystemPicker: true });
    // The key goes to our own address and nowhere else, not even to a page we show inside ours.
    s.webRequest.onBeforeSendHeaders({ urls: [`${SITE}/*`] }, ({ url, requestHeaders }, send) => { if (token && isOurs(url)) requestHeaders.Authorization = `Bearer ${token}`; send({ requestHeaders }); });
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      { label: "CodeCitadel", submenu: [...(mac ? [{ role: "about" }, { type: "separator" }, { label: "Settings…", accelerator: "Cmd+,", click: () => front("/settings") }, { label: "Aethria in the Notch", type: "checkbox", checked: notes.on, click: (i) => { keepNotes({ on: i.checked }); notch.toggle(i.checked); } }, { type: "separator" }] : []), { label: "Back", accelerator: mac ? "Cmd+[" : "Alt+Left", click: () => inner()?.navigationHistory.goBack() }, { label: "Forward", accelerator: mac ? "Cmd+]" : "Alt+Right", click: () => inner()?.navigationHistory.goForward() }, { label: "Reload", accelerator: "CmdOrCtrl+R", click: () => inner()?.reload() }, { type: "separator" }, ...(mac ? [{ type: "separator" }, { role: "services" }, { type: "separator" }, { role: "hide" }, { role: "hideOthers" }, { role: "unhide" }, { type: "separator" }] : []), { role: "quit" }] },
      ...(mac ? [{ label: "File", submenu: [{ label: "New Window", accelerator: "Cmd+N", click: () => front() }, { role: "close" }] }] : []), { role: "editMenu" }, { label: "View", submenu: [{ label: "Zoom In", accelerator: "CmdOrCtrl+Plus", click: () => zoom(0.5) }, { label: "Zoom In", accelerator: "CmdOrCtrl+=", visible: false, click: () => zoom(0.5) }, { label: "Zoom Out", accelerator: "CmdOrCtrl+-", click: () => zoom(-0.5) }, { label: "Actual Size", accelerator: "CmdOrCtrl+0", click: () => zoom(0) }, { type: "separator" }, { role: "togglefullscreen" }] },
      { label: "Go", submenu: PLACES.map(([label, page], i) => ({ label, accelerator: `CmdOrCtrl+${i + 1}`, click: () => front(page) })) }, ...(mac ? [{ role: "windowMenu" }] : []),
    ]));
    open();
    app.on("activate", () => { if (!win) open(); });
    if (mac) {
      app.dock.setMenu(Menu.buildFromTemplate(PLACES.slice(0, 5).map(([label, page]) => ({ label, click: () => front(page) }))));
      notch.start({
        token: () => token, show: front, signIn: () => { front(); signIn(); }, bounce: () => { if (!win?.isFocused()) app.dock.bounce("informational"); },
        seen: () => notes.seen, remember: (keys) => keepNotes({ seen: keys.slice(0, 200) }),
        news: (n) => { if (!win?.isFocused()) app.setBadgeCount(unseen += n); },
        notify: ({ title, body, href }) => { const n = new Notification({ title, body }); n.on("click", () => front(href)); n.show(); },
      }, notes.on);
    }
  });
  // A Mac app stays open without a window until it is quit.
  app.on("window-all-closed", () => { if (!mac) app.quit(); });
}
