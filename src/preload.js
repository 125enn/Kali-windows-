const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("kaliWindows", {
  getWslStatus: () => ipcRenderer.invoke("wsl:status"),
  installKali: () => ipcRenderer.invoke("wsl:install-kali"),
  openKaliTerminal: () => ipcRenderer.invoke("wsl:open-terminal"),
  openDocs: () => ipcRenderer.invoke("app:open-docs")
});