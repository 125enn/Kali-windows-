const { app, BrowserWindow, ipcMain, shell } = require("electron");
const path = require("node:path");
const { getWslStatus, launchKaliTerminal, startKaliInstall } = require("./wsl");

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
ipcMain.handle("wsl:install-kali", async () => {
  try { return await startKaliInstall(); }
  catch (error) { return { ok: false, message: "Could not start the installer: " + error.message }; }
});
ipcMain.handle("wsl:open-terminal", async () => {
  const status = await getWslStatus();
  if (!status.available || !status.installed) return { ok: false, message: "Kali Linux is not installed yet. Use Install Kali first." };
  try { launchKaliTerminal(); return { ok: true }; }
  catch (error) { return { ok: false, message: "Could not launch Kali: " + error.message }; }
});
ipcMain.handle("app:open-docs", () => shell.openExternal("https://www.kali.org/docs/"));
app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });