const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("kaliWindows", {
  getWslStatus: () => ipcRenderer.invoke("wsl:status"),
  openKaliTerminal: () => ipcRenderer.invoke("wsl:open-terminal"),
  openDocs: () => ipcRenderer.invoke("app:open-docs")
});