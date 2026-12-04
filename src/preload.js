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
  startTerminal: () => ipcRenderer.invoke("terminal:start"),
  writeTerminal: input => ipcRenderer.invoke("terminal:write", input),
  resizeTerminal: (cols, rows) => ipcRenderer.invoke("terminal:resize", cols, rows),
  stopTerminal: () => ipcRenderer.invoke("terminal:stop"),
  onTerminalData: callback => ipcRenderer.on("terminal:data", (_event, data) => callback(data)),
  onTerminalExit: callback => ipcRenderer.on("terminal:exit", (_event, code) => callback(code)),
  openDocs: () => ipcRenderer.invoke("app:open-docs")
});