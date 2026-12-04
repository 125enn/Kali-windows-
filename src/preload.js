const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("kaliWindows", {
  getWslStatus: () => ipcRenderer.invoke("wsl:status"),
  installKali: () => ipcRenderer.invoke("wsl:install-kali"),
  openKaliTerminal: () => ipcRenderer.invoke("wsl:open-terminal"),
  openLinuxHome: () => ipcRenderer.invoke("linux:open-home"),
  updatePackageIndex: () => ipcRenderer.invoke("linux:update-packages"),
  installPackages: packages => ipcRenderer.invoke("linux:install-packages", packages),
  getControlCenterMetrics: () => ipcRenderer.invoke("linux:metrics"),
  serviceAction: (service, action) => ipcRenderer.invoke("linux:service-action", service, action),
  openDocs: () => ipcRenderer.invoke("app:open-docs")
});