const { spawn } = require("node:child_process");

function validateTerminalInput(input) {
  if (typeof input !== "string") throw new Error("Terminal input must be text.");
  if (input.length > 8192) throw new Error("Terminal input is too long.");
  if (input.includes("\0")) throw new Error("Terminal input contains an invalid character.");
  return input;
}

function createTerminalSession(options = {}) {
  const spawnProcess = options.spawnProcess || spawn;
  let child = null;
  let closed = false;
  return {
    start(onData = () => {}, onExit = () => {}) {
      if (child && !closed) return { ok: true, alreadyRunning: true };
      closed = false;
      child = spawnProcess("wsl.exe", ["-d", "kali-linux", "--", "bash", "-i", "-l"], {
        windowsHide: true, stdio: ["pipe", "pipe", "pipe"]
      });
      child.stdout.on("data", chunk => onData(String(chunk)));
      child.stderr.on("data", chunk => onData(String(chunk)));
      child.on("close", code => { closed = true; onExit(code); });
      child.on("error", error => { closed = true; onData("\r\n[Terminal error] " + error.message + "\r\n"); });
      return { ok: true };
    },
    write(input) {
      const value = validateTerminalInput(input);
      if (!child || closed || !child.stdin.writable) throw new Error("Terminal is not running.");
      child.stdin.write(value);
      return { ok: true };
    },
    stop() {
      if (child && !closed) child.kill();
      closed = true;
      child = null;
      return { ok: true };
    },
    isRunning() { return Boolean(child && !closed); }
  };
}

module.exports = { validateTerminalInput, createTerminalSession };
