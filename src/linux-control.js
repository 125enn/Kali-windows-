const { execFile, spawn } = require("node:child_process");
const { promisify } = require("node:util");
const execFileAsync = promisify(execFile);

const METRICS_SCRIPT = [
  "printf 'cpu|'",
  "awk '{print $1 \"|\" $2 \"|\" $3}' /proc/loadavg",
  "awk '/MemTotal:/ {t=$2} /MemAvailable:/ {a=$2} END {printf \"memory|%.0f|%.0f|%.0f\\n\", (t-a)/1024, (t-a)/1024, t/1024}' /proc/meminfo",
  "df -Pk / | awk 'NR==2 {printf \"disk|/|%.0f|%.0f|%s\\n\", $3/1024, $2/1024, $5}'",
  "ip -o -brief addr show up 2>/dev/null | awk '{printf \"interface|%s|%s|%s\\n\", $1, $2, $3}'",
  "ps -eo pid=,comm=,pcpu=,pmem= --sort=-pcpu | head -n 6 | awk '{printf \"process|%s|%s|%s|%s\\n\", $1, $2, $3, $4}'",
  "systemctl list-units --type=service --no-legend --no-pager 2>/dev/null | head -n 12 | awk '{printf \"service|%s|%s|%s\\n\", $1, $3, $4}'"
].join("; ");

function parseControlCenterOutput(output) {
  const result = { cpu: null, memory: null, disks: [], interfaces: [], processes: [], services: [] };
  for (const line of String(output || "").split(/\r?\n/).filter(Boolean)) {
    const [type, ...parts] = line.split("|");
    if (type === "cpu") {
      const values = parts.map(Number);
      if (values.length !== 3 || values.some(value => !Number.isFinite(value))) throw new Error("Invalid CPU metrics.");
      result.cpu = { load1: values[0], load5: values[1], load15: values[2] };
    } else if (type === "memory") {
      const values = parts.map(Number);
      if (values.length !== 3 || values.some(value => !Number.isFinite(value) || value < 0)) throw new Error("Invalid memory metrics.");
      result.memory = { usedMb: values[0], availableMb: values[1], totalMb: values[2] };
    } else if (type === "disk") {
      const [mount, used, total, percent] = parts;
      if (!mount || !Number.isFinite(Number(used)) || !Number.isFinite(Number(total))) continue;
      result.disks.push({ mount, usedMb: Number(used), totalMb: Number(total), percent });
    } else if (type === "interface") {
      const [name, state, address] = parts;
      if (name) result.interfaces.push({ name, state, address: address || "—" });
    } else if (type === "process") {
      const [pid, name, cpu, memory] = parts;
      if (Number.isInteger(Number(pid)) && name) result.processes.push({ pid: Number(pid), name, cpu: Number(cpu), memory: Number(memory) });
    } else if (type === "service") {
      const [name, active, sub] = parts;
      if (name) result.services.push({ name, active: active || "unknown", sub: sub || "unknown" });
    }
  }
  return result;
}

function validateServiceName(name) {
  const value = String(name || "");
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_.@-]{0,127}$/.test(value)) throw new Error("Invalid service name.");
  return value;
}

async function getControlCenterMetrics() {
  const { stdout } = await execFileAsync("wsl.exe", ["-d", "kali-linux", "--", "sh", "-lc", METRICS_SCRIPT], {
    windowsHide: true, timeout: 12000, maxBuffer: 1024 * 256
  });
  return { ...parseControlCenterOutput(stdout), updatedAt: new Date().toISOString() };
}

function openServiceAction(name, action) {
  const service = validateServiceName(name);
  if (!["start", "stop", "restart"].includes(action)) throw new Error("Unsupported service action.");
  const child = spawn("wt.exe", ["-w", "new", "wsl.exe", "-d", "kali-linux", "--", "sudo", "systemctl", action, service], {
    detached: true, stdio: "ignore", windowsHide: true
  });
  child.on("error", () => {});
  child.unref();
  return { ok: true, message: "Opened a Kali terminal to " + action + " " + service + ". Review the command and enter your sudo password if prompted." };
}

module.exports = { parseControlCenterOutput, validateServiceName, getControlCenterMetrics, openServiceAction };