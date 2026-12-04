const { spawn } = require("node:child_process");

const SAFE_PACKAGE = /^[a-z0-9][a-z0-9+.-]{0,63}$/;

function validatePackageNames(input) {
  const values = Array.isArray(input) ? input : String(input || "").split(/[\s,]+/);
  const packages = [...new Set(values.map(value => String(value).trim()).filter(Boolean))];
  if (!packages.length) throw new Error("Enter at least one package name.");
  if (packages.length > 12) throw new Error("Install up to 12 packages at a time.");
  for (const name of packages) {
    if (!SAFE_PACKAGE.test(name)) throw new Error("Invalid package name: " + name);
  }
  return packages;
}

function buildAptInstallArgs(packages) {
  const safe = validatePackageNames(packages);
  return ["-d", "kali-linux", "--", "sudo", "apt-get", "install", "-y", ...safe];
}

function launchWslTerminal(commandArgs = []) {
  if (!Array.isArray(commandArgs) || commandArgs.some(value => typeof value !== "string")) {
    throw new TypeError("Terminal arguments must be strings.");
  }
  const child = spawn("wt.exe", ["-w", "new", "wsl.exe", "-d", "kali-linux", ...commandArgs], {
    detached: true, stdio: "ignore", windowsHide: true
  });
  child.on("error", () => {});
  child.unref();
  return child;
}

function openLinuxHome() {
  const child = spawn("explorer.exe", ["\\\\wsl.localhost\\kali-linux\\home"], {
    detached: true, stdio: "ignore", windowsHide: true
  });
  child.on("error", () => {});
  child.unref();
  return child;
}

function installPackages(input) {
  const packages = validatePackageNames(input);
  launchWslTerminal(["--", "sudo", "apt-get", "install", "-y", ...packages]);
  return { ok: true, packages, message: "Opened a Kali terminal to install: " + packages.join(", ") };
}

function updatePackageIndex() {
  launchWslTerminal(["--", "sudo", "apt-get", "update"]);
  return { ok: true, message: "Opened a Kali terminal to update package lists." };
}

module.exports = { validatePackageNames, buildAptInstallArgs, launchWslTerminal, openLinuxHome, installPackages, updatePackageIndex };