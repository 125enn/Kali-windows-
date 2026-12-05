const { spawn } = require("node:child_process");
const { launchWslTerminal } = require("./linux-tools");

const APPS = Object.freeze([
  { id: "firefox-esr", name: "Firefox ESR", description: "Web browser", category: "Internet" },
  { id: "vlc", name: "VLC", description: "Video and audio player", category: "Media" },
  { id: "gimp", name: "GIMP", description: "Image editor", category: "Graphics" },
  { id: "libreoffice", name: "LibreOffice", description: "Office suite", category: "Productivity" },
  { id: "wireshark", name: "Wireshark", description: "Network protocol analyzer", category: "Network" },
  { id: "audacity", name: "Audacity", description: "Audio editor", category: "Media" },
  { id: "gparted", name: "GParted", description: "Partition editor", category: "System" }
]);

const APP_IDS = new Set(APPS.map(app => app.id));

function getLinuxApps() {
  return APPS.map(app => ({ ...app }));
}

function validateLinuxAppId(id) {
  if (typeof id !== "string" || !APP_IDS.has(id)) {
    throw new Error("This Linux application is not supported by the app catalog.");
  }
  return id;
}

function buildLinuxAppInstallArgs(id) {
  const safeId = validateLinuxAppId(id);
  return ["-d", "kali-linux", "--", "sudo", "apt-get", "install", "-y", safeId];
}

function buildLinuxAppRemoveArgs(id) {
  const safeId = validateLinuxAppId(id);
  return ["-d", "kali-linux", "--", "sudo", "apt-get", "remove", "-y", safeId];
}

function buildLinuxAppLaunchArgs(id) {
  const safeId = validateLinuxAppId(id);
  return ["-d", "kali-linux", "--", safeId];
}

function installLinuxApp(id) {
  const safeId = validateLinuxAppId(id);
  launchWslTerminal(["--", "sudo", "apt-get", "install", "-y", safeId]);
  return { ok: true, message: "Opened Kali to install " + safeId + "." };
}

function removeLinuxApp(id) {
  const safeId = validateLinuxAppId(id);
  launchWslTerminal(["--", "sudo", "apt-get", "remove", "-y", safeId]);
  return { ok: true, message: "Opened Kali to remove " + safeId + "." };
}

function launchLinuxApp(id, spawnProcess = spawn) {
  const safeId = validateLinuxAppId(id);
  const child = spawnProcess("wsl.exe", buildLinuxAppLaunchArgs(safeId), {
    detached: true,
    stdio: "ignore",
    windowsHide: true
  });
  if (child && typeof child.on === "function") child.on("error", () => {});
  if (child && typeof child.unref === "function") child.unref();
  return { ok: true, message: "Requested launch of " + safeId + ". Linux GUI support requires WSLg." };
}

module.exports = {
  getLinuxApps,
  validateLinuxAppId,
  buildLinuxAppInstallArgs,
  buildLinuxAppRemoveArgs,
  buildLinuxAppLaunchArgs,
  installLinuxApp,
  removeLinuxApp,
  launchLinuxApp
};
