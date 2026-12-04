function validateTerminalInput(input) {
  if (typeof input !== "string") throw new Error("Terminal input must be text.");
  if (input.length > 65536) throw new Error("Terminal input chunk is too large.");
  if (input.includes("\0")) throw new Error("Terminal input contains an invalid character.");
  return input;
}

function validateTerminalSize(cols, rows) {
  const width = Number(cols);
  const height = Number(rows);
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 20 || width > 500 || height < 5 || height > 200) {
    throw new Error("Invalid terminal dimensions.");
  }
  return { cols: width, rows: height };
}

function createTerminalSession(options = {}) {
  let terminal = null;
  let onExitCallback = () => {};
  let closed = true;
  let exitNotified = false;

  function notifyExit(code) {
    if (exitNotified) return;
    exitNotified = true;
    closed = true;
    terminal = null;
    onExitCallback(Number.isInteger(code) ? code : 0);
  }

  return {
    start(onData = () => {}, onExit = () => {}, cols = 100, rows = 30) {
      if (terminal && !closed) return { ok: true, alreadyRunning: true };
      const size = validateTerminalSize(cols, rows);
      const spawnPty = options.spawnPty || require("node-pty").spawn;
      onExitCallback = onExit;
      exitNotified = false;
      closed = false;
      try {
        terminal = spawnPty("wsl.exe", ["-d", "kali-linux", "--", "bash", "-l"], {
          name: "xterm-256color",
          cols: size.cols,
          rows: size.rows,
          cwd: process.env.USERPROFILE,
          env: { ...process.env, TERM: "xterm-256color" },
          useConpty: true
        });
        terminal.onData(data => { if (!closed) onData(data); });
        terminal.onExit(event => notifyExit(event && event.exitCode));
        return { ok: true };
      } catch (error) {
        closed = true;
        terminal = null;
        return { ok: false, message: "Could not create the terminal: " + error.message };
      }
    },
    write(input) {
      const value = validateTerminalInput(input);
      if (!terminal || closed) throw new Error("Terminal is not running.");
      terminal.write(value);
      return { ok: true };
    },
    resize(cols, rows) {
      const size = validateTerminalSize(cols, rows);
      if (!terminal || closed) return { ok: false, message: "Terminal is not running." };
      terminal.resize(size.cols, size.rows);
      return { ok: true };
    },
    stop() {
      if (terminal && !closed) {
        const current = terminal;
        try { current.kill(); } finally { notifyExit(0); }
      }
      return { ok: true };
    },
    isRunning() { return Boolean(terminal && !closed); }
  };
}

module.exports = { validateTerminalInput, validateTerminalSize, createTerminalSession };
