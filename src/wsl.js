const { execFile } = require("node:child_process");
const { promisify } = require("node:util");
const execFileAsync = promisify(execFile);

function parseDistroList(output) {
  return output.split(/\r?\n/).map(line => line.replace(/^\s*\*?\s*/, "").trim())
    .filter(Boolean).filter(line => !/^NAME\s/i.test(line))
    .map(line => line.split(/\s+/)[0]);
}

async function getWslStatus() {
  try {
    const { stdout } = await execFileAsync("wsl.exe", ["--list", "--quiet"], { windowsHide: true, timeout: 10000 });
    const distributions = parseDistroList(stdout.replace(/\0/g, ""));
    return { available: true, installed: distributions.includes("kali-linux"), distributions };
  } catch (error) {
    return { available: false, installed: false, distributions: [], error: error.message };
  }
}

async function runWsl(args) {
  if (!Array.isArray(args) || args.some(arg => typeof arg !== "string")) {
    throw new TypeError("WSL arguments must be an array of strings");
  }
  return execFileAsync("wsl.exe", args, { windowsHide: true, timeout: 120000, maxBuffer: 1024 * 1024 });
}

module.exports = { parseDistroList, getWslStatus, runWsl };