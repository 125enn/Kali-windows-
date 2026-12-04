const { execFile, spawn } = require("node:child_process");
const { promisify } = require("node:util");
const execFileAsync = promisify(execFile);

function parseDistroList(output) {
  return String(output || "").replace(/\0/g, "").split(/\r?\n/)
    .map(line => line.replace(/^\s*\*?\s*/, "").trim())
    .filter(Boolean).filter(line => !/^NAME(?:\s|$)/i.test(line))
    .map(line => line.split(/\s+/)[0]);
}

function getKaliInstallCommand() {
  return ["--install", "-d", "kali-linux"];
}

async function getWslStatus() {
  try {
    const { stdout } = await execFileAsync("wsl.exe", ["--list", "--quiet"], { windowsHide: true, timeout: 10000 });
    const distributions = parseDistroList(stdout);
    return { available: true, installed: distributions.some(name => name.toLowerCase() === "kali-linux"), distributions };
  } catch (error) {
    return { available: false, installed: false, distributions: [], error: error.message };
  }
}

function launchKaliTerminal() {
  const child = spawn("wsl.exe", ["-d", "kali-linux"], { detached: true, stdio: "ignore", windowsHide: false });
  child.unref();
  return child;
}

async function startKaliInstall() {
  const args = getKaliInstallCommand();
  const quotedArgs = args.map(value => "'" + value.replace(/'/g, "''") + "'").join(",");
  const command = "Start-Process -FilePath 'wsl.exe' -ArgumentList @(" + quotedArgs + ") -Verb RunAs";
  await execFileAsync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", command], { windowsHide: true, timeout: 15000 });
  return { ok: true, message: "Windows asked for administrator permission. Follow the WSL/Kali setup window; a restart may be required." };
}

module.exports = { parseDistroList, getKaliInstallCommand, getWslStatus, launchKaliTerminal, startKaliInstall };