const test = require("node:test");
const assert = require("node:assert/strict");
const { parseDistroList, getKaliInstallCommand } = require("../src/wsl");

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
const { validatePackageNames, buildAptInstallArgs } = require("../src/linux-tools");

test("accepts safe Debian package names", () => {
  assert.deepEqual(validatePackageNames("nmap, git curl"), ["nmap", "git", "curl"]);
});

test("rejects shell metacharacters and malformed package names", () => {
  assert.throws(() => validatePackageNames("nmap; rm -rf /"), /Invalid package name/);
});

test("builds apt install arguments without a shell", () => {
  assert.deepEqual(buildAptInstallArgs(["nmap", "git"]), ["-d", "kali-linux", "--", "sudo", "apt-get", "install", "-y", "nmap", "git"]);
});
