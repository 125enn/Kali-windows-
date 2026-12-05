const { app, BrowserWindow, ipcMain, shell } = require("electron");
const path = require("node:path");
const { getWslStatus, startKaliInstall } = require("./wsl");
const { launchWslTerminal, openLinuxHome, installPackages, updatePackageIndex, validatePackageNames } = require("./linux-tools");
const { getControlCenterMetrics, openServiceAction } = require("./linux-control");
const { createTerminalSession } = require("./terminal");
const { getLinuxApps, installLinuxApp, removeLinuxApp, launchLinuxApp, validateLinuxAppId } = require("./linux-apps");
const terminalSession = createTerminalSession();

function createWindow() {
  const win = new BrowserWindow({
    width: 1180, height: 800, minWidth: 900, minHeight: 640,
    backgroundColor: "#10131b",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true, nodeIntegration: false, sandbox: true
    }
  });
  win.loadFile(path.join(__dirname, "index.html"));
}

async function requireKali() {
  const status = await getWslStatus();
  if (!status.available || !status.installed) throw new Error("Kali Linux is not installed. Install Kali before using the workspace.");
}

ipcMain.handle("wsl:status", () => getWslStatus());
ipcMain.handle("wsl:install-kali", async () => {
  try { return await startKaliInstall(); }
  catch (error) { return { ok: false, message: "Could not start the installer: " + error.message }; }
});
ipcMain.handle("wsl:open-terminal", async () => {
  try { await requireKali(); launchWslTerminal(); return { ok: true }; }
  catch (error) { return { ok: false, message: error.message }; }
});
ipcMain.handle("linux:open-home", async () => {
  try { await requireKali(); openLinuxHome(); return { ok: true }; }
  catch (error) { return { ok: false, message: error.message }; }
});
ipcMain.handle("linux:update-packages", async () => {
  try { await requireKali(); return updatePackageIndex(); }
  catch (error) { return { ok: false, message: error.message }; }
});
ipcMain.handle("linux:install-packages", async (_event, input) => {
  try {
    await requireKali();
    const packages = validatePackageNames(input);
    return installPackages(packages);
  } catch (error) { return { ok: false, message: error.message }; }
});
ipcMain.handle("linux:apps:list", async () => {
  try { await requireKali(); return { ok: true, apps: getLinuxApps() }; }
  catch (error) { return { ok: false, message: error.message, apps: [] }; }
});
ipcMain.handle("linux:apps:install", async (_event, id) => {
  try { await requireKali(); validateLinuxAppId(id); return installLinuxApp(id); }
  catch (error) { return { ok: false, message: error.message }; }
});
ipcMain.handle("linux:apps:remove", async (_event, id) => {
  try { await requireKali(); validateLinuxAppId(id); return removeLinuxApp(id); }
  catch (error) { return { ok: false, message: error.message }; }
});
ipcMain.handle("linux:apps:launch", async (_event, id) => {
  try { await requireKali(); validateLinuxAppId(id); return launchLinuxApp(id); }
  catch (error) { return { ok: false, message: error.message }; }
});
ipcMain.handle("linux:metrics", async () => {
  try { await requireKali(); return { ok: true, data: await getControlCenterMetrics() }; }
  catch (error) { return { ok: false, message: error.message }; }
});
ipcMain.handle("linux:service-action", async (_event, service, action) => {
  try { await requireKali(); return openServiceAction(service, action); }
  catch (error) { return { ok: false, message: error.message }; }
});
ipcMain.handle("terminal:start", async (event) => {
  try {
    await requireKali();
    return terminalSession.start(
      output => { if (!event.sender.isDestroyed()) event.sender.send("terminal:data", output); },
      code => { if (!event.sender.isDestroyed()) event.sender.send("terminal:exit", code); },
      100, 30
    );
  } catch (error) { return { ok: false, message: error.message }; }
});
ipcMain.handle("terminal:write", (_event, input) => {
  try { return terminalSession.write(input); }
  catch (error) { return { ok: false, message: error.message }; }
});
ipcMain.handle("terminal:resize", (_event, cols, rows) => {
  try { return terminalSession.resize(cols, rows); }
  catch (error) { return { ok: false, message: error.message }; }
});
ipcMain.handle("terminal:stop", () => terminalSession.stop());
ipcMain.handle("app:open-docs", () => shell.openExternal("https://www.kali.org/docs/"));
app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on("before-quit", () => terminalSession.stop());
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });