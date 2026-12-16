const { app, BrowserWindow, Menu, dialog, net, safeStorage, session, shell } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const { SITE, isOurs, isSignIn, isSignOut, mayOpenOutside, mayUse, newSignIn, codeFrom } = require("./rules.js");

/** CodeCitadel in a window of its own. The website does the work, so it is always up to date. This file only keeps the window safe and signs people in. */
let win = null, token = null, pending = null;
const tokenFile = () => path.join(app.getPath("userData"), "session");
function readToken() { try { return safeStorage.decryptString(fs.readFileSync(tokenFile())); } catch { return null; } }
/** Windows encrypts it for this account on this computer. Where that isn't possible it lasts until the app is closed. */
function saveToken(value) {
  token = value;
  if (!value) return fs.rmSync(tokenFile(), { force: true });
  if (safeStorage.isEncryptionAvailable()) fs.writeFileSync(tokenFile(), safeStorage.encryptString(value), { mode: 0o600 });
}

const show = (page) => win?.loadURL(`${SITE}${page}`).catch(() => {});
const local = (state) => win?.loadFile(path.join(__dirname, "offline.html"), { hash: state }).catch(() => {});
function signIn() { pending = newSignIn(); void shell.openExternal(pending.url); void local("signin"); }
async function signOut() {
  const old = token; saveToken(null);
  if (old) await net.fetch(`${SITE}/api/app/token`, { method: "DELETE", headers: { Authorization: `Bearer ${old}` } }).catch(() => {});
  await session.defaultSession.clearStorageData();
  void local("signin-wait");
}
async function finishSignIn(link) {
  const code = codeFrom(link, pending?.state);
  if (!code) return;
  const { verifier } = pending; pending = null;
  try {
    const r = await net.fetch(`${SITE}/api/app/token`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, verifier }) }), got = await r.json();
    if (!r.ok || !got.token) throw new Error(got.message);
    saveToken(got.token); void show("/dashboard");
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
function open() {
  win = new BrowserWindow({ width: 1280, height: 820, minWidth: 380, minHeight: 560, backgroundColor: "#f7f8fc", title: "CodeCitadel", autoHideMenuBar: true, webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, webviewTag: false, spellcheck: true } });
  const page = win.webContents;
  page.on("will-navigate", (e) => { if (e.isMainFrame) go(e, e.url); });
  page.on("will-redirect", (e) => { if (e.isMainFrame) go(e, e.url); });
  // The website moves between pages without loading them again, so a session that has ended is noticed here.
  page.on("did-navigate-in-page", (_e, url, main) => { if (main && isSignIn(url)) { saveToken(null); void local("signin-wait"); } });
  page.setWindowOpenHandler(({ url }) => { if (isOurs(url)) void win.loadURL(url); else if (mayOpenOutside(url)) void shell.openExternal(url); return { action: "deny" }; });
  page.on("did-fail-load", (_e, code, _text, url, main) => { if (main && code !== -3 && isOurs(url)) void local("offline"); });
  page.on("render-process-gone", () => void show("/dashboard"));
  win.on("closed", () => { win = null; });
  void (token ? show("/dashboard") : local("signin-wait"));
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  if (process.defaultApp) app.setAsDefaultProtocolClient("codecitadel", process.execPath, [path.resolve(process.argv[1])]); else app.setAsDefaultProtocolClient("codecitadel");
  // Windows hands the sign-in link to a second copy of the app, which passes it on and closes.
  app.on("second-instance", (_e, args) => { if (!win) open(); if (win.isMinimized()) win.restore(); win.focus(); const link = args.find((a) => a.startsWith("codecitadel://")); if (link) void finishSignIn(link); });
  app.on("open-url", (_e, link) => void finishSignIn(link));
  app.whenReady().then(() => {
    const s = session.defaultSession; token = readToken();
    s.setPermissionRequestHandler((_w, permission, answer, d) => answer(mayUse(permission, d.securityOrigin || d.requestingUrl)));
    s.setPermissionCheckHandler((_w, permission, origin) => mayUse(permission, origin));
    // The key goes to our own address and nowhere else, not even to a page we show inside ours.
    s.webRequest.onBeforeSendHeaders({ urls: [`${SITE}/*`] }, ({ url, requestHeaders }, send) => { if (token && isOurs(url)) requestHeaders.Authorization = `Bearer ${token}`; send({ requestHeaders }); });
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      { label: "CodeCitadel", submenu: [{ label: "Home", accelerator: "Alt+Home", click: () => void (token ? show("/dashboard") : local("signin-wait")) }, { label: "Back", accelerator: "Alt+Left", click: () => win?.webContents.navigationHistory.goBack() }, { role: "reload" }, { type: "separator" }, { role: "quit" }] },
      { role: "editMenu" }, { label: "View", submenu: [{ role: "zoomIn" }, { role: "zoomIn", accelerator: "CmdOrCtrl+=", visible: false }, { role: "zoomOut" }, { role: "resetZoom" }, { type: "separator" }, { role: "togglefullscreen" }] },
    ]));
    open();
    app.on("activate", () => { if (!win) open(); });
  });
  app.on("window-all-closed", () => app.quit());
}
