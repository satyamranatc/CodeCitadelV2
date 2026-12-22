const { contextBridge, ipcRenderer } = require("electron");
/** All the notch can say to the app, and all it can hear. */
contextBridge.exposeInMainWorld("mac", {
  say: (what, value) => ipcRenderer.send("notch", what, value),
  hear: (tell) => ipcRenderer.on("notch", (_e, what, value) => tell(what, value)),
});
