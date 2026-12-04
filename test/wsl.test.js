const test = require("node:test");
const assert = require("node:assert/strict");
const { parseDistroList, getKaliInstallCommand } = require("../src/wsl");
const { validatePackageNames, buildAptInstallArgs } = require("../src/linux-tools");
const { parseControlCenterOutput, validateServiceName } = require("../src/linux-control");

test("parses WSL quiet output and removes the default marker", () => {
  assert.deepEqual(parseDistroList("Ubuntu\r\n* kali-linux\r\n"), ["Ubuntu", "kali-linux"]);
});

test("handles empty and null-byte-padded WSL output", () => {
  assert.deepEqual(parseDistroList("\0\0"), []);
});

test("does not treat the header as a distribution", () => {
  assert.deepEqual(parseDistroList("NAME\nUbuntu"), ["Ubuntu"]);
});

test("builds a fixed Kali installation command", () => {
  assert.deepEqual(getKaliInstallCommand(), ["--install", "-d", "kali-linux"]);
});

test("accepts safe Debian package names", () => {
  assert.deepEqual(validatePackageNames("nmap, git curl"), ["nmap", "git", "curl"]);
});

test("rejects shell metacharacters and malformed package names", () => {
  assert.throws(() => validatePackageNames("nmap; rm -rf /"), /Invalid package name/);
});

test("builds apt install arguments without a shell", () => {
  assert.deepEqual(buildAptInstallArgs(["nmap", "git"]), ["-d", "kali-linux", "--", "sudo", "apt-get", "install", "-y", "nmap", "git"]);
});

test("parses CPU, memory, disk, interfaces, processes and services from metrics output", () => {
  const parsed = parseControlCenterOutput([
    "cpu|23.5",
    "load|0.42|0.30|0.20",
    "memory|4096|2048|8192",
    "disk|/|40|100|40%",
    "interface|eth0|UP|172.20.1.2/20",
    "process|123|sshd|1.2|0.4",
    "service|ssh.service|active|running"
  ].join("\n"));
  assert.equal(parsed.cpu.usagePercent, 23.5);
  assert.equal(parsed.cpu.load1, 0.42);
  assert.equal(parsed.memory.usedMb, 4096);
  assert.equal(parsed.disks[0].mount, "/");
  assert.equal(parsed.interfaces[0].name, "eth0");
  assert.equal(parsed.processes[0].pid, 123);
  assert.equal(parsed.services[0].name, "ssh.service");
});

test("rejects malformed control center metric rows", () => {
  assert.throws(() => parseControlCenterOutput("memory|not-a-number|2|3"), /Invalid memory metrics/);
});

test("validates service names before constructing management actions", () => {
  assert.equal(validateServiceName("ssh.service"), "ssh.service");
  assert.throws(() => validateServiceName("ssh; rm -rf /"), /Invalid service name/);
});

const { validateTerminalInput } = require("../src/terminal");

test("accepts normal terminal commands and multiline input", () => {
  assert.equal(validateTerminalInput("pwd\nls -la\n"), "pwd\nls -la\n");
});

test("accepts the maximum terminal input size and rejects larger or null-byte input", () => {
  const maximumInput = "x".repeat(65536);
  assert.equal(validateTerminalInput(maximumInput), maximumInput);
  assert.throws(() => validateTerminalInput("x".repeat(65537)), /too large/);
  assert.throws(() => validateTerminalInput("bad\0input"), /invalid character/);
});

const { validateTerminalSize, createTerminalSession } = require("../src/terminal");

test("validates terminal dimensions and rejects invalid sizes", () => {
  assert.deepEqual(validateTerminalSize(100, 30), { cols: 100, rows: 30 });
  assert.throws(() => validateTerminalSize(0, 30), /Invalid terminal dimensions/);
  assert.throws(() => validateTerminalSize(100, 1000), /Invalid terminal dimensions/);
});

test("resizes a live PTY and reports terminal lifecycle", () => {
  const listeners = {};
  const writes = [];
  const pty = {
    write: value => writes.push(value),
    resize: (cols, rows) => writes.push("resize:" + cols + "x" + rows),
    kill: () => { if (listeners.exit) listeners.exit({ exitCode: 0 }); },
    onData: callback => { listeners.data = callback; },
    onExit: callback => { listeners.exit = callback; }
  };
  const session = createTerminalSession({ spawnPty: () => pty });
  const output = [];
  const exits = [];
  assert.equal(session.start(data => output.push(data), code => exits.push(code), 90, 28).ok, true);
  listeners.data("hello");
  session.write("ls\r");
  session.resize(120, 40);
  assert.deepEqual(output, ["hello"]);
  assert.deepEqual(writes, ["ls\r", "resize:120x40"]);
  assert.equal(session.isRunning(), true);
  session.stop();
  assert.deepEqual(exits, [0]);
  assert.equal(session.isRunning(), false);
});
