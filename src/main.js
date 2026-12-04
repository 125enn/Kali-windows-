const { app, BrowserWindow, ipcMain, shell } = require("electron");
const path = require("node:path");
const { getWslStatus, runWsl } = require("./wsl");

function createWindow() {
  const win = new BrowserWindow({
    width: 1120, height: 760, minWidth: 860, minHeight: 600,
    backgroundColor: "#10131b",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true, nodeIntegration: false, sandbox: true
    }
  });
  win.loadFile(path.join(__dirname, "index.html"));
}

ipcMain.handle("wsl:status", () => getWslStatus());
ipcMain.handle("wsl:open-terminal", async () => {
  const status = await getWslStatus();
  if (!status.available || !status.installed) return { ok: false, message: "Kali Linux is not installed yet." };
  await runWsl(["-d", "kali-linux"]);
  return { ok: true };
});
ipcMain.handle("app:open-docs", () => shell.openExternal("https://www.kali.org/docs/"));
app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });